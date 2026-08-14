// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title MockVaultV1
 * @dev Sample ERC-1967 V1 Implementation contract with storage slots and gap.
 */
contract MockVaultV1 {
    address public owner;              // Slot 0
    uint256 public totalVaultDeposits; // Slot 1
    mapping(address => uint256) public userBalances; // Slot 2
    bool public isPaused;              // Slot 3

    uint256[46] private __gap;         // Reserved storage gap (Slots 4-49)

    event Deposited(address indexed user, uint256 amount);

    function initialize(address _owner) external {
        require(owner == address(0), "Already initialized");
        owner = _owner;
    }

    function deposit() external payable {
        require(!isPaused, "Vault is paused");
        userBalances[msg.sender] += msg.value;
        totalVaultDeposits += msg.value;
        emit Deposited(msg.sender, msg.value);
    }
}
