# Cresnex UpgradeProof: System Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Smart Contract Developer
    participant UI as Next.js Dashboard
    participant Engine as FastAPI Verification & CTVD Engine
    participant DB as SQLAlchemy Store & IPFS
    actor Signers as Multi-Sig Governance Board
    participant Gate as UpgradeGate Contract
    participant Timelock as TimelockManager Contract
    participant Proxy as CresnexProxy (ERC-1967)

    Dev->>UI: Input Network, Proxy, V1 & V2 Source (or Sourcify)
    UI->>Engine: POST /api/contracts/verify-upgrade
    Engine->>Engine: Module 2 - Proxy Relationship Validation
    Engine->>Engine: Module 3 & 4 - Storage, ABI, Init & Auth Checks
    Engine->>Engine: Module 5 & 6 - CTVD Graph + Slither & Behavioural Suite
    Engine->>DB: Persist Proposal, Manifest Hash & CIDv0 IPFS Record
    Engine-->>UI: Return Decision (PASS / WARNING / BLOCK) & Risk Score

    alt Decision == BLOCK
        UI-->>Dev: Governance Signing Disabled (Show Collisions / CTVD Findings)
    else Decision == PASS or WARNING
        UI-->>Dev: Display Safety Manifest & Unlock Governance Board
        Dev->>Gate: registerVerifiedManifest(proposalId, manifestHash, true)
        loop M-of-N Quorum Signatures
            Signers->>Gate: signUpgradeProposal(proposalId, manifestHash)
        end
        Dev->>Gate: scheduleUpgrade(proposalId, delay)
        Gate->>Timelock: schedule(proposalId, delay)
        Note over Timelock: Mandatory Timelock Cool-Off Window
        Dev->>Gate: executeUpgrade(proxy, v2Impl, proposalId, manifestHash, initData)
        Gate->>Timelock: execute(proposalId)
        Gate->>Proxy: upgradeToAndCall(v2Impl, initData)
        Proxy-->>Dev: Upgrade Executed On-Chain
    end
```
