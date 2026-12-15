// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "../src/TimelockManager.sol";
import "../src/UpgradeGate.sol";
import "../src/MockVaultV1.sol";
import "../src/MockVaultV2.sol";
import "../src/CresnexProxy.sol";

/**
 * @title DeployCresnex
 * @dev Foundry deployment helper script for Sepolia Testnet.
 */
contract DeployCresnex {
    function run(address[] calldata signers, uint256 threshold, uint256 minDelay)
        external
        returns (
            TimelockManager timelock,
            UpgradeGate gate,
            MockVaultV1 vaultV1,
            MockVaultV2 vaultV2,
            CresnexProxy proxy
        )
    {
        timelock = new TimelockManager(minDelay);
        gate = new UpgradeGate(address(timelock), signers, threshold);
        timelock.setUpgradeGate(address(gate));

        vaultV1 = new MockVaultV1();
        vaultV2 = new MockVaultV2();
        proxy = new CresnexProxy(
            address(vaultV1),
            address(gate),
            abi.encodeWithSelector(vaultV1.initialize.selector, signers[0])
        );
    }
}
