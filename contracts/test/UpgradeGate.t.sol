// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "../src/TimelockManager.sol";
import "../src/UpgradeGate.sol";
import "../src/MockVaultV1.sol";
import "../src/MockVaultV2.sol";

contract UpgradeGateTest {
    TimelockManager timelock;
    UpgradeGate gate;
    MockVaultV1 v1;
    MockVaultV2 v2;

    address admin = address(0x111);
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
    }

    function test_RegisterVerifiedManifest() public {
        gate.registerVerifiedManifest(sampleProposalId, sampleManifestHash, true);
        require(gate.verifiedManifests(sampleManifestHash) == true, "Manifest should be registered");
    }

    function test_SignUpgradeProposal() public {
        gate.registerVerifiedManifest(sampleProposalId, sampleManifestHash, true);
        gate.signUpgradeProposal(sampleProposalId, sampleManifestHash);
        require(gate.signatureCount(sampleProposalId) == 1, "Signature count should be 1");
    }
}
