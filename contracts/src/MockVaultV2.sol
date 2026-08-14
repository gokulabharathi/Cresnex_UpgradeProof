// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title MockVaultV2
 * @dev Clean, safe V2 implementation preserving storage slots 0-3 and reducing gap size.
 */
contract MockVaultV2 {
    address public owner;              // Slot 0
    uint256 public totalVaultDeposits; // Slot 1
    mapping(address => uint256) public userBalances; // Slot 2
    bool public isPaused;              // Slot 3

    // Appended new features
    uint256 public yieldRate;          // Slot 4 (Safely appended)
    address public treasury;           // Slot 5 (Safely appended)

    uint256[44] private __gap;         // Reserved storage gap reduced safely (Slots 6-49)

    event YieldUpdated(uint256 newRate);

    function initialize(address _owner) external {
        require(owner == address(0), "Already initialized");
        owner = _owner;
    }

    function reinitializeV2(uint256 _yieldRate, address _treasury) external {
        require(msg.sender == owner, "Only owner");
        yieldRate = _yieldRate;
        treasury = _treasury;
    }

    function setYieldRate(uint256 _rate) external {
        require(msg.sender == owner, "Only owner");
        yieldRate = _rate;
        emit YieldUpdated(_rate);
    }
}
