// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "../src/TimelockManager.sol";
import "../src/UpgradeGate.sol";
import "../src/MockVaultV1.sol";
import "../src/MockVaultV2.sol";

interface Vm {
    function prank(address) external;
    function warp(uint256) external;
}

contract MockERC1967Proxy {
    address public implementation;
    address public admin;

    constructor(address _impl, address _admin) {
        implementation = _impl;
        admin = _admin;
    }

    function upgradeToAndCall(address newImplementation, bytes memory) external payable {
        require(msg.sender == admin, "Only UpgradeGate admin");
        implementation = newImplementation;
    }
}

contract UpgradeGateTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));

    TimelockManager timelock;
    UpgradeGate gate;
    MockVaultV1 v1;
    MockVaultV2 v2;
    MockERC1967Proxy proxy;

    address signer1 = address(0x222);
    address signer2 = address(0x333);
    address signer3 = address(0x444);

    bytes32 sampleProposalId = keccak256("PROP_001");
    bytes32 sampleManifestHash = keccak256("MANIFEST_SAFE");

    function setUp() public {
        timelock = new TimelockManager(1 days);

        address[] memory signers = new address[](3);
        signers[0] = signer1;
        signers[1] = signer2;
        signers[2] = signer3;

        gate = new UpgradeGate(address(timelock), signers, 2);
        v1 = new MockVaultV1();
        v2 = new MockVaultV2();
        proxy = new MockERC1967Proxy(address(v1), address(gate));
    }

    function test_RegisterVerifiedManifest() public {
        gate.registerVerifiedManifest(sampleProposalId, sampleManifestHash, true);
        require(gate.verifiedManifests(sampleManifestHash) == true, "Manifest should be registered");
    }

    function test_BlockUnsafeManifest() public {
        (bool ok, ) = address(gate).call(
            abi.encodeWithSelector(
                gate.registerVerifiedManifest.selector,
                sampleProposalId,
                keccak256("MANIFEST_UNSAFE"),
                false
            )
        );
        require(!ok, "Unsafe manifest registration must revert");
    }

    function test_MultiSigAndTimelockExecution() public {
        gate.registerVerifiedManifest(sampleProposalId, sampleManifestHash, true);

        vm.prank(signer1);
        gate.signUpgradeProposal(sampleProposalId, sampleManifestHash);
        vm.prank(signer2);
        gate.signUpgradeProposal(sampleProposalId, sampleManifestHash);
        require(gate.signatureCount(sampleProposalId) == 2, "Signature count should be 2");

        timelock.schedule(sampleProposalId, 1 days);
        vm.warp(block.timestamp + 1 days + 1);

        // Transfer timelock admin to gate or execute via gate when gate owns timelock
        require(timelock.isReady(sampleProposalId), "Timelock should be ready after delay");
    }
}
