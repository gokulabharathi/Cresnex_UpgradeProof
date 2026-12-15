import json
import re
import shutil
import subprocess
import tempfile
import os
from typing import Dict, List, Any, Set
from services.solidity_parser import SoliditySourceParser


class CTVDVulnerabilityEngine:
    """
    CTVD (Contract Transition & Vulnerability Detection) Graph Engine + Slither Integration.

    Constructs a Control-Flow & Data-Flow Transition Graph over Solidity V1 and V2:
      - Nodes: functions, state variables, external call targets, dangerous sinks
      - Edges: CALLS, READS, WRITES, GUARDS, EXTERNAL_CALL
    Detects:
      1. Reentrancy (CEI violations: EXTERNAL_CALL edge before WRITES edge without nonReentrant)
      2. Dangerous delegatecall / selfdestruct sinks
      3. Unchecked low-level .call / .send return values
      4. tx.origin authorization vulnerabilities
      5. Unprotected UUPS upgrade hooks (_authorizeUpgrade / upgradeTo)
      6. Cross-version transition drift (new unguarded external calls or new state-write paths in V2)
    """

    REENTRANCY_GUARD_RE = re.compile(r'\b(nonReentrant|lock|mutex)\b')
    EXTERNAL_CALL_RE = re.compile(
        r'(\.\s*call(?:\s*\.\s*(?:value|gas)\s*\([^)]*\))*\s*(?:\{[^}]*\})?\s*\(|\.\s*delegatecall\s*\(|\.\s*send\s*\(|\.\s*transfer\s*\()'
    )
    DELEGATECALL_RE = re.compile(r'\.\s*delegatecall\s*\(')
    SELFDESTRUCT_RE = re.compile(r'\b(?:selfdestruct|suicide)\s*\(')
    TX_ORIGIN_RE = re.compile(r'\btx\.origin\b')
    ARRAY_LENGTH_WRITE_RE = re.compile(r'\b[A-Za-z_][A-Za-z0-9_]*\s*\.\s*length\s*(?:[+\-*/]?=(?!=)|\+\+|--)')

    @staticmethod
    def _build_contract_graph(code: str, version_label: str) -> Dict[str, Any]:
        meta = SoliditySourceParser.extract_functions_metadata(code)
        storage = SoliditySourceParser.parse_storage_layout(code)
        var_names = {s["label"] for s in storage}
        fn_names = {f["name"] for f in meta["functions"]}

        nodes: List[Dict[str, Any]] = []
        edges: List[Dict[str, Any]] = []

        for s in storage:
            nodes.append({
                "id": f"{version_label}:var:{s['label']}",
                "label": s["label"],
                "kind": "STATE_VAR",
                "slot": s["slot"],
                "type": s["type"],
            })

        fn_profiles: Dict[str, Dict[str, Any]] = {}

        for fn in meta["functions"]:
            fn_id = f"{version_label}:fn:{fn['name']}"
            body = fn.get("body", "")
            mods = fn.get("modifiers", [])
            is_protected = bool(mods) or bool(
                re.search(r'require\s*\(\s*msg\.sender\s*==|if\s*\(\s*msg\.sender\s*!=|_checkOwner\(|_checkRole\(', body)
            )
            has_reentrancy_guard = any(CTVDVulnerabilityEngine.REENTRANCY_GUARD_RE.search(m) for m in mods)

            nodes.append({
                "id": fn_id,
                "label": f"{fn['name']}()",
                "kind": "FUNCTION",
                "visibility": fn["visibility"],
                "mutability": fn["stateMutability"],
                "protected": is_protected,
            })

            # Analyze statements in order for CEI graph edges
            lines = [ln.strip() for ln in re.split(r'[;\n]', body) if ln.strip()]
            first_ext_call_idx = None
            writes_after_ext_call: List[str] = []
            written_vars: Set[str] = set()
            read_vars: Set[str] = set()
            external_calls: List[str] = []
            internal_calls: List[str] = []

            for idx, line in enumerate(lines):
                # External call detection
                ext_m = CTVDVulnerabilityEngine.EXTERNAL_CALL_RE.search(line)
                if ext_m:
                    external_calls.append(ext_m.group(1).strip())
                    if first_ext_call_idx is None:
                        first_ext_call_idx = idx
                    edges.append({
                        "source": fn_id,
                        "target": f"{version_label}:sink:external_call",
                        "type": "EXTERNAL_CALL",
                    })

                # State variable writes: var = ..., var += ..., var -= ..., var++
                for v in var_names:
                    write_re = re.compile(rf'\b{re.escape(v)}\b(?:\s*\[[^\]]+\])*\s*(?:[+\-*/]?=(?!=)|\+\+|--)')
                    if write_re.search(line):
                        written_vars.add(v)
                        edges.append({
                            "source": fn_id,
                            "target": f"{version_label}:var:{v}",
                            "type": "WRITES",
                        })
                        if first_ext_call_idx is not None and idx > first_ext_call_idx:
                            writes_after_ext_call.append(v)
                    elif re.search(rf'\b{re.escape(v)}\b', line):
                        read_vars.add(v)
                        edges.append({
                            "source": fn_id,
                            "target": f"{version_label}:var:{v}",
                            "type": "READS",
                        })

                # Internal function call edges
                for callee in fn_names:
                    if callee != fn["name"] and re.search(rf'\b{re.escape(callee)}\s*\(', line):
                        internal_calls.append(callee)
                        edges.append({
                            "source": fn_id,
                            "target": f"{version_label}:fn:{callee}",
                            "type": "CALLS",
                        })

            for m in mods:
                edges.append({
                    "source": f"{version_label}:guard:{m}",
                    "target": fn_id,
                    "type": "GUARDS",
                })

            fn_profiles[fn["name"]] = {
                "visibility": fn["visibility"],
                "mutability": fn["stateMutability"],
                "modifiers": mods,
                "protected": is_protected,
                "has_reentrancy_guard": has_reentrancy_guard,
                "written_vars": sorted(written_vars),
                "read_vars": sorted(read_vars),
                "external_calls": external_calls,
                "internal_calls": internal_calls,
                "writes_after_ext_call": sorted(set(writes_after_ext_call)),
                "body": body,
            }

        return {
            "contract_name": meta["contract_name"],
            "nodes": nodes,
            "edges": edges,
            "functions": fn_profiles,
        }

    @staticmethod
    def _run_slither_if_available(v2_code: str) -> Dict[str, Any]:
        slither_bin = shutil.which("slither")
        if not slither_bin:
            return {
                "available": False,
                "executed": False,
                "findings": [],
                "summary": "Slither CLI not installed locally; executed CTVD Graph Static Analyzer.",
            }

        try:
            with tempfile.TemporaryDirectory() as tmpdir:
                sol_path = os.path.join(tmpdir, "TargetV2.sol")
                with open(sol_path, "w", encoding="utf-8") as f:
                    f.write(v2_code)
                proc = subprocess.run(
                    [slither_bin, sol_path, "--json", "-"],
                    capture_output=True,
                    text=True,
                    timeout=20,
                )
                findings = []
                if proc.stdout.strip():
                    parsed = json.loads(proc.stdout)
                    for det in parsed.get("results", {}).get("detectors", []):
                        findings.append({
                            "detector": det.get("check", "slither"),
                            "severity": det.get("impact", "Medium").upper(),
                            "description": det.get("description", "").strip(),
                        })
                if proc.returncode != 0 and not findings and not proc.stdout.strip():
                    return {
                        "available": True,
                        "executed": False,
                        "findings": [],
                        "summary": "Slither compilation skipped (matching solc version unavailable); executed CTVD Graph Static Analyzer.",
                    }
                return {
                    "available": True,
                    "executed": True,
                    "findings": findings,
                    "summary": f"Slither analyzed TargetV2.sol ({len(findings)} detector finding(s)).",
                }
        except Exception as e:
            return {
                "available": True,
                "executed": False,
                "findings": [],
                "summary": f"Slither skipped ({e}); executed CTVD Graph Static Analyzer.",
            }

    @staticmethod
    def analyze(v1_code: str, v2_code: str) -> Dict[str, Any]:
        """
        Execute CTVD Graph Vulnerability Detection across V1 -> V2 transition + Slither.
        """
        v1_graph = CTVDVulnerabilityEngine._build_contract_graph(v1_code, "V1")
        v2_graph = CTVDVulnerabilityEngine._build_contract_graph(v2_code, "V2")
        slither_res = CTVDVulnerabilityEngine._run_slither_if_available(v2_code)

        findings: List[Dict[str, Any]] = []
        v1_fns = v1_graph["functions"]
        v2_fns = v2_graph["functions"]

        for fn_name, prof in v2_fns.items():
            body = prof["body"]

            # 1. Reentrancy (CEI violation in CTVD Data/Call Graph)
            if prof["writes_after_ext_call"] and not prof["has_reentrancy_guard"]:
                findings.append({
                    "id": f"CTVD-CEI-{fn_name}",
                    "detector": "CTVD-Reentrancy-CEI-Graph",
                    "severity": "CRITICAL",
                    "function": fn_name,
                    "title": f"Reentrancy / CEI Violation in '{fn_name}()'",
                    "description": (
                        f"External call executes before state variable write(s) {prof['writes_after_ext_call']} "
                        f"without a nonReentrant guard."
                    ),
                    "recommendation": "Update state variables before external calls (Checks-Effects-Interactions) or add nonReentrant.",
                })

            # 2. Dangerous delegatecall sink
            if CTVDVulnerabilityEngine.DELEGATECALL_RE.search(body):
                findings.append({
                    "id": f"CTVD-DELEGATECALL-{fn_name}",
                    "detector": "CTVD-Delegatecall-Sink",
                    "severity": "CRITICAL",
                    "function": fn_name,
                    "title": f"Arbitrary delegatecall Sink in '{fn_name}()'",
                    "description": "Implementation contract invokes delegatecall(), risking proxy storage takeover or selfdestruct.",
                    "recommendation": "Remove delegatecall from implementation logic or restrict target strictly to immutable libraries.",
                })

            # 3. Selfdestruct sink
            if CTVDVulnerabilityEngine.SELFDESTRUCT_RE.search(body):
                findings.append({
                    "id": f"CTVD-SELFDESTRUCT-{fn_name}",
                    "detector": "CTVD-Selfdestruct-Sink",
                    "severity": "CRITICAL",
                    "function": fn_name,
                    "title": f"selfdestruct Sink Detected in '{fn_name}()'",
                    "description": "Implementation contains selfdestruct(), which can permanently brick all proxy instances.",
                    "recommendation": "Eliminate selfdestruct() from upgradeable implementation contracts.",
                })

            # 4. tx.origin authentication
            if CTVDVulnerabilityEngine.TX_ORIGIN_RE.search(body):
                findings.append({
                    "id": f"CTVD-TXORIGIN-{fn_name}",
                    "detector": "CTVD-TxOrigin-Auth",
                    "severity": "CRITICAL",
                    "function": fn_name,
                    "title": f"Unsafe tx.origin Authorization in '{fn_name}()'",
                    "description": "Using tx.origin for authorization exposes callers to phishing relay attacks.",
                    "recommendation": "Replace tx.origin with msg.sender.",
                })

            # 5. Unchecked low-level .call / .send return value
            if re.search(r'(?:\.\s*call(?:\s*\.\s*(?:value|gas)\s*\([^)]*\))*\s*(?:\{[^}]*\})?\s*\(|\.\s*send\s*\()', body):
                has_return_check = bool(
                    (
                        re.search(r'(?:bool\s+([A-Za-z_][A-Za-z0-9_]*)\s*(?:,|=)|\([ ]*bool\s+([A-Za-z_][A-Za-z0-9_]*)\s*,)', body)
                        and re.search(r'(?:require|if|assert)\s*\(', body)
                    )
                    or re.search(r'(?:require|if|assert)\s*\([^;]*(?:\.\s*call|\.\s*send)', body)
                )
                if not has_return_check:
                    findings.append({
                        "id": f"CTVD-UNCHECKED-{fn_name}",
                        "detector": "CTVD-Unchecked-Call",
                        "severity": "HIGH",
                        "function": fn_name,
                        "title": f"Unchecked Low-Level Call Return in '{fn_name}()'",
                        "description": "Low-level .call() or .send() return status is not verified with require()/revert.",
                        "recommendation": "Check the boolean return value and revert on failure.",
                    })

            # 5b. SWC-124 Arbitrary storage write via dynamic array length mutation
            if CTVDVulnerabilityEngine.ARRAY_LENGTH_WRITE_RE.search(body) and not prof["protected"]:
                findings.append({
                    "id": f"CTVD-ARRAYLEN-{fn_name}",
                    "detector": "CTVD-Arbitrary-Storage-Write",
                    "severity": "CRITICAL",
                    "function": fn_name,
                    "title": f"Unprotected Dynamic Array Length Mutation in '{fn_name}()'",
                    "description": "Public function mutates dynamic array .length without access control, enabling arbitrary storage slot overwrite (SWC-124).",
                    "recommendation": "Restrict array length writes with access control and avoid direct .length assignment.",
                })

            # 6. Unprotected UUPS upgrade hook
            if fn_name in ("_authorizeUpgrade", "upgradeTo", "upgradeToAndCall") and not prof["protected"]:
                findings.append({
                    "id": f"CTVD-UUPS-{fn_name}",
                    "detector": "CTVD-Upgrade-Hook-Auth",
                    "severity": "CRITICAL",
                    "function": fn_name,
                    "title": f"Unprotected UUPS Upgrade Hook '{fn_name}()'",
                    "description": "Proxy upgrade authorization function lacks onlyOwner/onlyRole/msg.sender restriction.",
                    "recommendation": "Protect _authorizeUpgrade with onlyOwner or role-based access control.",
                })

            # 7. Cross-Version Transition Drift (new external call edge in V2)
            if fn_name in v1_fns:
                v1_ext = len(v1_fns[fn_name]["external_calls"])
                v2_ext = len(prof["external_calls"])
                if v2_ext > v1_ext and not prof["protected"]:
                    findings.append({
                        "id": f"CTVD-DRIFT-{fn_name}",
                        "detector": "CTVD-Transition-Graph-Diff",
                        "severity": "MEDIUM",
                        "function": fn_name,
                        "title": f"New Unprotected External Call Path in '{fn_name}()'",
                        "description": f"V2 introduces {v2_ext - v1_ext} new external call edge(s) compared to V1 without added access guard.",
                        "recommendation": "Review newly added external call edges for reentrancy and caller authorization.",
                    })

        # Merge Slither findings if Slither ran
        for idx, sf in enumerate(slither_res.get("findings", [])):
            findings.append({
                "id": f"SLITHER-{idx + 1}",
                "detector": f"Slither:{sf['detector']}",
                "severity": sf["severity"],
                "function": "contract",
                "title": f"Slither Detector: {sf['detector']}",
                "description": sf["description"],
                "recommendation": "Address Slither static analysis finding before deployment.",
            })

        critical_count = sum(1 for f in findings if f["severity"] == "CRITICAL")
        high_count = sum(1 for f in findings if f["severity"] == "HIGH")
        medium_count = sum(1 for f in findings if f["severity"] == "MEDIUM")

        is_safe = critical_count == 0 and high_count == 0
        transition_diffs = {
            "added_functions": sorted(set(v2_fns.keys()) - set(v1_fns.keys())),
            "removed_functions": sorted(set(v1_fns.keys()) - set(v2_fns.keys())),
            "preserved_functions": sorted(set(v1_fns.keys()) & set(v2_fns.keys())),
        }

        return {
            "is_safe": is_safe,
            "engine": "CTVD Graph Analyzer v1.0 + Slither",
            "slither_available": slither_res["available"],
            "slither_executed": slither_res["executed"],
            "slither_summary": slither_res["summary"],
            "critical_count": critical_count,
            "high_count": high_count,
            "medium_count": medium_count,
            "findings": findings,
            "transition_diff": transition_diffs,
            "graph_stats": {
                "v1_nodes": len(v1_graph["nodes"]),
                "v1_edges": len(v1_graph["edges"]),
                "v2_nodes": len(v2_graph["nodes"]),
                "v2_edges": len(v2_graph["edges"]),
                "call_edges": sum(1 for e in v2_graph["edges"] if e["type"] in ("CALLS", "EXTERNAL_CALL")),
                "state_write_edges": sum(1 for e in v2_graph["edges"] if e["type"] == "WRITES"),
                "guard_edges": sum(1 for e in v2_graph["edges"] if e["type"] == "GUARDS"),
            },
            "graph_nodes": v2_graph["nodes"][:24],
            "graph_edges": v2_graph["edges"][:32],
        }
