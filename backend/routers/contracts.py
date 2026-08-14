from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import uuid
import datetime

from services.analyzer import UpgradeSafetyAnalyzer
from services.foundry_runner import FoundrySecurityRunner
from services.manifest import SafetyManifestGenerator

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
    v1_storage_layout: List[StorageSlot]
    v2_storage_layout: List[StorageSlot]
    v1_abi: List[Dict[str, Any]]
    v2_abi: List[Dict[str, Any]]

class SignProposalRequest(BaseModel):
    proposal_id: str
    signer_address: str
    signature: str

class ScheduleProposalRequest(BaseModel):
    proposal_id: str
    timelock_delay_seconds: int = 172800  # Default 48 hours

@router.post("/verify-upgrade")
def verify_upgrade(req: VerifyUpgradeRequest):
    proposal_id = f"prop-{uuid.uuid4().hex[:8]}"

    # Step 1: Storage Layout Comparison
    v1_slots = [s.dict() for s in req.v1_storage_layout]
    v2_slots = [s.dict() for s in req.v2_storage_layout]
    storage_res = UpgradeSafetyAnalyzer.compare_storage_layouts(v1_slots, v2_slots)

    # Step 2: ABI & Selector Compatibility
    abi_res = UpgradeSafetyAnalyzer.analyze_abi_compatibility(req.v1_abi, req.v2_abi)

    # Step 3: Initializer Verification
    init_res = UpgradeSafetyAnalyzer.verify_initializers(req.v1_code, req.v2_code)

    # Step 4: Access Control Detection
    access_res = UpgradeSafetyAnalyzer.detect_access_control_changes(req.v1_code, req.v2_code)

    # Step 5: Bytecode Hash Verification
    bytecode_res = UpgradeSafetyAnalyzer.verify_bytecode_hash(req.v1_code, req.v2_code)

    # Step 6: Automated Foundry Testing
    foundry_res = FoundrySecurityRunner.run_security_tests("./contracts")

    verification_bundle = {
        "storage_layout": storage_res,
        "abi_compatibility": abi_res,
        "initializers": init_res,
        "access_control": access_res,
        "bytecode": bytecode_res,
        "foundry_tests": foundry_res
    }

    # Step 7: Generate Safety Manifest
    manifest_bundle = SafetyManifestGenerator.generate_manifest(
        proposal_id=proposal_id,
        proxy_address=req.proxy_address,
        v1_name=req.v1_contract_name,
        v2_name=req.v2_contract_name,
        verification_results=verification_bundle
    )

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
        "created_at": datetime.datetime.utcnow().isoformat(),
        "verification_results": verification_bundle,
        "manifest": manifest_bundle,
        "signatures": [],
        "required_signatures": 3,
        "timelock_status": "NOT_SCHEDULED",
        "timelock_eta": None
    }

    PROPOSALS_DB[proposal_id] = proposal_record

    return {
        "status": "SUCCESS",
        "proposal_id": proposal_id,
        "is_safe": manifest_bundle["is_safe"],
        "risk_score": manifest_bundle["risk_score"],
        "manifest": manifest_bundle,
        "verification_results": verification_bundle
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
    
    # Check duplicate
    for sig in prop["signatures"]:
        if sig["signer_address"].lower() == req.signer_address.lower():
            return {"status": "ALREADY_SIGNED", "proposal": prop}

    prop["signatures"].append({
        "signer_address": req.signer_address,
        "signature": req.signature,
        "signed_at": datetime.datetime.utcnow().isoformat()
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

    eta = (datetime.datetime.utcnow() + datetime.timedelta(seconds=req.timelock_delay_seconds)).isoformat()
    prop["timelock_status"] = "SCHEDULED"
    prop["timelock_eta"] = eta
    prop["status"] = "SCHEDULED_IN_TIMELOCK"

    return {"status": "SUCCESS", "proposal": prop, "eta": eta}
