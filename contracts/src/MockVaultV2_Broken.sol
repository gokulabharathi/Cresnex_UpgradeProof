// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title MockVaultV2_Broken
 * @dev INTENTIONALLY FLAWED implementation contract:
 * 1. Storage Slot Collision: `yieldRate` inserted at Slot 0 before `owner`, shifting all offsets!
 * 2. Access Control Dropped: `setYieldRate` missing `onlyOwner` modifier!
 * 3. Initializer Guard Removed!
 */
contract MockVaultV2_Broken {
    uint256 public yieldRate;          // SLOT COLLISION! Slot 0 now yieldRate instead of owner
    address public owner;              // Slot 1 (Shifted!)
    uint256 public totalVaultDeposits; // Slot 2 (Shifted!)
    mapping(address => uint256) public userBalances; // Slot 3 (Shifted!)
    bool public isPaused;              // Slot 4 (Shifted!)

    function initialize(address _owner) external {
        // FLOCKED: Missing initialization check! Allows takeover
        owner = _owner;
    }

    function setYieldRate(uint256 _rate) external {
        // FLAWED: Missing onlyOwner check! Anyone can alter yield rate
        yieldRate = _rate;
    }
}
