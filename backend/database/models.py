from sqlalchemy import Column, Integer, String, Boolean, DateTime, JSON, Text, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
import datetime

Base = declarative_base()

class UpgradeProposal(Base):
    __tablename__ = "upgrade_proposals"

    id = Column(String, primary_key=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    proxy_address = Column(String, nullable=False)
    v1_contract_name = Column(String, nullable=False)
    v2_contract_name = Column(String, nullable=False)
    v1_source = Column(Text, nullable=False)
    v2_source = Column(Text, nullable=False)
    status = Column(String, default="PENDING")  # PENDING, VERIFIED, REJECTED, SCHEDULED, EXECUTED
    risk_score = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    verification_result = relationship("VerificationResult", uselist=False, back_populates="proposal")
    manifest = relationship("SafetyManifest", uselist=False, back_populates="proposal")
    signatures = relationship("MultiSigSignature", back_populates="proposal")

class VerificationResult(Base):
    __tablename__ = "verification_results"

    id = Column(String, primary_key=True)
    proposal_id = Column(String, ForeignKey("upgrade_proposals.id"))
    is_safe = Column(Boolean, default=False)

    # 8 Verification Check Results (JSON)
    storage_layout_diff = Column(JSON, nullable=False)
    abi_selector_diff = Column(JSON, nullable=False)
    initializer_check = Column(JSON, nullable=False)
    access_control_diff = Column(JSON, nullable=False)
    bytecode_hash_check = Column(JSON, nullable=False)
    foundry_test_result = Column(JSON, nullable=False)
    
    overall_warnings = Column(JSON, nullable=False)
    overall_critical = Column(JSON, nullable=False)

    proposal = relationship("UpgradeProposal", back_populates="verification_result")

class SafetyManifest(Base):
    __tablename__ = "safety_manifests"

    id = Column(String, primary_key=True)
    proposal_id = Column(String, ForeignKey("upgrade_proposals.id"))
    ipfs_hash = Column(String, nullable=False)
    manifest_hash = Column(String, nullable=False)
    manifest_data = Column(JSON, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    proposal = relationship("UpgradeProposal", back_populates="manifest")

class MultiSigSignature(Base):
    __tablename__ = "multisig_signatures"

    id = Column(String, primary_key=True)
    proposal_id = Column(String, ForeignKey("upgrade_proposals.id"))
    signer_address = Column(String, nullable=False)
    signature = Column(String, nullable=False)
    signed_at = Column(DateTime, default=datetime.datetime.utcnow)

    proposal = relationship("UpgradeProposal", back_populates="signatures")
