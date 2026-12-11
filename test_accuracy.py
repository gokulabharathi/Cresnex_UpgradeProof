import os
import sys
import json
from typing import List, Dict, Any

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "backend"))

from fastapi.testclient import TestClient
from main import app
from services.analyzer import UpgradeSafetyAnalyzer
from services.solidity_parser import SoliditySourceParser
from services.foundry_runner import FoundrySecurityRunner
from services.manifest import SafetyManifestGenerator


def test_keccak_selector_accuracy():
    print("\n=== 1. Keccak-256 4-Byte Selector Accuracy ===")
    vectors = {
        "transfer(address,uint256)": "0xa9059cbb",
        "approve(address,uint256)": "0x095ea7b3",
        "deposit()": "0xd0e30db0",
        "withdraw(uint256)": "0x2e1a7d4d",
        "owner()": "0x8da5cb5b",
        "initialize(address)": "0xc4d66de8",
        "upgradeToAndCall(address,bytes)": "0x4f1ef286",
        "balanceOf(address)": "0x70a08231",
    }
    passed = 0
    for sig, expected in vectors.items():
        actual = UpgradeSafetyAnalyzer.compute_selector(sig)
        ok = actual == expected
        passed += int(ok)
        print(f"  [{'PASS' if ok else 'FAIL'}] {sig:35s} -> {actual} (expected {expected})")
    acc = (passed / len(vectors)) * 100.0
    print(f"Selector Accuracy: {passed}/{len(vectors)} ({acc:.2f}%)")
    assert passed == len(vectors)
    return acc


def evaluate_pair(v1_code: str, v2_code: str) -> Dict[str, Any]:
    v1_slots = SoliditySourceParser.parse_storage_layout(v1_code)
    v2_slots = SoliditySourceParser.parse_storage_layout(v2_code)
    v1_abi = SoliditySourceParser.parse_abi(v1_code)
    v2_abi = SoliditySourceParser.parse_abi(v2_code)

    storage_res = UpgradeSafetyAnalyzer.compare_storage_layouts(v1_slots, v2_slots)
    abi_res = UpgradeSafetyAnalyzer.analyze_abi_compatibility(v1_abi, v2_abi)
    init_res = UpgradeSafetyAnalyzer.verify_initializers(v1_code, v2_code)
    access_res = UpgradeSafetyAnalyzer.detect_access_control_changes(v1_code, v2_code)
    bytecode_res = UpgradeSafetyAnalyzer.verify_bytecode_hash(v1_code, v2_code)

    bundle = {
        "storage_layout": storage_res,
        "abi_compatibility": abi_res,
        "initializers": init_res,
        "access_control": access_res,
        "bytecode": bytecode_res,
    }
    foundry_res = FoundrySecurityRunner.run_security_tests("./contracts", bundle)
    bundle["foundry_tests"] = foundry_res
    manifest = SafetyManifestGenerator.generate_manifest(
        "bench-prop", "0x0000000000000000000000000000000000000001", "V1", "V2", bundle
    )
    return {
        "is_safe": manifest["is_safe"],
        "risk_score": manifest["risk_score"],
        "storage_safe": storage_res["is_safe"],
        "abi_safe": abi_res["is_safe"],
        "init_safe": init_res["is_safe"],
        "access_safe": access_res["is_safe"],
    }


def test_classification_accuracy():
    print("\n=== 2. Upgrade Safety Classification Benchmark (14 Ground-Truth Cases) ===")

    oz_v1 = """// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract VaultV1 is Initializable, OwnableUpgradeable {
    uint256 public totalDeposits;
    mapping(address => uint256) public balances;
    bool public paused;
    uint256[47] private __gap;
    constructor() { _disableInitializers(); }
    function initialize(address _owner) external initializer { __Ownable_init(_owner); }
    function deposit() external payable { totalDeposits += msg.value; }
    function setPaused(bool _p) external onlyOwner { paused = _p; }
}"""

    cases: List[Dict[str, Any]] = [
        # --- SAFE CASES (expected_safe = True) ---
        {
            "name": "Safe 1: Appended vars + __gap shrink + reinitializer(2)",
            "expected_safe": True,
            "v1": oz_v1,
            "v2": """// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract VaultV2 is Initializable, OwnableUpgradeable {
    uint256 public totalDeposits;
    mapping(address => uint256) public balances;
    bool public paused;
    uint256 public yieldRate;
    address public treasury;
    uint256[45] private __gap;
    constructor() { _disableInitializers(); }
    function initialize(address _owner) external initializer { __Ownable_init(_owner); }
    function reinitializeV2(uint256 _rate) external reinitializer(2) onlyOwner { yieldRate = _rate; }
    function deposit() external payable { totalDeposits += msg.value; }
    function setPaused(bool _p) external onlyOwner { paused = _p; }
    function setYieldRate(uint256 _r) external onlyOwner { yieldRate = _r; }
}""",
        },
        {
            "name": "Safe 2: Constants & immutables added (0 storage slots used)",
            "expected_safe": True,
            "v1": oz_v1,
            "v2": """// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract VaultV2 is Initializable, OwnableUpgradeable {
    uint256 public constant MAX_CAP = 1000 ether;
    address public immutable ROUTER = address(0x1);
    uint256 public totalDeposits;
    mapping(address => uint256) public balances;
    bool public paused;
    uint256[47] private __gap;
    constructor() { _disableInitializers(); }
    function initialize(address _owner) external initializer { __Ownable_init(_owner); }
    function deposit() external payable { totalDeposits += msg.value; }
    function setPaused(bool _p) external onlyOwner { paused = _p; }
    function getCap() external pure returns (uint256) { return MAX_CAP; }
}""",
        },
        {
            "name": "Safe 3: Tight storage packing preserved + new packed var appended",
            "expected_safe": True,
            "v1": """pragma solidity ^0.8.20;
contract PackV1 is Initializable {
    uint128 public cap;
    address public admin;
    constructor() { _disableInitializers(); }
    function initialize(address _a) external initializer { admin = _a; }
}""",
            "v2": """pragma solidity ^0.8.20;
contract PackV2 is Initializable {
    uint128 public cap;
    address public admin;
    uint128 public feeBps;
    bool public active;
    constructor() { _disableInitializers(); }
    function initialize(address _a) external initializer { admin = _a; }
    function setFee(uint128 _f) external { require(msg.sender == admin, "auth"); feeBps = _f; }
}""",
        },
        {
            "name": "Safe 4: Inline msg.sender auth + inline initialize guard",
            "expected_safe": True,
            "v1": """pragma solidity ^0.8.20;
contract SimpleV1 {
    address public owner;
    uint256 public value;
    function initialize(address _o) external { require(owner == address(0), "init"); owner = _o; }
    function setValue(uint256 _v) external { require(msg.sender == owner, "auth"); value = _v; }
}""",
            "v2": """pragma solidity ^0.8.20;
contract SimpleV2 {
    address public owner;
    uint256 public value;
    uint256 public bonus;
    function initialize(address _o) external { require(owner == address(0), "init"); owner = _o; }
    function setValue(uint256 _v) external { require(msg.sender == owner, "auth"); value = _v; }
    function setBonus(uint256 _b) external { require(msg.sender == owner, "auth"); bonus = _b; }
}""",
        },
        {
            "name": "Safe 5: Added read-only view function without modifier",
            "expected_safe": True,
            "v1": oz_v1,
            "v2": """pragma solidity ^0.8.20;
contract VaultV2 is Initializable, OwnableUpgradeable {
    uint256 public totalDeposits;
    mapping(address => uint256) public balances;
    bool public paused;
    uint256[47] private __gap;
    constructor() { _disableInitializers(); }
    function initialize(address _owner) external initializer { __Ownable_init(_owner); }
    function deposit() external payable { totalDeposits += msg.value; }
    function setPaused(bool _p) external onlyOwner { paused = _p; }
    function getBalance(address u) external view returns (uint256) { return balances[u]; }
}""",
        },

        # --- VULNERABLE CASES (expected_safe = False) ---
        {
            "name": "Unsafe 1: Storage slot collision (variable inserted at Slot 0)",
            "expected_safe": False,
            "v1": oz_v1,
            "v2": """pragma solidity ^0.8.20;
contract VaultV2_Collision is Initializable, OwnableUpgradeable {
    uint256 public yieldRate;
    uint256 public totalDeposits;
    mapping(address => uint256) public balances;
    bool public paused;
    uint256[47] private __gap;
    constructor() { _disableInitializers(); }
    function initialize(address _owner) external initializer { __Ownable_init(_owner); }
    function deposit() external payable { totalDeposits += msg.value; }
    function setPaused(bool _p) external onlyOwner { paused = _p; }
}""",
        },
        {
            "name": "Unsafe 2: Storage variable removed in V2",
            "expected_safe": False,
            "v1": oz_v1,
            "v2": """pragma solidity ^0.8.20;
contract VaultV2_Removed is Initializable, OwnableUpgradeable {
    uint256 public totalDeposits;
    mapping(address => uint256) public balances;
    uint256[47] private __gap;
    constructor() { _disableInitializers(); }
    function initialize(address _owner) external initializer { __Ownable_init(_owner); }
    function deposit() external payable { totalDeposits += msg.value; }
    function setPaused(bool _p) external onlyOwner { }
}""",
        },
        {
            "name": "Unsafe 3: Storage variable type widened (uint128 -> uint256)",
            "expected_safe": False,
            "v1": """pragma solidity ^0.8.20;
contract TypeV1 is Initializable {
    uint128 public rate;
    uint128 public cap;
    constructor() { _disableInitializers(); }
    function initialize() external initializer {}
}""",
            "v2": """pragma solidity ^0.8.20;
contract TypeV2 is Initializable {
    uint256 public rate;
    uint128 public cap;
    constructor() { _disableInitializers(); }
    function initialize() external initializer {}
}""",
        },
        {
            "name": "Unsafe 4: Storage packing overflow shifts existing variable",
            "expected_safe": False,
            "v1": """pragma solidity ^0.8.20;
contract PackBadV1 is Initializable {
    uint128 public a;
    address public owner;
    constructor() { _disableInitializers(); }
    function initialize() external initializer {}
}""",
            "v2": """pragma solidity ^0.8.20;
contract PackBadV2 is Initializable {
    uint128 public a;
    uint128 public b;
    address public owner;
    constructor() { _disableInitializers(); }
    function initialize() external initializer {}
}""",
        },
        {
            "name": "Unsafe 5: Breaking ABI function removed (deposit())",
            "expected_safe": False,
            "v1": oz_v1,
            "v2": """pragma solidity ^0.8.20;
contract VaultV2_AbiDrop is Initializable, OwnableUpgradeable {
    uint256 public totalDeposits;
    mapping(address => uint256) public balances;
    bool public paused;
    uint256[47] private __gap;
    constructor() { _disableInitializers(); }
    function initialize(address _owner) external initializer { __Ownable_init(_owner); }
    function setPaused(bool _p) external onlyOwner { paused = _p; }
}""",
        },
        {
            "name": "Unsafe 6: ABI parameter signature changed (deposit -> uint256)",
            "expected_safe": False,
            "v1": oz_v1,
            "v2": """pragma solidity ^0.8.20;
contract VaultV2_SigMut is Initializable, OwnableUpgradeable {
    uint256 public totalDeposits;
    mapping(address => uint256) public balances;
    bool public paused;
    uint256[47] private __gap;
    constructor() { _disableInitializers(); }
    function initialize(address _owner) external initializer { __Ownable_init(_owner); }
    function deposit(uint256 amount) external payable { totalDeposits += amount; }
    function setPaused(bool _p) external onlyOwner { paused = _p; }
}""",
        },
        {
            "name": "Unsafe 7: Constructor missing _disableInitializers() & mutates state",
            "expected_safe": False,
            "v1": oz_v1,
            "v2": """pragma solidity ^0.8.20;
contract VaultV2_BadCtor is Initializable, OwnableUpgradeable {
    uint256 public totalDeposits;
    mapping(address => uint256) public balances;
    bool public paused;
    uint256[47] private __gap;
    constructor() { paused = false; }
    function initialize(address _owner) external initializer { __Ownable_init(_owner); }
    function deposit() external payable { totalDeposits += msg.value; }
    function setPaused(bool _p) external onlyOwner { paused = _p; }
}""",
        },
        {
            "name": "Unsafe 8: Unprotected initialize() allows takeover",
            "expected_safe": False,
            "v1": """pragma solidity ^0.8.20;
contract InitV1 {
    address public owner;
    function initialize(address _o) external { require(owner == address(0)); owner = _o; }
}""",
            "v2": """pragma solidity ^0.8.20;
contract InitV2 {
    address public owner;
    function initialize(address _o) external { owner = _o; }
}""",
        },
        {
            "name": "Unsafe 9: Access control modifier onlyOwner dropped + unprotected admin setter",
            "expected_safe": False,
            "v1": oz_v1,
            "v2": """pragma solidity ^0.8.20;
contract VaultV2_NoAuth is Initializable, OwnableUpgradeable {
    uint256 public totalDeposits;
    mapping(address => uint256) public balances;
    bool public paused;
    uint256 public yieldRate;
    uint256[46] private __gap;
    constructor() { _disableInitializers(); }
    function initialize(address _owner) external initializer { __Ownable_init(_owner); }
    function deposit() external payable { totalDeposits += msg.value; }
    function setPaused(bool _p) external { paused = _p; }
    function setYieldRate(uint256 _r) external { yieldRate = _r; }
}""",
        },
    ]

    # Note: In Safe 3, uint128 (16B) + address (20B) = 36B > 32B, so admin is Slot 1!
    # In Safe 3 V2, uint128 cap (Slot 0, off 0), address admin (Slot 1, off 0), uint128 feeBps (Slot 2, off 0), bool active (Slot 2, off 16) -> all preserved!
    # In Unsafe 4, uint128 a (Slot 0, off 0) + uint128 b (Slot 0, off 16) + address owner (Slot 1) -> wait: in PackBadV1, owner is ALREADY Slot 1 because 16+20 > 32!
    # Let's make Unsafe 4 pack `bool flag` (1B) + `address owner` (20B) in Slot 0, then insert `uint128 b` (16B) -> 1+16+20 > 32 so `owner` shifts from Slot 0 to Slot 1!
    cases[8]["v1"] = """pragma solidity ^0.8.20;
contract PackBadV1 is Initializable {
    bool public flag;
    address public owner;
    constructor() { _disableInitializers(); }
    function initialize() external initializer {}
}"""
    cases[8]["v2"] = """pragma solidity ^0.8.20;
contract PackBadV2 is Initializable {
    bool public flag;
    uint128 public extra;
    address public owner;
    constructor() { _disableInitializers(); }
    function initialize() external initializer {}
}"""

    tp = fp = tn = fn = 0
    for c in cases:
        res = evaluate_pair(c["v1"], c["v2"])
        predicted_vulnerable = not res["is_safe"]
        actual_vulnerable = not c["expected_safe"]

        if predicted_vulnerable and actual_vulnerable:
            tp += 1
            verdict = "TP (Correctly Flagged)"
        elif not predicted_vulnerable and not actual_vulnerable:
            tn += 1
            verdict = "TN (Correctly Approved)"
        elif predicted_vulnerable and not actual_vulnerable:
            fp += 1
            verdict = "FP (False Alarm)"
        else:
            fn += 1
            verdict = "FN (Missed Bug!)"

        print(
            f"  [{verdict:22s}] {c['name']} | "
            f"safe={res['is_safe']} score={res['risk_score']} "
            f"(S:{res['storage_safe']} A:{res['abi_safe']} I:{res['init_safe']} AC:{res['access_safe']})"
        )

    total = len(cases)
    accuracy = ((tp + tn) / total) * 100.0
    precision = (tp / (tp + fp)) * 100.0 if (tp + fp) else 0.0
    recall = (tp / (tp + fn)) * 100.0 if (tp + fn) else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) else 0.0

    print("\n--- Classification Metrics ---")
    print(f"  Total Cases : {total}")
    print(f"  TP: {tp} | TN: {tn} | FP: {fp} | FN: {fn}")
    print(f"  Accuracy    : {accuracy:.2f}%")
    print(f"  Precision   : {precision:.2f}%")
    print(f"  Recall      : {recall:.2f}%")
    print(f"  F1-Score    : {f1:.2f}%")
    assert fp == 0 and fn == 0, f"Accuracy check failed: FP={fp}, FN={fn}"
    return accuracy


def test_api_integration():
    print("\n=== 3. FastAPI End-to-End Integration & Governance Flow ===")
    client = TestClient(app)

    r_root = client.get("/")
    assert r_root.status_code == 200
    assert r_root.json()["status"] == "ONLINE"

    safe_v1 = """pragma solidity ^0.8.20;
contract DemoV1 is Initializable, OwnableUpgradeable {
    uint256 public deposits;
    uint256[49] private __gap;
    constructor() { _disableInitializers(); }
    function initialize(address _o) external initializer { __Ownable_init(_o); }
    function deposit() external payable { deposits += msg.value; }
}"""
    safe_v2 = """pragma solidity ^0.8.20;
contract DemoV2 is Initializable, OwnableUpgradeable {
    uint256 public deposits;
    uint256 public yieldRate;
    uint256[48] private __gap;
    constructor() { _disableInitializers(); }
    function initialize(address _o) external initializer { __Ownable_init(_o); }
    function reinitializeV2(uint256 _r) external reinitializer(2) onlyOwner { yieldRate = _r; }
    function deposit() external payable { deposits += msg.value; }
}"""

    r_verify = client.post("/api/contracts/verify-upgrade", json={
        "title": "Integration Safe Upgrade",
        "proxy_address": "0x71C7656A2ab8912eF01231a4091A8095C233410",
        "v1_contract_name": "DemoV1.sol",
        "v2_contract_name": "DemoV2.sol",
        "v1_code": safe_v1,
        "v2_code": safe_v2,
        "parse_from_source": True,
    })
    assert r_verify.status_code == 200
    body = r_verify.json()
    assert body["is_safe"] is True
    assert body["risk_score"] == 0
    assert body["verification_data"]["storage"]["is_safe"] is True
    assert body["verification_data"]["abi"]["is_safe"] is True
    assert body["verification_data"]["initializers"]["reinitializer_version"] == 2
    pid = body["proposal_id"]

    # Sign 1 & Sign 2
    r_s1 = client.post("/api/contracts/governance/sign", json={
        "proposal_id": pid,
        "signer_address": "0x8b32A2981329C1E19d7d4F0c13f640e340F5E890",
        "signature": "0xsig1",
    })
    assert r_s1.status_code == 200
    r_s2 = client.post("/api/contracts/governance/sign", json={
        "proposal_id": pid,
        "signer_address": "0x3F17b3C5e378A6d2460621A5cE4122d640f098F2",
        "signature": "0xsig2",
    })
    assert r_s2.status_code == 200
    assert r_s2.json()["proposal"]["status"] == "APPROVED_READY_FOR_TIMELOCK"

    r_sched = client.post("/api/contracts/governance/schedule", json={
        "proposal_id": pid,
        "timelock_delay_seconds": 10,
    })
    assert r_sched.status_code == 200
    assert r_sched.json()["proposal"]["status"] == "SCHEDULED_IN_TIMELOCK"

    r_exec = client.post("/api/contracts/governance/execute", json={"proposal_id": pid})
    assert r_exec.status_code == 200
    assert r_exec.json()["proposal"]["status"] == "UPGRADE_EXECUTED"

    # Verify Unsafe upgrade blocks governance signing
    bad_v2 = """pragma solidity ^0.8.20;
contract DemoBadV2 {
    uint256 public yieldRate;
    uint256 public deposits;
    function setYieldRate(uint256 _r) external { yieldRate = _r; }
}"""
    r_bad = client.post("/api/contracts/verify-upgrade", json={
        "title": "Integration Unsafe Upgrade",
        "proxy_address": "0x71C7656A2ab8912eF01231a4091A8095C233410",
        "v1_contract_name": "DemoV1.sol",
        "v2_contract_name": "DemoBadV2.sol",
        "v1_code": safe_v1,
        "v2_code": bad_v2,
        "parse_from_source": True,
    })
    assert r_bad.status_code == 200
    bad_body = r_bad.json()
    assert bad_body["is_safe"] is False
    assert bad_body["risk_score"] > 0

    r_bad_sign = client.post("/api/contracts/governance/sign", json={
        "proposal_id": bad_body["proposal_id"],
        "signer_address": "0x8b32A2981329C1E19d7d4F0c13f640e340F5E890",
        "signature": "0xsig1",
    })
    assert r_bad_sign.status_code == 400
    print("  [PASS] All FastAPI verification + governance endpoints validated.")


if __name__ == "__main__":
    test_keccak_selector_accuracy()
    test_classification_accuracy()
    test_api_integration()
    print("\nALL BENCHMARKS & INTEGRATION TESTS PASSED!")
