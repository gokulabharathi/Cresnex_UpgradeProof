# Cresnex UpgradeProof: Database Schema Specification

## Schema Diagram

```
+------------------------+        1:1        +--------------------------+
|    UpgradeProposal     |-------------------|    VerificationResult    |
+------------------------+                   +--------------------------+
| id (PK)                |                   | id (PK)                  |
| title                  |                   | proposal_id (FK)         |
| proxy_address          |                   | is_safe                  |
| v1_contract_name       |                   | storage_layout_diff (JSON)|
| v2_contract_name       |                   | abi_selector_diff (JSON) |
| status                 |                   | initializer_check (JSON) |
| risk_score             |                   | access_control_diff(JSON)|
| created_at             |                   | bytecode_hash_check(JSON)|
+------------------------+                   | foundry_test_result(JSON)|
            | 1:1                            +--------------------------+
            |
            +--------------------------------+--------------------------+
            |                                |                          |
            v 1:1                            v 1:N                      |
+------------------------+        +--------------------------+          |
|     SafetyManifest     |        |    MultiSigSignature     |          |
+------------------------+        +--------------------------+          |
| id (PK)                |        | id (PK)                  |          |
| proposal_id (FK)       |        | proposal_id (FK)         |          |
| ipfs_hash              |        | signer_address           |          |
| manifest_hash          |        | signature                |          |
| manifest_data (JSON)   |        | signed_at                |          |
+------------------------+        +--------------------------+          |
```
