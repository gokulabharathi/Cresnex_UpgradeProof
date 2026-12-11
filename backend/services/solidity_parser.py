import re
from typing import Dict, List, Any, Tuple, Optional

# ---------------------------------------------------------------------------
# Pure-Python Ethereum Keccak-256 (domain separator 0x01, NOT NIST SHA3 0x06)
# ---------------------------------------------------------------------------

_KECCAK_RC = [
    0x0000000000000001, 0x0000000000008082, 0x800000000000808A, 0x8000000080008000,
    0x000000000000808B, 0x0000000080000001, 0x8000000080008081, 0x8000000000008009,
    0x000000000000008A, 0x0000000000000088, 0x0000000080008009, 0x000000008000000A,
    0x000000008000808B, 0x800000000000008B, 0x8000000000008089, 0x8000000000008003,
    0x8000000000008002, 0x8000000000000080, 0x000000000000800A, 0x800000008000000A,
    0x8000000080008081, 0x8000000000008080, 0x0000000080000001, 0x8000000080008008,
]

_KECCAK_ROT = [
    [0, 36, 3, 41, 18],
    [1, 44, 10, 45, 2],
    [62, 6, 43, 15, 61],
    [28, 55, 25, 21, 56],
    [27, 20, 39, 8, 14],
]

_MASK64 = 0xFFFFFFFFFFFFFFFF


def _rotl64(x: int, n: int) -> int:
    n %= 64
    return ((x << n) | (x >> (64 - n))) & _MASK64


def _keccak_f1600(state: List[List[int]]) -> None:
    for rc in _KECCAK_RC:
        # Theta
        c = [state[x][0] ^ state[x][1] ^ state[x][2] ^ state[x][3] ^ state[x][4] for x in range(5)]
        d = [c[(x - 1) % 5] ^ _rotl64(c[(x + 1) % 5], 1) for x in range(5)]
        for x in range(5):
            for y in range(5):
                state[x][y] ^= d[x]

        # Rho and Pi
        b = [[0] * 5 for _ in range(5)]
        for x in range(5):
            for y in range(5):
                b[y][(2 * x + 3 * y) % 5] = _rotl64(state[x][y], _KECCAK_ROT[x][y])

        # Chi
        for x in range(5):
            for y in range(5):
                state[x][y] = b[x][y] ^ ((~b[(x + 1) % 5][y]) & b[(x + 2) % 5][y])

        # Iota
        state[0][0] ^= rc


def keccak256(data: bytes) -> bytes:
    """Compute standard Ethereum Keccak-256 digest (rate=136 bytes, domain=0x01)."""
    rate = 136
    padded = bytearray(data)
    padded.append(0x01)
    while len(padded) % rate != 0:
        padded.append(0x00)
    padded[-1] |= 0x80

    state = [[0] * 5 for _ in range(5)]
    for offset in range(0, len(padded), rate):
        block = padded[offset:offset + rate]
        for i in range(rate // 8):
            lane = int.from_bytes(block[i * 8:(i + 1) * 8], "little")
            state[i % 5][i // 5] ^= lane
        _keccak_f1600(state)

    out = bytearray()
    for i in range(4):  # 4 * 8 = 32 bytes = 256 bits
        out.extend(state[i % 5][i // 5].to_bytes(8, "little"))
    return bytes(out)


def keccak256_hex(text: str) -> str:
    """Return 0x-prefixed Keccak-256 hex digest of a UTF-8 string."""
    return "0x" + keccak256(text.encode("utf-8")).hex()


# ---------------------------------------------------------------------------
# Solidity Source Parser (Storage Layout, ABI, Functions, Initializers)
# ---------------------------------------------------------------------------

class SoliditySourceParser:
    """Deterministic parser for Solidity smart contract source code."""

    @staticmethod
    def strip_comments(code: str) -> str:
        """Remove // and /* */ comments while preserving newlines."""
        def _replace(match: re.Match) -> str:
            s = match.group(0)
            if s.startswith("//"):
                return ""
            # Preserve newline count for block comments
            return "\n" * s.count("\n")

        pattern = re.compile(r'//[^\n]*|/\*[\s\S]*?\*/|"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'')
        def _keep_strings(m: re.Match) -> str:
            text = m.group(0)
            if text.startswith('"') or text.startswith("'"):
                return text
            return _replace(m)

        return pattern.sub(_keep_strings, code)

    @staticmethod
    def extract_pragma_version(code: str) -> str:
        m = re.search(r'pragma\s+solidity\s+([^;]+);', code)
        return m.group(1).strip() if m else "unknown"

    @staticmethod
    def find_matching_brace(code: str, open_idx: int) -> int:
        """Return index of matching '}' for '{' at open_idx, or -1."""
        depth = 0
        i = open_idx
        n = len(code)
        in_str: Optional[str] = None
        while i < n:
            ch = code[i]
            if in_str:
                if ch == "\\" and i + 1 < n:
                    i += 2
                    continue
                if ch == in_str:
                    in_str = None
            else:
                if ch in ('"', "'"):
                    in_str = ch
                elif ch == "{":
                    depth += 1
                elif ch == "}":
                    depth -= 1
                    if depth == 0:
                        return i
            i += 1
        return -1

    @staticmethod
    def extract_contracts(code: str) -> List[Dict[str, str]]:
        """Extract all contract definitions (name, bases, body) from comment-stripped code."""
        clean = SoliditySourceParser.strip_comments(code)
        contracts: List[Dict[str, str]] = []
        pattern = re.compile(r'\b(?:abstract\s+)?contract\s+([A-Za-z_][A-Za-z0-9_]*)(?:\s+is\s+([^{]+))?\s*\{')
        for m in pattern.finditer(clean):
            open_idx = m.end() - 1
            close_idx = SoliditySourceParser.find_matching_brace(clean, open_idx)
            if close_idx != -1:
                contracts.append({
                    "name": m.group(1),
                    "bases": (m.group(2) or "").strip(),
                    "body": clean[open_idx + 1:close_idx],
                })
        return contracts

    @staticmethod
    def extract_primary_contract(code: str) -> Dict[str, str]:
        contracts = SoliditySourceParser.extract_contracts(code)
        if not contracts:
            return {"name": "Unknown", "bases": "", "body": SoliditySourceParser.strip_comments(code)}
        return contracts[-1]

    @staticmethod
    def _split_top_level_statements(body: str) -> List[str]:
        """Split contract body into top-level ';' statements, skipping '{...}' blocks."""
        stmts: List[str] = []
        buf: List[str] = []
        depth = 0
        paren_depth = 0
        in_str: Optional[str] = None
        i = 0
        n = len(body)
        while i < n:
            ch = body[i]
            if in_str:
                buf.append(ch)
                if ch == "\\" and i + 1 < n:
                    buf.append(body[i + 1])
                    i += 2
                    continue
                if ch == in_str:
                    in_str = None
                i += 1
                continue

            if ch in ('"', "'"):
                in_str = ch
                buf.append(ch)
            elif ch == "{":
                depth += 1
                buf.append(ch)
            elif ch == "}":
                depth = max(0, depth - 1)
                buf.append(ch)
                if depth == 0:
                    buf.clear()
            elif ch == "(":
                paren_depth += 1
                buf.append(ch)
            elif ch == ")":
                paren_depth = max(0, paren_depth - 1)
                buf.append(ch)
            elif ch == ";" and depth == 0 and paren_depth == 0:
                stmt = "".join(buf).strip()
                if stmt:
                    stmts.append(stmt)
                buf.clear()
            else:
                buf.append(ch)
            i += 1
        return stmts

    @staticmethod
    def _type_byte_size(sol_type: str) -> Tuple[int, int]:
        """
        Return (byte_size_if_packable, slots_used_if_full_slot).
        byte_size <= 32 indicates packable scalar; 0 means full-slot / multi-slot type.
        """
        t = re.sub(r'\s+', '', sol_type)
        # Fixed-size array e.g. uint256[46]
        arr_match = re.match(r'^(.+)\[(\d+)\]$', t)
        if arr_match:
            elem_type = arr_match.group(1)
            count = int(arr_match.group(2))
            elem_bytes, elem_slots = SoliditySourceParser._type_byte_size(elem_type)
            if elem_bytes > 0:
                elems_per_slot = max(1, 32 // elem_bytes)
                slots = (count + elems_per_slot - 1) // elems_per_slot
            else:
                slots = count * max(1, elem_slots)
            return (0, max(1, slots))

        if t.startswith("mapping(") or t.endswith("[]") or t in ("string", "bytes"):
            return (0, 1)
        if t == "bool":
            return (1, 1)
        if t == "address" or t == "addresspayable":
            return (20, 1)
        if t in ("uint", "int"):
            return (32, 1)
        m_int = re.match(r'^(?:u?int)(\d+)$', t)
        if m_int:
            bits = int(m_int.group(1))
            return (max(1, bits // 8), 1)
        m_bytes = re.match(r'^bytes(\d+)$', t)
        if m_bytes:
            return (int(m_bytes.group(1)), 1)
        # Custom struct / unknown -> assume 1 full slot conservatively
        return (0, 1)

    @staticmethod
    def _parse_state_var_decl(stmt: str) -> Optional[Dict[str, Any]]:
        """Parse a top-level statement as a Solidity state variable declaration if applicable."""
        # Normalize whitespace
        s = re.sub(r'\s+', ' ', stmt).strip()
        skip_prefixes = (
            "using ", "event ", "error ", "type ", "struct ", "enum ",
            "modifier ", "function ", "constructor", "fallback", "receive"
        )
        if any(s.startswith(p) for p in skip_prefixes):
            return None

        # Strip initializer `= ...` outside parentheses
        lhs = s
        paren_depth = 0
        for idx, ch in enumerate(s):
            if ch == "(":
                paren_depth += 1
            elif ch == ")":
                paren_depth = max(0, paren_depth - 1)
            elif ch == "=" and paren_depth == 0:
                # Ensure not '=>'
                if idx + 1 < len(s) and s[idx + 1] == ">":
                    continue
                lhs = s[:idx].strip()
                break

        # Constant / immutable variables do NOT consume storage slots
        tokens_check = set(re.findall(r'\b[a-zA-Z_][a-zA-Z0-9_]*\b', lhs))
        if "constant" in tokens_check or "immutable" in tokens_check:
            return None

        # Last identifier is variable name
        name_match = re.search(r'\b([A-Za-z_][A-Za-z0-9_]*)$', lhs)
        if not name_match:
            return None
        var_name = name_match.group(1)
        prefix = lhs[:name_match.start()].strip()
        if not prefix:
            return None

        # Strip visibility / override keywords from type expression
        vis = "internal"
        for kw in ("public", "private", "internal"):
            if re.search(rf'\b{kw}\b', prefix):
                vis = kw
                prefix = re.sub(rf'\b{kw}\b', '', prefix).strip()
        prefix = re.sub(r'\boverride(?:\s*\([^)]*\))?', '', prefix).strip()
        prefix = re.sub(r'\s+', ' ', prefix)
        # Normalize `mapping ( address => uint256 )` -> `mapping(address => uint256)`
        prefix = re.sub(r'mapping\s*\(\s*', 'mapping(', prefix)
        prefix = re.sub(r'\s*=>\s*', ' => ', prefix)
        prefix = re.sub(r'\s*\)', ')', prefix)

        if not prefix:
            return None

        return {"label": var_name, "type": prefix, "visibility": vis}

    @staticmethod
    def parse_storage_layout(code: str) -> List[Dict[str, Any]]:
        """Parse Solidity contract state variables into EVM storage slot & offset mappings."""
        contract = SoliditySourceParser.extract_primary_contract(code)
        stmts = SoliditySourceParser._split_top_level_statements(contract["body"])

        slots: List[Dict[str, Any]] = []
        cur_slot = 0
        cur_offset = 0

        for stmt in stmts:
            var = SoliditySourceParser._parse_state_var_decl(stmt)
            if not var:
                continue

            byte_size, full_slots = SoliditySourceParser._type_byte_size(var["type"])
            if byte_size > 0 and byte_size <= 32:
                if cur_offset + byte_size > 32:
                    cur_slot += 1
                    cur_offset = 0
                slots.append({
                    "label": var["label"],
                    "slot": str(cur_slot),
                    "offset": cur_offset,
                    "type": var["type"],
                    "visibility": var["visibility"],
                })
                cur_offset += byte_size
                if cur_offset >= 32:
                    cur_slot += 1
                    cur_offset = 0
            else:
                if cur_offset > 0:
                    cur_slot += 1
                    cur_offset = 0
                start_slot = cur_slot
                end_slot = cur_slot + full_slots - 1
                slot_str = str(start_slot) if full_slots == 1 else f"{start_slot}..{end_slot}"
                slots.append({
                    "label": var["label"],
                    "slot": slot_str,
                    "offset": 0,
                    "type": var["type"],
                    "visibility": var["visibility"],
                })
                cur_slot = end_slot + 1
                cur_offset = 0

        return slots

    @staticmethod
    def _normalize_abi_type(raw_type: str) -> str:
        t = re.sub(r'\b(?:memory|calldata|storage)\b', '', raw_type).strip()
        t = re.sub(r'\s+', '', t)
        if t == "uint":
            return "uint256"
        if t == "int":
            return "int256"
        if t.startswith("uint["):
            return "uint256" + t[4:]
        if t.startswith("int["):
            return "int256" + t[3:]
        if t == "addresspayable":
            return "address"
        return t

    @staticmethod
    def _parse_params(params_str: str) -> List[Dict[str, str]]:
        params_str = params_str.strip()
        if not params_str:
            return []
        parts: List[str] = []
        buf: List[str] = []
        depth = 0
        for ch in params_str:
            if ch in "([":
                depth += 1
            elif ch in ")]":
                depth = max(0, depth - 1)
            if ch == "," and depth == 0:
                parts.append("".join(buf).strip())
                buf.clear()
            else:
                buf.append(ch)
        if buf:
            parts.append("".join(buf).strip())

        parsed: List[Dict[str, str]] = []
        for idx, p in enumerate(parts):
            if not p:
                continue
            tokens = p.split()
            if len(tokens) == 1:
                p_type = SoliditySourceParser._normalize_abi_type(tokens[0])
                p_name = f"arg{idx}"
            else:
                # Check if last token is a data location or part of type
                if tokens[-1] in ("memory", "calldata", "storage") or tokens[-1].endswith("]") or tokens[-1] == "payable":
                    p_type = SoliditySourceParser._normalize_abi_type(" ".join(tokens))
                    p_name = f"arg{idx}"
                else:
                    p_name = tokens[-1]
                    p_type = SoliditySourceParser._normalize_abi_type(" ".join(tokens[:-1]))
            parsed.append({"name": p_name, "type": p_type})
        return parsed

    @staticmethod
    def extract_functions_metadata(code: str) -> Dict[str, Any]:
        """Extract constructor and all functions (with header qualifiers and brace-matched bodies)."""
        contract = SoliditySourceParser.extract_primary_contract(code)
        body = contract["body"]

        constructor_info: Optional[Dict[str, Any]] = None
        ctor_match = re.search(r'\bconstructor\s*\(([^)]*)\)\s*([^{;]*)\{', body)
        if ctor_match:
            open_idx = ctor_match.end() - 1
            close_idx = SoliditySourceParser.find_matching_brace(body, open_idx)
            if close_idx != -1:
                constructor_info = {
                    "params": ctor_match.group(1).strip(),
                    "qualifiers": ctor_match.group(2).strip(),
                    "body": body[open_idx + 1:close_idx],
                }

        functions: List[Dict[str, Any]] = []
        fn_pattern = re.compile(r'\bfunction\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*([^{;]*)([\{;])')
        for m in fn_pattern.finditer(body):
            fn_name = m.group(1)
            params_str = m.group(2)
            qualifiers = re.sub(r'\s+', ' ', m.group(3)).strip()
            term = m.group(4)
            fn_body = ""
            if term == "{":
                open_idx = m.end() - 1
                close_idx = SoliditySourceParser.find_matching_brace(body, open_idx)
                if close_idx != -1:
                    fn_body = body[open_idx + 1:close_idx]

            vis = "public"
            for v in ("external", "public", "internal", "private"):
                if re.search(rf'\b{v}\b', qualifiers):
                    vis = v
                    break

            mutability = "nonpayable"
            for mut in ("view", "pure", "payable"):
                if re.search(rf'\b{mut}\b', qualifiers):
                    mutability = mut
                    break

            # Extract modifier invocations (excluding visibility, mutability, virtual, override, returns(...))
            q_clean = re.sub(r'\breturns\s*\([^)]*\)', '', qualifiers)
            q_clean = re.sub(r'\boverride\s*(?:\([^)]*\))?', '', q_clean)
            q_clean = re.sub(r'\b(?:external|public|internal|private|view|pure|payable|virtual)\b', '', q_clean)
            modifiers = re.findall(r'\b([A-Za-z_][A-Za-z0-9_]*)(?:\s*\([^)]*\))?', q_clean)

            functions.append({
                "name": fn_name,
                "inputs": SoliditySourceParser._parse_params(params_str),
                "visibility": vis,
                "stateMutability": mutability,
                "modifiers": modifiers,
                "qualifiers": qualifiers,
                "body": fn_body,
            })

        return {
            "contract_name": contract["name"],
            "bases": contract["bases"],
            "constructor": constructor_info,
            "functions": functions,
        }

    @staticmethod
    def parse_abi(code: str) -> List[Dict[str, Any]]:
        """Build JSON ABI list for all public/external functions + public state variable getters."""
        meta = SoliditySourceParser.extract_functions_metadata(code)
        abi: List[Dict[str, Any]] = []
        seen_sigs = set()

        for fn in meta["functions"]:
            if fn["visibility"] not in ("external", "public"):
                continue
            sig = f"{fn['name']}({','.join(i['type'] for i in fn['inputs'])})"
            if sig in seen_sigs:
                continue
            seen_sigs.add(sig)
            selector = "0x" + keccak256(sig.encode("utf-8")).hex()[:8]
            abi.append({
                "name": fn["name"],
                "type": "function",
                "inputs": fn["inputs"],
                "stateMutability": fn["stateMutability"],
                "selector": selector,
            })

        # Public state variable getters
        storage_vars = SoliditySourceParser.parse_storage_layout(code)
        for var in storage_vars:
            if var.get("visibility") != "public":
                continue
            v_type = var["type"].strip()
            inputs: List[Dict[str, str]] = []
            # mapping(key => val) -> getter takes key
            m_map = re.match(r'^mapping\(([^=]+)=>(.+)\)$', v_type)
            if m_map:
                key_t = SoliditySourceParser._normalize_abi_type(m_map.group(1).strip())
                inputs.append({"name": "key", "type": key_t})
            elif v_type.endswith("]") and "[" in v_type:
                inputs.append({"name": "index", "type": "uint256"})

            sig = f"{var['label']}({','.join(i['type'] for i in inputs)})"
            if sig in seen_sigs:
                continue
            seen_sigs.add(sig)
            selector = "0x" + keccak256(sig.encode("utf-8")).hex()[:8]
            abi.append({
                "name": var["label"],
                "type": "function",
                "inputs": inputs,
                "stateMutability": "view",
                "selector": selector,
            })

        return abi
