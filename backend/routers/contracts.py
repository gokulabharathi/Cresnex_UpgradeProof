from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import uuid
import datetime

from database.session import SessionLocal, init_db
from database.models import UpgradeProposal, VerificationResult, SafetyManifest, MultiSigSignature
from services.analyzer import UpgradeSafetyAnalyzer
from services.ctvd import CTVDVulnerabilityEngine
from services.foundry_runner import FoundrySecurityRunner
from services.ipfs import upload_to_ipfs
from services.manifest import SafetyManifestGenerator
from services.proxy_validator import ProxyRelationshipValidator
from services.solidity_parser import SoliditySourceParser

router = APIRouter(prefix="/api/contracts", tags=["contracts"])

init_db()


class StorageSlot(BaseModel):
    label: str
    slot: str
    offset: int = 0
    type: str


class VerifyUpgradeRequest(BaseModel):
    title: str
    description: Optional[str] = ""
    network: str = "Sepolia Testnet"
    proxy_address: str
    v1_address: str = "0x8b32A2981329C1E19d7d4F0c13f640e340F5E890"
    v2_address: str = "0x3F17b3C5e378A6d2460621A5cE4122d640f098F2"
    v1_contract_name: str
    v2_contract_name: str
    v1_code: str
    v2_code: str
    v1_storage_layout: Optional[List[StorageSlot]] = None
    v2_storage_layout: Optional[List[StorageSlot]] = None
    v1_abi: Optional[List[Dict[str, Any]]] = None
    v2_abi: Optional[List[Dict[str, Any]]] = None
    parse_from_source: Optional[bool] = None
    verify_onchain: bool = False


class SignProposalRequest(BaseModel):
    proposal_id: str
    signer_address: str
    signature: str


class ScheduleProposalRequest(BaseModel):
    proposal_id: str
    timelock_delay_seconds: int = 172800


class ExecuteProposalRequest(BaseModel):
    proposal_id: str
    tx_hash: Optional[str] = None


class FetchSourceRequest(BaseModel):
    network: str = "Sepolia Testnet"
    address: str


class IpfsPinRequest(BaseModel):
    proposal_id: Optional[str] = None
    manifest: Dict[str, Any]


def _serialize_proposal(prop: UpgradeProposal) -> Dict[str, Any]:
    vr = prop.verification_result
    manifest = prop.manifest
    sigs = prop.signatures or []

    verification_bundle = None
    verification_data = None
    if vr:
        warnings_blob = vr.overall_warnings or {}
        decision = warnings_blob.get("decision", "PASS" if vr.is_safe else "BLOCK")
        warning_reasons = warnings_blob.get("warning_reasons", [])
        proxy_rel = warnings_blob.get("proxy_relationship", {})
        ctvd_res = warnings_blob.get("ctvd", {})

        verification_bundle = {
            "proxy_relationship": proxy_rel,
            "storage_layout": vr.storage_layout_diff,
            "abi_compatibility": vr.abi_selector_diff,
            "initializers": vr.initializer_check,
            "access_control": vr.access_control_diff,
            "ctvd": ctvd_res,
            "bytecode": vr.bytecode_hash_check,
            "foundry_tests": vr.foundry_test_result,
        }
        verification_data = {
            "is_safe": vr.is_safe,
            "decision": decision,
            "risk_score": prop.risk_score,
            "verdict": (
                "WARNING_REVIEW_REQUIRED"
                if decision == "WARNING"
                else "VERIFIED_SAFE"
                if vr.is_safe
                else "REJECTED_UNSAFE"
            ),
            "warning_reasons": warning_reasons,
            "proxy_relationship": proxy_rel,
            "storage": vr.storage_layout_diff,
            "abi": vr.abi_selector_diff,
            "initializers": vr.initializer_check,
            "access_control": vr.access_control_diff,
            "ctvd": ctvd_res,
            "bytecode": vr.bytecode_hash_check,
            "foundry": vr.foundry_test_result,
            "manifest_hash": manifest.manifest_hash if manifest else ("0x" + "0" * 64),
            "ipfs_hash": manifest.ipfs_hash if manifest else "UNAVAILABLE_SAFETY_VIOLATION",
            "timestamp": prop.created_at.isoformat() if prop.created_at else "",
        }

    meta_blob = (vr.overall_critical or {}) if vr else {}
    return {
        "id": prop.id,
        "title": prop.title,
        "description": prop.description,
        "network": meta_blob.get("network", "Sepolia Testnet"),
        "proxy_address": prop.proxy_address,
        "v1_address": meta_blob.get("v1_address", ""),
        "v2_address": meta_blob.get("v2_address", ""),
        "v1_contract_name": prop.v1_contract_name,
        "v2_contract_name": prop.v2_contract_name,
        "decision": (vr.overall_warnings or {}).get("decision", "BLOCK") if vr else "PENDING",
        "status": prop.status,
        "risk_score": prop.risk_score,
        "created_at": prop.created_at.isoformat() if prop.created_at else "",
        "verification_results": verification_bundle,
        "verification_data": verification_data,
        "manifest": manifest.manifest_data if manifest else None,
        "signatures": [
            {
                "signer_address": s.signer_address,
                "signature": s.signature,
                "signed_at": s.signed_at.isoformat() if s.signed_at else "",
            }
            for s in sigs
        ],
        "required_signatures": 2,
        "timelock_status": meta_blob.get("timelock_status", "NOT_SCHEDULED"),
        "timelock_eta": meta_blob.get("timelock_eta"),
        "execution_tx_hash": meta_blob.get("execution_tx_hash"),
    }


@router.post("/verify-upgrade")
def verify_upgrade(req: VerifyUpgradeRequest):
    proposal_id = f"prop-{uuid.uuid4().hex[:8]}"

    # Module 2: Proxy Relationship Validation
    proxy_res = ProxyRelationshipValidator.validate(
        network=req.network,
        proxy_address=req.proxy_address,
        v1_address=req.v1_address,
        v2_address=req.v2_address,
        v1_code=req.v1_code,
        v2_code=req.v2_code,
        verify_onchain=req.verify_onchain,
    )

    should_parse_storage = (
        req.parse_from_source is True
        or req.v1_storage_layout is None
        or req.v2_storage_layout is None
    )
    should_parse_abi = (
        req.parse_from_source is True
        or req.v1_abi is None
        or req.v2_abi is None
    )

    if should_parse_storage:
        v1_slots = SoliditySourceParser.parse_storage_layout(req.v1_code)
        v2_slots = SoliditySourceParser.parse_storage_layout(req.v2_code)
    else:
        v1_slots = [s.model_dump() for s in req.v1_storage_layout]
        v2_slots = [s.model_dump() for s in req.v2_storage_layout]

    if should_parse_abi:
        v1_abi = SoliditySourceParser.parse_abi(req.v1_code)
        v2_abi = SoliditySourceParser.parse_abi(req.v2_code)
    else:
        v1_abi = req.v1_abi
        v2_abi = req.v2_abi

    # Module 3: Storage Layout & ABI Compatibility
    storage_res = UpgradeSafetyAnalyzer.compare_storage_layouts(v1_slots, v2_slots)
    abi_res = UpgradeSafetyAnalyzer.analyze_abi_compatibility(v1_abi, v2_abi)

    # Module 4: Initializer & Access-Control Validation
    init_res = UpgradeSafetyAnalyzer.verify_initializers(req.v1_code, req.v2_code)
    access_res = UpgradeSafetyAnalyzer.detect_access_control_changes(req.v1_code, req.v2_code)

    # Module 5: Vulnerability Detection (CTVD Graph + Slither) & Bytecode Hash
    ctvd_res = CTVDVulnerabilityEngine.analyze(req.v1_code, req.v2_code)
    bytecode_res = UpgradeSafetyAnalyzer.verify_bytecode_hash(req.v1_code, req.v2_code)

    partial_bundle = {
        "proxy_relationship": proxy_res,
        "storage_layout": storage_res,
        "abi_compatibility": abi_res,
        "initializers": init_res,
        "access_control": access_res,
        "ctvd": ctvd_res,
        "bytecode": bytecode_res,
    }

    # Module 6: Behavioural Testing
    foundry_res = FoundrySecurityRunner.run_security_tests(
        "./contracts", partial_bundle, v1_code=req.v1_code, v2_code=req.v2_code
    )

    verification_bundle = {
        **partial_bundle,
        "foundry_tests": foundry_res,
    }

    # Modules 7 & 8: Safety Evidence Manifest + PASS/WARNING/BLOCK Decision
    manifest_bundle = SafetyManifestGenerator.generate_manifest(
        proposal_id=proposal_id,
        proxy_address=req.proxy_address,
        v1_name=req.v1_contract_name,
        v2_name=req.v2_contract_name,
        verification_results=verification_bundle,
    )

    verification_data = {
        "is_safe": manifest_bundle["is_safe"],
        "decision": manifest_bundle["decision"],
        "risk_score": manifest_bundle["risk_score"],
        "verdict": manifest_bundle["verdict"],
        "warning_reasons": manifest_bundle["warning_reasons"],
        "proxy_relationship": proxy_res,
        "storage": storage_res,
        "abi": abi_res,
        "initializers": init_res,
        "access_control": access_res,
        "ctvd": ctvd_res,
        "bytecode": bytecode_res,
        "foundry": foundry_res,
        "manifest_hash": manifest_bundle["manifest_hash"],
        "ipfs_hash": manifest_bundle["ipfs_hash"],
        "timestamp": manifest_bundle["timestamp"],
    }

    db = SessionLocal()
    try:
        proposal = UpgradeProposal(
            id=proposal_id,
            title=req.title,
            description=req.description or "",
            proxy_address=req.proxy_address,
            v1_contract_name=req.v1_contract_name,
            v2_contract_name=req.v2_contract_name,
            v1_source=req.v1_code,
            v2_source=req.v2_code,
            status=manifest_bundle["verdict"],
            risk_score=manifest_bundle["risk_score"],
            created_at=datetime.datetime.now(datetime.timezone.utc),
        )
        vr_row = VerificationResult(
            id=f"vr-{uuid.uuid4().hex[:8]}",
            proposal_id=proposal_id,
            is_safe=manifest_bundle["is_safe"],
            storage_layout_diff=storage_res,
            abi_selector_diff=abi_res,
            initializer_check=init_res,
            access_control_diff=access_res,
            bytecode_hash_check=bytecode_res,
            foundry_test_result=foundry_res,
            overall_warnings={
                "decision": manifest_bundle["decision"],
                "warning_reasons": manifest_bundle["warning_reasons"],
                "proxy_relationship": proxy_res,
                "ctvd": ctvd_res,
            },
            overall_critical={
                "network": req.network,
                "v1_address": req.v1_address,
                "v2_address": req.v2_address,
                "timelock_status": "NOT_SCHEDULED",
                "timelock_eta": None,
                "execution_tx_hash": None,
            },
        )
        manifest_row = SafetyManifest(
            id=f"man-{uuid.uuid4().hex[:8]}",
            proposal_id=proposal_id,
            ipfs_hash=manifest_bundle["ipfs_hash"],
            manifest_hash=manifest_bundle["manifest_hash"],
            manifest_data=manifest_bundle,
            created_at=datetime.datetime.now(datetime.timezone.utc),
        )
        db.add(proposal)
        db.add(vr_row)
        db.add(manifest_row)
        db.commit()
    finally:
        db.close()

    return {
        "status": "SUCCESS",
        "proposal_id": proposal_id,
        "is_safe": manifest_bundle["is_safe"],
        "decision": manifest_bundle["decision"],
        "risk_score": manifest_bundle["risk_score"],
        "verification_data": verification_data,
        "parsed_v1_storage": v1_slots,
        "parsed_v2_storage": v2_slots,
        "parsed_v1_abi": v1_abi,
        "parsed_v2_abi": v2_abi,
        "manifest": manifest_bundle,
        "verification_results": verification_bundle,
    }


@router.get("/proposals")
def list_proposals():
    db = SessionLocal()
    try:
        rows = db.query(UpgradeProposal).order_by(UpgradeProposal.created_at.desc()).all()
        return [_serialize_proposal(p) for p in rows]
    finally:
        db.close()


@router.get("/stats")
def get_stats():
    db = SessionLocal()
    try:
        rows = db.query(UpgradeProposal).all()
        total = len(rows)
        executed = sum(1 for r in rows if r.status == "UPGRADE_EXECUTED")
        blocked = sum(1 for r in rows if r.status == "REJECTED_UNSAFE")
        pending = sum(
            1
            for r in rows
            if r.status in ("VERIFIED_SAFE", "WARNING_REVIEW_REQUIRED", "APPROVED_READY_FOR_TIMELOCK", "SCHEDULED_IN_TIMELOCK")
        )
        return {
            "total_upgrades": total,
            "executed": executed,
            "blocked": blocked,
            "pending": pending,
        }
    finally:
        db.close()


@router.get("/proposals/{proposal_id}")
def get_proposal(proposal_id: str):
    db = SessionLocal()
    try:
        prop = db.query(UpgradeProposal).filter(UpgradeProposal.id == proposal_id).first()
        if not prop:
            raise HTTPException(status_code=404, detail="Proposal not found")
        return _serialize_proposal(prop)
    finally:
        db.close()


@router.post("/governance/sign")
def sign_proposal(req: SignProposalRequest):
    db = SessionLocal()
    try:
        prop = db.query(UpgradeProposal).filter(UpgradeProposal.id == req.proposal_id).first()
        if not prop:
            raise HTTPException(status_code=404, detail="Proposal not found")

        decision = (prop.verification_result.overall_warnings or {}).get("decision", "BLOCK") if prop.verification_result else "BLOCK"
        if decision == "BLOCK" or prop.status == "REJECTED_UNSAFE":
            raise HTTPException(status_code=400, detail="Cannot sign a BLOCKED / UNSAFE upgrade proposal")

        for sig in prop.signatures:
            if sig.signer_address.lower() == req.signer_address.lower():
                return {"status": "ALREADY_SIGNED", "proposal": _serialize_proposal(prop)}

        sig_row = MultiSigSignature(
            id=f"sig-{uuid.uuid4().hex[:8]}",
            proposal_id=prop.id,
            signer_address=req.signer_address,
            signature=req.signature,
            signed_at=datetime.datetime.now(datetime.timezone.utc),
        )
        db.add(sig_row)
        db.flush()
        db.refresh(prop)

        if len(prop.signatures) >= 2 and decision in ("PASS", "WARNING"):
            prop.status = "APPROVED_READY_FOR_TIMELOCK"

        db.commit()
        db.refresh(prop)
        return {"status": "SUCCESS", "proposal": _serialize_proposal(prop)}
    finally:
        db.close()


@router.post("/fetch-source")
def fetch_contract_source(req: FetchSourceRequest):
    return ProxyRelationshipValidator.fetch_verified_source(req.network, req.address)


@router.post("/ipfs/pin")
def pin_manifest_to_ipfs(req: IpfsPinRequest):
    res = upload_to_ipfs(req.manifest)
    return {"status": "SUCCESS", **res}


@router.post("/governance/schedule")
def schedule_timelock(req: ScheduleProposalRequest):
    db = SessionLocal()
    try:
        prop = db.query(UpgradeProposal).filter(UpgradeProposal.id == req.proposal_id).first()
        if not prop:
            raise HTTPException(status_code=404, detail="Proposal not found")

        decision = (prop.verification_result.overall_warnings or {}).get("decision", "BLOCK") if prop.verification_result else "BLOCK"
        if decision == "BLOCK":
            raise HTTPException(status_code=400, detail="Upgrade blocked by safety gate")
        if len(prop.signatures) < 2:
            raise HTTPException(status_code=400, detail="Insufficient multi-sig approvals")

        eta = (
            datetime.datetime.now(datetime.timezone.utc)
            + datetime.timedelta(seconds=req.timelock_delay_seconds)
        ).isoformat()
        meta = dict(prop.verification_result.overall_critical or {})
        meta["timelock_status"] = "SCHEDULED"
        meta["timelock_eta"] = eta
        prop.verification_result.overall_critical = meta
        prop.status = "SCHEDULED_IN_TIMELOCK"
        db.commit()
        db.refresh(prop)
        return {"status": "SUCCESS", "proposal": _serialize_proposal(prop), "eta": eta}
    finally:
        db.close()


@router.post("/governance/execute")
def execute_proposal(req: ExecuteProposalRequest):
    db = SessionLocal()
    try:
        prop = db.query(UpgradeProposal).filter(UpgradeProposal.id == req.proposal_id).first()
        if not prop:
            raise HTTPException(status_code=404, detail="Proposal not found")

        meta = dict(prop.verification_result.overall_critical or {})
        if meta.get("timelock_status") != "SCHEDULED":
            raise HTTPException(status_code=400, detail="Proposal must be scheduled in timelock before execution")

        meta["timelock_status"] = "EXECUTED"
        meta["execution_tx_hash"] = req.tx_hash or f"0x{uuid.uuid4().hex}{uuid.uuid4().hex}"
        prop.verification_result.overall_critical = meta
        prop.status = "UPGRADE_EXECUTED"
        db.commit()
        db.refresh(prop)
        return {"status": "SUCCESS", "proposal": _serialize_proposal(prop)}
    finally:
        db.close()


@router.post("/fetch-source")
def fetch_contract_source(req: FetchSourceRequest):
    return ProxyRelationshipValidator.fetch_verified_source(req.network, req.address)


@router.post("/ipfs/pin")
def pin_manifest_to_ipfs(req: IpfsPinRequest):
    res = upload_to_ipfs(req.manifest)
    return {"status": "SUCCESS", **res}
