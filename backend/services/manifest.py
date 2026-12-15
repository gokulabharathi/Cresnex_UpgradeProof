import datetime
import json
import time
from typing import Dict, Any, List
from services.ipfs import compute_cid_v0
from services.solidity_parser import keccak256_hex


class SafetyManifestGenerator:
    """
    Modules 7 & 8: Safety Evidence Manifest Generator & Upgrade Decision Engine.
    Combines all validation results into a structured Keccak-256 hashed evidence record
    and determines PASS, WARNING, or BLOCK decision.
    """

    @staticmethod
    def generate_manifest(
        proposal_id: str,
        proxy_address: str,
        v1_name: str,
        v2_name: str,
        verification_results: Dict[str, Any],
    ) -> Dict[str, Any]:
        proxy_res = verification_results.get("proxy_relationship", {"is_safe": True, "warnings": []})
        storage_res = verification_results.get("storage_layout", {})
        abi_res = verification_results.get("abi_compatibility", {})
        init_res = verification_results.get("initializers", {})
        access_res = verification_results.get("access_control", {})
        bytecode_res = verification_results.get("bytecode", {})
        ctvd_res = verification_results.get("ctvd", {"is_safe": True, "critical_count": 0, "high_count": 0, "medium_count": 0})
        foundry_res = verification_results.get("foundry_tests", {})

        proxy_safe = proxy_res.get("is_safe", True)
        storage_safe = storage_res.get("is_safe", False)
        abi_safe = abi_res.get("is_safe", False)
        initializer_safe = init_res.get("is_safe", False)
        access_safe = access_res.get("is_safe", False)
        ctvd_safe = ctvd_res.get("is_safe", True)
        foundry_safe = foundry_res.get("passed", False)

        is_overall_safe = (
            proxy_safe
            and storage_safe
            and abi_safe
            and initializer_safe
            and access_safe
            and ctvd_safe
            and foundry_safe
        )

        # Collect non-blocking warning signals for PASS vs WARNING
        warning_reasons: List[str] = []
        warning_reasons.extend(proxy_res.get("warnings", []))
        warning_reasons.extend(init_res.get("warnings", []))
        if ctvd_res.get("medium_count", 0) > 0:
            warning_reasons.append(f"CTVD flagged {ctvd_res['medium_count']} medium-severity transition note(s).")
        if bytecode_res.get("is_identical"):
            warning_reasons.append("V1 and V2 source/bytecode digests are identical.")
        if (
            bytecode_res.get("solc_version_v1")
            and bytecode_res.get("solc_version_v2")
            and bytecode_res.get("solc_version_v1") != bytecode_res.get("solc_version_v2")
        ):
            warning_reasons.append(
                f"Compiler pragma differs ({bytecode_res.get('solc_version_v1')} -> {bytecode_res.get('solc_version_v2')})."
            )

        if not is_overall_safe:
            decision = "BLOCK"
            verdict = "REJECTED_UNSAFE"
        elif warning_reasons:
            decision = "WARNING"
            verdict = "WARNING_REVIEW_REQUIRED"
        else:
            decision = "PASS"
            verdict = "VERIFIED_SAFE"

        # Calculate risk score (0 = Perfect, 100 = Critical Vulnerability)
        risk_score = 0
        if not proxy_safe:
            risk_score += 20
        if not storage_safe:
            risk_score += 40
        if not access_safe:
            risk_score += 30
        if not ctvd_safe:
            risk_score += 35
        if not abi_safe:
            risk_score += 15
        if not initializer_safe:
            risk_score += 10
        if not foundry_safe:
            risk_score += 10
        if decision == "WARNING":
            risk_score += min(15, 5 * len(warning_reasons))

        risk_score = min(risk_score, 100)

        timestamp = int(time.time())
        iso_timestamp = datetime.datetime.now(datetime.timezone.utc).isoformat()

        manifest_payload = {
            "version": "1.1.0",
            "protocol": "Cresnex UpgradeProof",
            "proposal_id": proposal_id,
            "timestamp": timestamp,
            "proxy_address": proxy_address,
            "implementations": {
                "v1_contract": v1_name,
                "v2_contract": v2_name,
            },
            "decision": decision,
            "verdict": verdict,
            "risk_score": risk_score,
            "warning_reasons": warning_reasons,
            "checks": {
                "1_proxy_relationship_validation": proxy_res,
                "2_storage_layout_diff": storage_res,
                "3_abi_selector_compatibility": abi_res,
                "4_initializer_verification": init_res,
                "5_access_control_detection": access_res,
                "6_ctvd_slither_vulnerability_scan": ctvd_res,
                "7_bytecode_hash_verification": bytecode_res,
                "8_foundry_behavioural_tests": foundry_res,
            },
        }

        serialized = json.dumps(manifest_payload, sort_keys=True, separators=(",", ":"))
        manifest_hash = keccak256_hex(serialized) if is_overall_safe else ("0x" + "0" * 64)
        ipfs_hash = (
            compute_cid_v0(serialized.encode("utf-8"))
            if is_overall_safe
            else "UNAVAILABLE_SAFETY_VIOLATION"
        )

        return {
            "manifest_hash": manifest_hash,
            "ipfs_hash": ipfs_hash,
            "is_safe": is_overall_safe,
            "decision": decision,
            "verdict": verdict,
            "risk_score": risk_score,
            "warning_reasons": warning_reasons,
            "timestamp": iso_timestamp,
            "manifest_data": manifest_payload,
        }
