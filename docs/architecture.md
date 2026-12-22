# Cresnex UpgradeProof: Architecture & System Overview

## System Overview
**Cresnex UpgradeProof** is an automated proxy upgrade security verification engine, graph-based vulnerability detector, and on-chain governance enforcement gate for EVM smart contract deployments (`ERC-1967`, `UUPS`, `Transparent`, and `Beacon` proxies).

```text
+-----------------------------------------------------------------------------------+
|                                CRESNEX UPGRADEPROOF                               |
+-----------------------------------------------------------------------------------+
|  1. Smart Contract Input Module (Network, Proxy, V1/V2 Source & Sourcify Loader)  |
|  2. Proxy Relationship Validation Module (ERC-1967 Slots & Pattern Identification)|
|  3. Storage Layout & ABI Compatibility Module (Slot/Offset Diff & Keccak-256 ABI) |
|  4. Initializer & Access-Control Validation Module (Locks & Modifier Preservation)|
|  5. Vulnerability Detection Module (CTVD Graph Engine + Slither Static Analysis)  |
|  6. Behavioural Testing Module (Foundry Forge Suite & Dynamic Function Checks)    |
|  7. Safety Evidence Manifest & Governance Module (Keccak-256 Hash, IPFS & DB)     |
|  8. Upgrade Decision & Execution Module (PASS / WARNING / BLOCK + UpgradeGate)    |
+-----------------------------------------------------------------------------------+
```

## Core Pipeline Workflow
1. **Contract Input & Source Parsing**: Accepts blockchain network, proxy address, V1/V2 implementation addresses, and Solidity source (pasted directly or fetched via Sourcify). `SoliditySourceParser` extracts EVM storage slot/byte-offset maps, normalized JSON ABIs, constructor locks, and function modifiers.
2. **Proxy Relationship Validation**: Identifies the proxy pattern (`ERC-1967 UUPS`, `Transparent`, `Beacon`) and validates address relationships, with optional live JSON-RPC inspection of `eip1967.proxy.implementation`, `admin`, and `beacon` slots.
3. **Storage & ABI Compatibility Inspection**: Detects slot collisions, removed variables, type changes, `__gap` misalignments, dropped Ethereum Keccak-256 4-byte selectors, and view/pure mutability escalations.
4. **Initializer & Access-Control Verification**: Enforces `_disableInitializers()` in concrete implementation constructors, `initializer` / `reinitializer(N)` guards, and preservation of `onlyOwner`/`onlyRole`/inline `msg.sender` checks.
5. **CTVD Graph + Slither Vulnerability Scan**: Builds a Control-Flow and Data-Flow Transition Graph (`CTVD`) across V1 and V2 to catch Checks-Effects-Interactions (CEI) reentrancy violations, `delegatecall`/`selfdestruct` sinks, `tx.origin` auth, unchecked `.call`/`.send` returns, SWC-124 array `.length` writes, and unprotected UUPS hooks, merged with Slither detectors when `slither` is available.
6. **Behavioural & Differential Testing**: Runs `forge test --json` when Foundry is installed, or dynamic per-function behavioural and invariant assertions derived from the verified V2 interface.
7. **Safety Evidence Manifest & Persistence**: Aggregates all module outputs into a canonicalized JSON manifest, computes its Keccak-256 digest and CIDv0 IPFS multihash (with Pinata / local IPFS node support), and persists proposals in SQLite/PostgreSQL.
8. **Decision Gate & On-Chain Governance**: Issues `PASS`, `WARNING`, or `BLOCK`. `BLOCK` disables signing; `PASS`/`WARNING` unlocks multi-party approval (`UpgradeGate.sol`) and mandatory cool-off delay (`TimelockManager.sol`) before `CresnexProxy.upgradeToAndCall()` execution.
