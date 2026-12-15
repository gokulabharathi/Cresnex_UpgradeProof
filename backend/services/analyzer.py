import re
from typing import Dict, List, Any, Tuple
from services.solidity_parser import keccak256, keccak256_hex, SoliditySourceParser


class UpgradeSafetyAnalyzer:
    """
    Comprehensive verification engine for EVM smart contract proxy upgrades.
    Analyzes:
    1. Storage layout diffing & slot collision detection
    2. ABI compatibility & 4-byte function selector analysis (Ethereum Keccak-256)
    3. Initializer & constructor safety checks
    4. Access-control modifier & inline auth changes & privilege escalation
    5. Bytecode/source hash comparison & solc pragma metadata validation
    6. Safety scoring & Upgrade Safety Manifest generation
    """

    AUTH_MODIFIER_PATTERN = re.compile(
        r'^(?:only[A-Z_].*|auth|requiresAuth|restricted|governance|adminOnly)$'
    )
    SENSITIVE_FN_PATTERN = re.compile(
        r'^(?:set[A-Z_]|update[A-Z_]|change[A-Z_]|pause|unpause|mint|burn|upgrade|withdraw(?:All|Funds|Treasury|Fees|Admin|ETH|Tokens)|sweep|emergency|grant|revoke|transferOwnership|renounceOwnership|reinitialize)'
    )

    @staticmethod
    def compute_selector(function_signature: str) -> str:
        """Compute 4-byte Ethereum selector using standard Keccak-256."""
        return "0x" + keccak256(function_signature.encode("utf-8")).hex()[:8]

    @staticmethod
    def _parse_slot_range(slot_str: Any) -> Tuple[int, int]:
        s = str(slot_str).strip()
        if ".." in s:
            parts = s.split("..")
            return int(parts[0]), int(parts[1])
        val = int(s)
        return val, val

    @staticmethod
    def compare_storage_layouts(
        v1_slots: List[Dict[str, Any]], v2_slots: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Compares storage slot mappings of V1 vs V2 implementations.
        Detects:
        - Slot collisions (variable moved to a different slot/offset)
        - Type shifts (e.g. address -> uint256 in same slot)
        - Removed variables (illegal in proxy upgrades)
        - Appended variables (allowed at end of layout or consuming __gap)
        - Storage gap preservation (ERC-1967 __gap end-slot alignment)
        """
        collisions = []
        appended = []
        removed = []
        type_changes = []
        warnings = []
        is_safe = True
        gap_reduced = False
        gap_details = None

        v1_map = {item["label"]: item for item in v1_slots}
        v2_map = {item["label"]: item for item in v2_slots}

        # Track slot occupancy in V2 to catch overwrites even when names differ
        v2_by_pos = {}
        for item in v2_slots:
            pos = (str(item.get("slot")), int(item.get("offset", 0)))
            v2_by_pos[pos] = item

        for label, v1_item in v1_map.items():
            if label not in v2_map:
                if "__gap" in label:
                    removed.append({
                        "label": label,
                        "slot": v1_item.get("slot"),
                        "type": v1_item.get("type"),
                        "issue": f"Storage gap '{label}' (slot {v1_item.get('slot')}) removed completely without slot allocation tracking!"
                    })
                else:
                    # Check if another variable now occupies the same slot
                    v1_pos = (str(v1_item.get("slot")), int(v1_item.get("offset", 0)))
                    occupant = v2_by_pos.get(v1_pos)
                    if occupant:
                        collisions.append({
                            "label": label,
                            "v1_slot": str(v1_item.get("slot")),
                            "v2_slot": str(occupant.get("slot")),
                            "v1_offset": v1_item.get("offset", 0),
                            "v2_offset": occupant.get("offset", 0),
                            "issue": f"Slot collision! V1 variable '{label}' at slot {v1_item.get('slot')} was overwritten/replaced by '{occupant.get('label')}'."
                        })
                    removed.append({
                        "label": label,
                        "slot": str(v1_item.get("slot")),
                        "type": v1_item.get("type"),
                        "issue": f"Variable '{label}' removed from V2 implementation. This corrupts proxy storage layout!"
                    })
                is_safe = False
            else:
                v2_item = v2_map[label]
                if "__gap" in label:
                    v1_start, v1_end = UpgradeSafetyAnalyzer._parse_slot_range(v1_item.get("slot", 0))
                    v2_start, v2_end = UpgradeSafetyAnalyzer._parse_slot_range(v2_item.get("slot", 0))
                    v1_size = v1_end - v1_start + 1
                    v2_size = v2_end - v2_start + 1
                    gap_details = {"v1_gap_size": v1_size, "v2_gap_size": v2_size}
                    if v1_end != v2_end or v2_start < v1_start:
                        collisions.append({
                            "label": label,
                            "v1_slot": str(v1_item.get("slot")),
                            "v2_slot": str(v2_item.get("slot")),
                            "v1_offset": 0,
                            "v2_offset": 0,
                            "issue": f"Storage gap '{label}' misaligned: expected end slot {v1_end}, got {v2_end} ({v1_item.get('slot')} -> {v2_item.get('slot')})."
                        })
                        is_safe = False
                    elif v2_size < v1_size:
                        gap_reduced = True
                        warnings.append(
                            f"Storage gap resized safely for '{label}': {v1_item.get('type')} -> {v2_item.get('type')}"
                        )
                    continue

                if str(v1_item.get("slot")) != str(v2_item.get("slot")) or int(v1_item.get("offset", 0)) != int(v2_item.get("offset", 0)):
                    collisions.append({
                        "label": label,
                        "v1_slot": str(v1_item.get("slot")),
                        "v2_slot": str(v2_item.get("slot")),
                        "v1_offset": v1_item.get("offset", 0),
                        "v2_offset": v2_item.get("offset", 0),
                        "issue": f"Slot collision detected! Variable '{label}' moved from slot {v1_item.get('slot')} (offset {v1_item.get('offset', 0)}) to slot {v2_item.get('slot')} (offset {v2_item.get('offset', 0)})."
                    })
                    is_safe = False

                if v1_item.get("type") != v2_item.get("type"):
                    type_changes.append({
                        "label": label,
                        "v1_type": v1_item.get("type"),
                        "v2_type": v2_item.get("type"),
                        "issue": f"Storage variable type changed from '{v1_item.get('type')}' to '{v2_item.get('type')}'."
                    })
                    is_safe = False

        # Track appended variables and check they didn't jump ahead of existing V1 non-gap slots
        max_v1_non_gap_slot = -1
        for item in v1_slots:
            if "__gap" not in item["label"]:
                _, end_s = UpgradeSafetyAnalyzer._parse_slot_range(item.get("slot", 0))
                max_v1_non_gap_slot = max(max_v1_non_gap_slot, end_s)

        for label, v2_item in v2_map.items():
            if label not in v1_map:
                v2_start, _ = UpgradeSafetyAnalyzer._parse_slot_range(v2_item.get("slot", 0))
                # If a new variable sits at an existing V1 non-gap slot without packing, flag collision
                v2_pos = (str(v2_item.get("slot")), int(v2_item.get("offset", 0)))
                occupied_v1 = any(
                    (str(s.get("slot")), int(s.get("offset", 0))) == v2_pos and "__gap" not in s["label"]
                    for s in v1_slots
                )
                if occupied_v1 or (v2_start <= max_v1_non_gap_slot and int(v2_item.get("offset", 0)) == 0 and any(
                    str(s.get("slot")) == str(v2_start) and "__gap" not in s["label"] for s in v1_slots
                )):
                    collisions.append({
                        "label": label,
                        "v1_slot": "N/A (New)",
                        "v2_slot": str(v2_item.get("slot")),
                        "v1_offset": 0,
                        "v2_offset": v2_item.get("offset", 0),
                        "issue": f"New variable '{label}' inserted at occupied V1 slot {v2_item.get('slot')}!"
                    })
                    is_safe = False
                else:
                    appended.append({
                        "label": label,
                        "slot": str(v2_item.get("slot")),
                        "offset": v2_item.get("offset", 0),
                        "type": v2_item.get("type"),
                        "note": "New variable appended safely at end of storage layout."
                    })

        return {
            "is_safe": is_safe,
            "collisions": collisions,
            "removed": removed,
            "type_changes": type_changes,
            "appended": appended,
            "warnings": warnings,
            "gap_reduced": gap_reduced,
            "gap_details": gap_details,
            "total_slots_v1": len(v1_slots),
            "total_slots_v2": len(v2_slots),
        }

    @staticmethod
    def analyze_abi_compatibility(v1_abi: List[Dict[str, Any]], v2_abi: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Analyzes ABI & 4-byte function selector compatibility.
        Detects:
        - Removed public/external functions (breaking callers / proxies)
        - Signature / Parameter type mutations
        - State mutability changes (view/pure -> nonpayable/payable)
        """
        removed_functions = []
        added_functions = []
        changed_functions = []
        warnings = []
        is_safe = True

        def get_function_sig(item: Dict[str, Any]) -> str:
            inputs = ",".join([
                SoliditySourceParser._normalize_abi_type(p["type"])
                for p in item.get("inputs", [])
            ])
            return f"{item['name']}({inputs})"

        v1_funcs = {get_function_sig(item): item for item in v1_abi if item.get("type") == "function"}
        v2_funcs = {get_function_sig(item): item for item in v2_abi if item.get("type") == "function"}

        v1_selectors = {UpgradeSafetyAnalyzer.compute_selector(sig): (sig, item) for sig, item in v1_funcs.items()}
        v2_selectors = {UpgradeSafetyAnalyzer.compute_selector(sig): (sig, item) for sig, item in v2_funcs.items()}

        for selector, (sig, item) in v1_selectors.items():
            if selector not in v2_selectors:
                removed_functions.append({
                    "selector": selector,
                    "signature": sig,
                    "issue": f"Function '{sig}' [selector: {selector}] removed in V2 ABI. External callers relying on this interface will fail."
                })
                is_safe = False
            else:
                _, v2_item = v2_selectors[selector]
                v1_mutability = item.get("stateMutability", "nonpayable")
                v2_mutability = v2_item.get("stateMutability", "nonpayable")
                if v1_mutability in ("view", "pure") and v2_mutability not in ("view", "pure"):
                    changed_functions.append({
                        "selector": selector,
                        "signature": sig,
                        "v1_mutability": v1_mutability,
                        "v2_mutability": v2_mutability,
                        "issue": f"State mutability escalated for '{sig}' from '{v1_mutability}' to '{v2_mutability}'."
                    })
                    warnings.append(f"Function {sig} mutability changed from {v1_mutability} to {v2_mutability}.")
                    is_safe = False

        for selector, (sig, item) in v2_selectors.items():
            if selector not in v1_selectors:
                added_functions.append({
                    "selector": selector,
                    "signature": sig,
                    "stateMutability": item.get("stateMutability", "nonpayable"),
                })

        return {
            "is_safe": is_safe,
            "removed_functions": removed_functions,
            "added_functions": added_functions,
            "changed_functions": changed_functions,
            "modified_functions": changed_functions,
            "warnings": warnings,
            "v1_function_count": len(v1_funcs),
            "v2_function_count": len(v2_funcs),
        }

    @staticmethod
    def verify_initializers(v1_code: str, v2_code: str) -> Dict[str, Any]:
        """
        Verifies proxy initializer safety using brace-matched AST-like parsing:
        - Ensures implementation constructor calls `_disableInitializers()` and does not mutate state
        - Detects unprotected `initialize` / `reinitialize` functions
        - Extracts `reinitializer(N)` version
        """
        issues: List[str] = []
        warnings: List[str] = []
        is_safe = True

        v1_meta = SoliditySourceParser.extract_functions_metadata(v1_code)
        v2_meta = SoliditySourceParser.extract_functions_metadata(v2_code)

        v1_ctor = v1_meta.get("constructor")
        v2_ctor = v2_meta.get("constructor")

        v1_had_disable = bool(v1_ctor and "_disableInitializers" in v1_ctor["body"])
        v2_is_abstract = bool(re.search(r'\babstract\s+contract\b', SoliditySourceParser.strip_comments(v2_code)))

        constructor_guarded = False
        if v2_ctor is not None:
            ctor_body = v2_ctor["body"]
            if "_disableInitializers" in ctor_body:
                constructor_guarded = True
            else:
                issues.append(
                    "Constructor in V2 implementation does not call _disableInitializers(). Direct initialization takeover is possible."
                )
                is_safe = False

            # Check for state variable assignment inside constructor (ignoring comments / function calls)
            cleaned_ctor = re.sub(r'_disableInitializers\s*\(\s*\)\s*;', '', ctor_body).strip()
            if "=" in cleaned_ctor and "immutable" not in v2_code:
                issues.append(
                    "Constructor mutates state directly. In proxy implementations, constructor state is NOT persisted in proxy storage."
                )
                is_safe = False
        elif v1_had_disable and not v2_is_abstract:
            # V1 had _disableInitializers(), but concrete V2 dropped constructor guard
            issues.append(
                "V2 implementation omitted constructor _disableInitializers() lock that was present in V1."
            )
            is_safe = False

        has_initializer = False
        has_reinitializer = False
        reinitializer_version = None

        for fn in v2_meta["functions"]:
            name_lower = fn["name"].lower()
            mods = fn["modifiers"]
            body = fn["body"]

            has_init_mod = "initializer" in mods
            reinit_match = re.search(r'\breinitializer\s*\(\s*(\d+)\s*\)', fn["qualifiers"])
            if has_init_mod:
                has_initializer = True
            if reinit_match:
                has_reinitializer = True
                has_initializer = True
                reinitializer_version = int(reinit_match.group(1))

            if "init" in name_lower and fn["visibility"] in ("external", "public"):
                # Verify there is either an OZ modifier or an explicit state guard in body
                has_inline_guard = bool(
                    re.search(r'require\s*\([^;]*(?:==\s*address\(0\)|!initialized|_initialized|msg\.sender\s*==)', body)
                )
                if not has_init_mod and not reinit_match and not has_inline_guard:
                    issues.append(
                        f"Initializer function '{fn['name']}' lacks 'initializer'/'reinitializer' modifier or state guard! Arbitrary re-initialization takeover possible."
                    )
                    is_safe = False
                elif has_inline_guard and not has_init_mod and not reinit_match:
                    has_initializer = True
                    if v2_ctor is None and not v1_had_disable:
                        constructor_guarded = True
                        warnings.append(
                            f"'{fn['name']}' uses inline initialization guard; OpenZeppelin Initializable + _disableInitializers() is recommended."
                        )

        if not has_initializer and not has_reinitializer:
            warnings.append("No 'initializer' or 'reinitializer' modifier found in V2 implementation.")

        return {
            "is_safe": is_safe,
            "has_initializer": has_initializer,
            "has_reinitializer": has_reinitializer,
            "reinitializer_version": reinitializer_version,
            "constructor_guarded": constructor_guarded,
            "issues": issues,
            "warnings": warnings,
        }

    @staticmethod
    def _is_fn_protected(fn: Dict[str, Any]) -> Tuple[bool, str]:
        for mod in fn.get("modifiers", []):
            if UpgradeSafetyAnalyzer.AUTH_MODIFIER_PATTERN.match(mod):
                return True, mod
        body = fn.get("body", "")
        if re.search(r'require\s*\(\s*msg\.sender\s*==', body) or re.search(r'if\s*\(\s*msg\.sender\s*!=', body):
            return True, "inline msg.sender check"
        if "_checkOwner(" in body or "_checkRole(" in body:
            return True, "_checkOwner/_checkRole"
        return False, ""

    @staticmethod
    def detect_access_control_changes(v1_code: str, v2_code: str) -> Dict[str, Any]:
        """
        Detects access-control modifications:
        - Removal of `onlyOwner`, `onlyRole`, or inline msg.sender checks on existing functions
        - Addition of unprotected sensitive administrative setters in V2
        """
        v1_meta = SoliditySourceParser.extract_functions_metadata(v1_code)
        v2_meta = SoliditySourceParser.extract_functions_metadata(v2_code)

        v1_modifiers = set(re.findall(r'modifier\s+([a-zA-Z0-9_]+)', v1_code))
        v2_modifiers = set(re.findall(r'modifier\s+([a-zA-Z0-9_]+)', v2_code))

        v1_prot_map: Dict[str, str] = {}
        for fn in v1_meta["functions"]:
            if fn["visibility"] in ("external", "public"):
                prot, mod = UpgradeSafetyAnalyzer._is_fn_protected(fn)
                if prot:
                    v1_prot_map[fn["name"]] = mod

        v2_fn_map: Dict[str, Dict[str, Any]] = {}
        v2_prot_map: Dict[str, str] = {}
        protected_functions_list: List[Dict[str, str]] = []
        for fn in v2_meta["functions"]:
            if fn["visibility"] in ("external", "public"):
                v2_fn_map[fn["name"]] = fn
                prot, mod = UpgradeSafetyAnalyzer._is_fn_protected(fn)
                if prot:
                    v2_prot_map[fn["name"]] = mod
                    protected_functions_list.append({"function": fn["name"], "modifier": mod})

        dropped_protection = []
        is_safe = True

        # 1. Check V1 protected functions that lost protection in V2
        for func_name, prev_mod in v1_prot_map.items():
            if func_name in v2_fn_map and func_name not in v2_prot_map:
                dropped_protection.append({
                    "function": func_name,
                    "previous_modifier": prev_mod,
                    "issue": f"Access control '{prev_mod}' removed from public function '{func_name}' in V2! Exposed to unauthorized execution."
                })
                is_safe = False

        # 2. Check V2 sensitive admin/setter functions missing any access control
        for func_name, fn in v2_fn_map.items():
            if fn["stateMutability"] in ("view", "pure"):
                continue
            if func_name not in v2_prot_map and UpgradeSafetyAnalyzer.SENSITIVE_FN_PATTERN.match(func_name):
                # Avoid duplicating if already flagged above
                if func_name not in v1_prot_map:
                    dropped_protection.append({
                        "function": func_name,
                        "previous_modifier": "onlyOwner (expected)",
                        "issue": f"Privileged state-mutating function '{func_name}' has NO access control modifier or msg.sender check! Anyone can execute it."
                    })
                    is_safe = False

        return {
            "is_safe": is_safe,
            "v1_modifiers": list(v1_modifiers),
            "v2_modifiers": list(v2_modifiers),
            "dropped_protection": dropped_protection,
            "protected_functions": protected_functions_list,
            "protected_functions_v1": len(v1_prot_map),
            "protected_functions_v2": len(v2_prot_map),
        }

    @staticmethod
    def verify_bytecode_hash(v1_code: str, v2_code: str) -> Dict[str, Any]:
        """
        Computes Keccak-256 hashes and extracts Solidity compiler metadata versions.
        """
        h1 = keccak256_hex(v1_code.strip())
        h2 = keccak256_hex(v2_code.strip())
        solc_v1 = SoliditySourceParser.extract_pragma_version(v1_code)
        solc_v2 = SoliditySourceParser.extract_pragma_version(v2_code)

        return {
            "is_safe": True,
            "v1_hash": h1,
            "v2_hash": h2,
            "v1_bytecode_hash": h1,
            "v2_bytecode_hash": h2,
            "solc_version_v1": solc_v1,
            "solc_version_v2": solc_v2,
            "metadata_differs": h1 != h2 or solc_v1 != solc_v2,
            "is_identical": h1 == h2,
            "bytecode_size_v1": len(v1_code.encode("utf-8")),
            "bytecode_size_v2": len(v2_code.encode("utf-8")),
            "status": "VALIDATED" if h1 != h2 else "IDENTICAL_BYTECODE_WARNING",
        }
