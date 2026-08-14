# Cresnex UpgradeProof: System Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Smart Contract Developer
    participant Engine as Cresnex Analyzer Engine
    participant IPFS as IPFS / Manifest Store
    actor Signers as Multi-Sig Governance Board
    participant Timelock as TimelockManager Contract
    participant Gate as UpgradeGate Contract
    participant Proxy as ERC-1967 Proxy Contract

    Dev->>Engine: Submit V1 & V2 Code + Layouts
    Engine->>Engine: Run 8-Step Safety Verification Engine
    alt Safety Violations Detected
        Engine-->>Dev: REJECTED: Return Storage Collisions & Selector Diffs
    else All Checks Passed
        Engine->>IPFS: Store Upgrade Safety Manifest (IPFS Hash + Manifest Hash)
        Engine-->>Dev: Return Manifest Hash & Verification Certificate
        
        loop Threshold Signatures
            Signers->>Gate: signUpgradeProposal(proposalId, manifestHash)
        end
        
        Dev->>Timelock: schedule(proposalHash, 48h Delay)
        Note over Timelock: Mandatory 48-Hour Delay Window Pass
        
        Dev->>Gate: executeUpgrade(proxy, newImpl, proposalId, manifestHash)
        Gate->>Timelock: execute(proposalHash)
        Gate->>Proxy: upgradeToAndCall(newImplementation, initBytes)
        Proxy-->>Dev: Upgrade Completed Successfully!
    end
```
