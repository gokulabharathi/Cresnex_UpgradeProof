// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "../src/TimelockManager.sol";
import "../src/UpgradeGate.sol";
import "../src/MockVaultV1.sol";
import "../src/MockVaultV2.sol";

/**
 * @title DeployCresnex
 * @dev Foundry deployment helper script for Sepolia Testnet.
 * Usage:
 *   forge script script/Deploy.s.sol --rpc-url $SEPOLIA_RPC_URL --broadcast
 */
contract DeployCresnex {
    function run(address[] calldata signers, uint256 threshold, uint256 minDelay)
        external
        returns (
            TimelockManager timelock,
            UpgradeGate gate,
            MockVaultV1 vaultV1,
            MockVaultV2 vaultV2
        )
    {
        timelock = new TimelockManager(minDelay);
        gate = new UpgradeGate(address(timelock), signers, threshold);
        vaultV1 = new MockVaultV1();
        vaultV2 = new MockVaultV2();
    }
}
