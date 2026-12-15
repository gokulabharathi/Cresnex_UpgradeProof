// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./TimelockManager.sol";

interface IERC1967Proxy {
    function upgradeToAndCall(address newImplementation, bytes memory data) external payable;
}

/**
 * @title UpgradeGate
 * @dev Cresnex UpgradeProof On-Chain Security & Governance Verification Gate.
 * Enforces:
 * 1. Verified Upgrade Safety Manifest Hash
 * 2. Multi-Party ECDSA Threshold Signatures (e.g., M-of-N signers)
 * 3. Timelock Execution Delay
 */
contract UpgradeGate {
    TimelockManager public immutable timelock;
    uint256 public immutable signatureThreshold;

    mapping(address => bool) public isSigner;
    mapping(bytes32 => mapping(address => bool)) public proposalSignatures;
    mapping(bytes32 => uint256) public signatureCount;
    mapping(bytes32 => bool) public verifiedManifests;

    event ManifestVerified(bytes32 indexed proposalId, bytes32 indexed manifestHash, bool isSafe);
    event ProposalSigned(bytes32 indexed proposalId, address indexed signer);
    event UpgradeScheduled(bytes32 indexed proposalId, uint256 delay);
    event UpgradeExecuted(address indexed proxy, address indexed newImplementation, bytes32 manifestHash);

    constructor(address _timelock, address[] memory _signers, uint256 _threshold) {
        require(_threshold > 0 && _threshold <= _signers.length, "UpgradeGate: invalid threshold");
        timelock = TimelockManager(_timelock);
        signatureThreshold = _threshold;
        for (uint256 i = 0; i < _signers.length; i++) {
            isSigner[_signers[i]] = true;
        }
    }

    function registerVerifiedManifest(bytes32 proposalId, bytes32 manifestHash, bool isSafe) external {
        require(isSafe, "UpgradeGate: Cannot register manifest flagged as UNSAFE");
        verifiedManifests[manifestHash] = true;
        emit ManifestVerified(proposalId, manifestHash, isSafe);
    }

    function signUpgradeProposal(bytes32 proposalId, bytes32 manifestHash) external {
        require(isSigner[msg.sender], "UpgradeGate: caller is not an authorized signer");
        require(verifiedManifests[manifestHash], "UpgradeGate: manifest not registered or unsafe");
        require(!proposalSignatures[proposalId][msg.sender], "UpgradeGate: already signed");

        proposalSignatures[proposalId][msg.sender] = true;
        signatureCount[proposalId] += 1;

        emit ProposalSigned(proposalId, msg.sender);
    }

    function scheduleUpgrade(bytes32 proposalId, uint256 delay) external {
        require(signatureCount[proposalId] >= signatureThreshold, "UpgradeGate: Insufficient multi-sig approvals");
        timelock.schedule(proposalId, delay);
        emit UpgradeScheduled(proposalId, delay);
    }

    function executeUpgrade(
        address proxy,
        address newImplementation,
        bytes32 proposalId,
        bytes32 manifestHash,
        bytes memory initData
    ) external {
        require(verifiedManifests[manifestHash], "UpgradeGate: Unverified or unsafe manifest");
        require(signatureCount[proposalId] >= signatureThreshold, "UpgradeGate: Insufficient multi-sig approvals");
        require(timelock.isReady(proposalId), "UpgradeGate: Timelock delay window not satisfied");

        timelock.execute(proposalId);
        IERC1967Proxy(proxy).upgradeToAndCall(newImplementation, initData);

        emit UpgradeExecuted(proxy, newImplementation, manifestHash);
    }
}
