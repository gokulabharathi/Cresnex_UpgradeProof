from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import uuid
import datetime

from services.analyzer import UpgradeSafetyAnalyzer
from services.foundry_runner import FoundrySecurityRunner
from services.manifest import SafetyManifestGenerator
from services.solidity_parser import SoliditySourceParser

router = APIRouter(prefix="/api/contracts", tags=["contracts"])

# In-memory storage for demonstration / fast execution
PROPOSALS_DB: Dict[str, Any] = {}


class StorageSlot(BaseModel):
    label: str
    slot: str
    offset: int = 0
    type: str


class VerifyUpgradeRequest(BaseModel):
    title: str
    description: Optional[str] = ""
    proxy_address: str
    v1_contract_name: str
    v2_contract_name: str
    v1_code: str
    v2_code: str
    v1_storage_layout: Optional[List[StorageSlot]] = None
    v2_storage_layout: Optional[List[StorageSlot]] = None
    v1_abi: Optional[List[Dict[str, Any]]] = None
    v2_abi: Optional[List[Dict[str, Any]]] = None
    parse_from_source: Optional[bool] = None


class SignProposalRequest(BaseModel):
    proposal_id: str
    signer_address: str
    signature: str


class ScheduleProposalRequest(BaseModel):
    proposal_id: str
    timelock_delay_seconds: int = 172800  # Default 48 hours


class ExecuteProposalRequest(BaseModel):
    proposal_id: str
    tx_hash: Optional[str] = None


@router.post("/verify-upgrade")
def verify_upgrade(req: VerifyUpgradeRequest):
    proposal_id = f"prop-{uuid.uuid4().hex[:8]}"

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

    # Step 1: Storage Layout Comparison
    storage_res = UpgradeSafetyAnalyzer.compare_storage_layouts(v1_slots, v2_slots)

    # Step 2: ABI & Selector Compatibility
    abi_res = UpgradeSafetyAnalyzer.analyze_abi_compatibility(v1_abi, v2_abi)

    # Step 3: Initializer Verification
    init_res = UpgradeSafetyAnalyzer.verify_initializers(req.v1_code, req.v2_code)

    # Step 4: Access Control Detection
    access_res = UpgradeSafetyAnalyzer.detect_access_control_changes(req.v1_code, req.v2_code)

    # Step 5: Bytecode / Source Hash Verification
    bytecode_res = UpgradeSafetyAnalyzer.verify_bytecode_hash(req.v1_code, req.v2_code)

    partial_bundle = {
        "storage_layout": storage_res,
        "abi_compatibility": abi_res,
        "initializers": init_res,
        "access_control": access_res,
        "bytecode": bytecode_res,
    }

    # Step 6: Automated Foundry / Differential Testing
    foundry_res = FoundrySecurityRunner.run_security_tests("./contracts", partial_bundle)

    verification_bundle = {
        **partial_bundle,
        "foundry_tests": foundry_res,
    }

    # Step 7: Generate Safety Manifest
    manifest_bundle = SafetyManifestGenerator.generate_manifest(
        proposal_id=proposal_id,
        proxy_address=req.proxy_address,
        v1_name=req.v1_contract_name,
        v2_name=req.v2_contract_name,
        verification_results=verification_bundle,
    )

    # Unified frontend VerificationData structure
    verification_data = {
        "is_safe": manifest_bundle["is_safe"],
        "risk_score": manifest_bundle["risk_score"],
        "verdict": manifest_bundle["verdict"],
        "storage": storage_res,
        "abi": abi_res,
        "initializers": init_res,
        "access_control": access_res,
        "bytecode": bytecode_res,
        "foundry": foundry_res,
        "manifest_hash": manifest_bundle["manifest_hash"],
        "ipfs_hash": manifest_bundle["ipfs_hash"],
        "timestamp": manifest_bundle["timestamp"],
    }

    proposal_record = {
        "id": proposal_id,
        "title": req.title,
        "description": req.description,
        "proxy_address": req.proxy_address,
        "v1_contract_name": req.v1_contract_name,
        "v2_contract_name": req.v2_contract_name,
        "v1_code": req.v1_code,
        "v2_code": req.v2_code,
        "status": "VERIFIED_SAFE" if manifest_bundle["is_safe"] else "REJECTED_UNSAFE",
        "risk_score": manifest_bundle["risk_score"],
        "created_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "verification_results": verification_bundle,
        "manifest": manifest_bundle,
        "signatures": [],
        "required_signatures": 2,
        "timelock_status": "NOT_SCHEDULED",
        "timelock_eta": None,
        "execution_tx_hash": None,
    }

    PROPOSALS_DB[proposal_id] = proposal_record

    return {
        "status": "SUCCESS",
        "proposal_id": proposal_id,
        "is_safe": manifest_bundle["is_safe"],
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
    return list(PROPOSALS_DB.values())


@router.get("/proposals/{proposal_id}")
def get_proposal(proposal_id: str):
    if proposal_id not in PROPOSALS_DB:
        raise HTTPException(status_code=404, detail="Proposal not found")
    return PROPOSALS_DB[proposal_id]


@router.post("/governance/sign")
def sign_proposal(req: SignProposalRequest):
    if req.proposal_id not in PROPOSALS_DB:
        raise HTTPException(status_code=404, detail="Proposal not found")

    prop = PROPOSALS_DB[req.proposal_id]
    if prop["status"] == "REJECTED_UNSAFE":
        raise HTTPException(status_code=400, detail="Cannot sign an UNSAFE upgrade proposal")

    for sig in prop["signatures"]:
        if sig["signer_address"].lower() == req.signer_address.lower():
            return {"status": "ALREADY_SIGNED", "proposal": prop}

    prop["signatures"].append({
        "signer_address": req.signer_address,
        "signature": req.signature,
        "signed_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    })

    if len(prop["signatures"]) >= prop["required_signatures"] and prop["status"] == "VERIFIED_SAFE":
        prop["status"] = "APPROVED_READY_FOR_TIMELOCK"

    return {"status": "SUCCESS", "proposal": prop}


@router.post("/governance/schedule")
def schedule_timelock(req: ScheduleProposalRequest):
    if req.proposal_id not in PROPOSALS_DB:
        raise HTTPException(status_code=404, detail="Proposal not found")

    prop = PROPOSALS_DB[req.proposal_id]
    if len(prop["signatures"]) < prop["required_signatures"]:
        raise HTTPException(status_code=400, detail="Insufficient multi-sig approvals")

    eta = (
        datetime.datetime.now(datetime.timezone.utc)
        + datetime.timedelta(seconds=req.timelock_delay_seconds)
    ).isoformat()
    prop["timelock_status"] = "SCHEDULED"
    prop["timelock_eta"] = eta
    prop["status"] = "SCHEDULED_IN_TIMELOCK"

    return {"status": "SUCCESS", "proposal": prop, "eta": eta}


@router.post("/governance/execute")
def execute_proposal(req: ExecuteProposalRequest):
    if req.proposal_id not in PROPOSALS_DB:
        raise HTTPException(status_code=404, detail="Proposal not found")

    prop = PROPOSALS_DB[req.proposal_id]
    if prop["timelock_status"] != "SCHEDULED":
        raise HTTPException(status_code=400, detail="Proposal must be scheduled in timelock before execution")

    prop["timelock_status"] = "EXECUTED"
    prop["status"] = "UPGRADE_EXECUTED"
    prop["execution_tx_hash"] = req.tx_hash or f"0x{uuid.uuid4().hex}{uuid.uuid4().hex}"

    return {"status": "SUCCESS", "proposal": prop}
