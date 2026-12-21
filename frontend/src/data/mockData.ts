import { StorageItem, ABIItem, VerificationData } from "../types";

export const SAMPLE_PROPOSALS = [
  {
    id: "prop-0x89a1f2",
    title: "Cresnex Vault V1 -> V2 Yield Optimizations",
    proxyAddress: "0x71C7656A2ab8912eF01231a4091A8095C233410",
    v1ContractName: "CresnexVaultV1.sol",
    v2ContractName: "CresnexVaultV2.sol",
    network: "Ethereum Mainnet",
    riskScore: 0,
    status: "VERIFIED_SAFE",
    manifestHash: "0x7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069",
    ipfsHash: "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
    requiredSignatures: 2,
    timelockDelaySeconds: 172800,
    createdAt: new Date().toISOString()
  }
];

export const V1_STORAGE_PRESET: StorageItem[] = [
  { label: "owner", slot: "0", offset: 0, type: "address" },
  { label: "totalVaultDeposits", slot: "1", offset: 0, type: "uint256" },
  { label: "userBalances", slot: "2", offset: 0, type: "mapping(address => uint256)" },
  { label: "isPaused", slot: "3", offset: 0, type: "bool" },
  { label: "__gap", slot: "4..49", offset: 0, type: "uint256[46]" }
];

export const V2_SAFE_STORAGE_PRESET: StorageItem[] = [
  { label: "owner", slot: "0", offset: 0, type: "address" },
  { label: "totalVaultDeposits", slot: "1", offset: 0, type: "uint256" },
  { label: "userBalances", slot: "2", offset: 0, type: "mapping(address => uint256)" },
  { label: "isPaused", slot: "3", offset: 0, type: "bool" },
  { label: "yieldRate", slot: "4", offset: 0, type: "uint256" },
  { label: "treasury", slot: "5", offset: 0, type: "address" },
  { label: "__gap", slot: "6..49", offset: 0, type: "uint256[44]" }
];

export const V2_UNSAFE_STORAGE_PRESET: StorageItem[] = [
  { label: "yieldRate", slot: "0", offset: 0, type: "uint256" }, // SLOT COLLISION at Slot 0!
  { label: "owner", slot: "1", offset: 0, type: "address" }, // Shifted from 0 -> 1
  { label: "totalVaultDeposits", slot: "2", offset: 0, type: "uint256" }, // Shifted from 1 -> 2
  { label: "userBalances", slot: "3", offset: 0, type: "mapping(address => uint256)" }, // Shifted from 2 -> 3
  { label: "isPaused", slot: "4", offset: 0, type: "bool" } // Shifted from 3 -> 4
];

export const V1_ABI_PRESET: ABIItem[] = [
  { name: "initialize", type: "function", inputs: [{ name: "_owner", type: "address" }], stateMutability: "nonpayable", selector: "0xc4d66de8" },
  { name: "deposit", type: "function", inputs: [], stateMutability: "payable", selector: "0xd0e30db0" },
  { name: "withdraw", type: "function", inputs: [{ name: "amount", type: "uint256" }], stateMutability: "nonpayable", selector: "0x2e1a7d4d" },
  { name: "owner", type: "function", inputs: [], stateMutability: "view", selector: "0x8da5cb5b" },
  { name: "totalVaultDeposits", type: "function", inputs: [], stateMutability: "view", selector: "0x6f91ac86" }
];

export const V2_SAFE_ABI_PRESET: ABIItem[] = [
  { name: "initialize", type: "function", inputs: [{ name: "_owner", type: "address" }], stateMutability: "nonpayable", selector: "0xc4d66de8" },
  { name: "deposit", type: "function", inputs: [], stateMutability: "payable", selector: "0xd0e30db0" },
  { name: "withdraw", type: "function", inputs: [{ name: "amount", type: "uint256" }], stateMutability: "nonpayable", selector: "0x2e1a7d4d" },
  { name: "owner", type: "function", inputs: [], stateMutability: "view", selector: "0x8da5cb5b" },
  { name: "totalVaultDeposits", type: "function", inputs: [], stateMutability: "view", selector: "0x6f91ac86" },
  { name: "reinitializeV2", type: "function", inputs: [{ name: "_yieldRate", type: "uint256" }, { name: "_treasury", type: "address" }], stateMutability: "nonpayable", selector: "0x89ab12cd" },
  { name: "setYieldRate", type: "function", inputs: [{ name: "_rate", type: "uint256" }], stateMutability: "nonpayable", selector: "0x34ef91ab" }
];

export const V2_UNSAFE_ABI_PRESET: ABIItem[] = [
  { name: "initialize", type: "function", inputs: [{ name: "_owner", type: "address" }], stateMutability: "nonpayable", selector: "0xc4d66de8" },
  { name: "reinitializeV2", type: "function", inputs: [{ name: "_yieldRate", type: "uint256" }, { name: "_treasury", type: "address" }], stateMutability: "nonpayable", selector: "0x89ab12cd" },
  { name: "setYieldRate", type: "function", inputs: [{ name: "_rate", type: "uint256" }], stateMutability: "nonpayable", selector: "0x34ef91ab" }
  // Notice: deposit(), withdraw(), totalVaultDeposits() are DROPPED!
];

export const SAFE_VERIFICATION_RESULT: VerificationData = {
  is_safe: true,
  risk_score: 0,
  verdict: "VERIFIED_SAFE",
  timestamp: new Date().toISOString(),
  storage: {
    is_safe: true,
    collisions: [],
    removed: [],
    appended: [
      { label: "yieldRate", slot: "4", type: "uint256" },
      { label: "treasury", slot: "5", type: "address" }
    ],
    gap_reduced: true,
    gap_details: { v1_gap_size: 46, v2_gap_size: 44 }
  },
  abi: {
    is_safe: true,
    removed_functions: [],
    added_functions: [
      { signature: "reinitializeV2(uint256,address)", selector: "0x89ab12cd" },
      { signature: "setYieldRate(uint256)", selector: "0x34ef91ab" }
    ]
  },
  initializers: {
    is_safe: true,
    has_initializer: true,
    constructor_guarded: true,
    reinitializer_version: 2,
    issues: []
  },
  access_control: {
    is_safe: true,
    dropped_protection: []
  },
  bytecode: {
    is_safe: true,
    v1_hash: "0x1a8f902b...e4f1",
    v2_hash: "0x9b3c417d...c802",
    solc_version_v1: "v0.8.20+commit.a1b79de6",
    solc_version_v2: "v0.8.20+commit.a1b79de6",
    metadata_differs: true
  },
  foundry: {
    passed: true,
    tests_run: 5,
    tests_passed: 5,
    tests_failed: 0,
    gas_used_total: 148600,
    summary: "Automated Foundry differential fuzzing and invariant storage suite PASSED clean.",
    logs: [
      { name: "test_StorageLayoutEquivalence()", passed: true, gas: 14200 },
      { name: "test_InitializerCannotBeReexecuted()", passed: true, gas: 8900 },
      { name: "test_AccessControlAdminPersistence()", passed: true, gas: 12500 },
      { name: "test_FuzzStateVariablePreservation(uint256)", passed: true, gas: 45000, details: "256 fuzz runs succeeded" },
      { name: "test_InvariantNoStorageSlotCollision()", passed: true, gas: 68000, details: "1000 invariant checks passed" }
    ]
  },
  manifest_hash: "0x7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069",
  ipfs_hash: "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco"
};

export const UNSAFE_VERIFICATION_RESULT: VerificationData = {
  is_safe: false,
  risk_score: 95,
  verdict: "REJECTED_UNSAFE",
  timestamp: new Date().toISOString(),
  storage: {
    is_safe: false,
    collisions: [
      { label: "owner", v1_slot: "0", v2_slot: "1", issue: "Slot collision! Variable 'owner' shifted from slot 0 to slot 1, corrupting totalVaultDeposits memory." },
      { label: "totalVaultDeposits", v1_slot: "1", v2_slot: "2", issue: "Slot collision! Variable shifted down by 1 slot." },
      { label: "userBalances", v1_slot: "2", v2_slot: "3", issue: "Slot collision! Mapping pointer location altered." }
    ],
    removed: [
      { label: "__gap", slot: "4..49", issue: "Storage gap removed completely without slot allocation tracking!" }
    ],
    appended: [],
    gap_reduced: false
  },
  abi: {
    is_safe: false,
    removed_functions: [
      { signature: "deposit()", selector: "0xd0e30db0", issue: "Function 'deposit()' removed! External dApps calling this selector will revert." },
      { signature: "withdraw(uint256)", selector: "0x2e1a7d4d", issue: "Function 'withdraw(uint256)' removed! User funds frozen." },
      { signature: "totalVaultDeposits()", selector: "0x6f91ac86", issue: "View function removed! Breaks web3 telemetry frontend." }
    ],
    added_functions: [
      { signature: "setYieldRate(uint256)", selector: "0x34ef91ab" }
    ]
  },
  initializers: {
    is_safe: false,
    has_initializer: false,
    constructor_guarded: false,
    issues: [
      "Missing 'initializer' or 'reinitializer' modifier! Implementation contract constructor is un-guarded, allowing attacker hijack via selfdestruct or delegatecall takeover."
    ]
  },
  access_control: {
    is_safe: false,
    dropped_protection: [
      { function: "setYieldRate", previous_modifier: "onlyOwner", issue: "Modifier 'onlyOwner' dropped! Unprotected public state modification vulnerability." }
    ]
  },
  bytecode: {
    is_safe: false,
    v1_hash: "0x1a8f902b...e4f1",
    v2_hash: "0xff9901aa...d912",
    solc_version_v1: "v0.8.20+commit.a1b79de6",
    solc_version_v2: "v0.8.24+commit.e11b9de6",
    metadata_differs: true
  },
  foundry: {
    passed: false,
    tests_run: 5,
    tests_passed: 1,
    tests_failed: 4,
    gas_used_total: 62000,
    summary: "Automated Foundry test suite FAILED: 4 invariant assertions violated due to storage slot shift and missing access control.",
    logs: [
      { name: "test_StorageLayoutEquivalence()", passed: false, gas: 14200, details: "FAIL: Storage slot 0 mismatch. Expected owner address, found yieldRate uint256" },
      { name: "test_InitializerCannotBeReexecuted()", passed: false, gas: 8900, details: "FAIL: Implementation contract can be initialized by arbitrary address" },
      { name: "test_AccessControlAdminPersistence()", passed: false, gas: 12500, details: "FAIL: Non-owner address setYieldRate(99999) succeeded" },
      { name: "test_FuzzStateVariablePreservation(uint256)", passed: false, gas: 22000, details: "FAIL: Fuzzing detected balance overwrite on slot 3" },
      { name: "test_InvariantNoStorageSlotCollision()", passed: true, gas: 4400, details: "Static check complete" }
    ]
  },
  manifest_hash: "0x0000000000000000000000000000000000000000000000000000000000000000",
  ipfs_hash: "UNAVAILABLE_SAFETY_VIOLATION"
};

export const CODE_SNIPPET_V1 = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract CresnexVaultV1 is Initializable, OwnableUpgradeable {
    uint256 public totalVaultDeposits;
    mapping(address => uint256) public userBalances;
    bool public isPaused;

    uint256[46] private __gap;

    event Deposited(address indexed user, uint256 amount);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(address _owner) external initializer {
        __Ownable_init(_owner);
    }

    function deposit() external payable {
        require(!isPaused, "Vault paused");
        userBalances[msg.sender] += msg.value;
        totalVaultDeposits += msg.value;
        emit Deposited(msg.sender, msg.value);
    }
}`;

export const CODE_SNIPPET_V2_SAFE = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract CresnexVaultV2 is Initializable, OwnableUpgradeable {
    uint256 public totalVaultDeposits;
    mapping(address => uint256) public userBalances;
    bool public isPaused;

    // Safely appended variables from __gap reservation
    uint256 public yieldRate;
    address public treasury;

    uint256[44] private __gap;

    event Deposited(address indexed user, uint256 amount);
    event YieldRateUpdated(uint256 newRate);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(address _owner) external initializer {
        __Ownable_init(_owner);
    }

    function deposit() external payable {
        require(!isPaused, "Vault paused");
        userBalances[msg.sender] += msg.value;
        totalVaultDeposits += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    function reinitializeV2(uint256 _yieldRate, address _treasury) external reinitializer(2) onlyOwner {
        yieldRate = _yieldRate;
        treasury = _treasury;
    }

    function setYieldRate(uint256 _rate) external onlyOwner {
        yieldRate = _rate;
        emit YieldRateUpdated(_rate);
    }
}`;

export const CODE_SNIPPET_V2_UNSAFE = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// VULNERABLE CONTRACT - DO NOT DEPLOY TO PRODUCTION
contract CresnexVaultV2_Broken {
    uint256 public yieldRate; // CRITICAL: Inserted at Slot 0! Collides with V1 owner slot
    uint256 public totalVaultDeposits;
    mapping(address => uint256) public userBalances;
    bool public isPaused;

    // Missing constructor _disableInitializers()!
    // Missing onlyOwner access control on setYieldRate!
    function setYieldRate(uint256 _rate) external {
        yieldRate = _rate; // Anyone can write to slot 0!
    }
}`;
