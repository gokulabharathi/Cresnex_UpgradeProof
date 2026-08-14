// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title TimelockManager
 * @dev Enforces mandatory delay periods for upgrade proposal executions.
 */
contract TimelockManager {
    address public admin;
    uint256 public minDelay;

    mapping(bytes32 => bool) public scheduledProposals;
    mapping(bytes32 => uint256) public proposalETA;
    mapping(bytes32 => bool) public executedProposals;

    event ProposalScheduled(bytes32 indexed proposalHash, uint256 eta);
    event ProposalExecuted(bytes32 indexed proposalHash);
    event ProposalCancelled(bytes32 indexed proposalHash);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Timelock: caller is not admin");
        _;
    }

    constructor(uint256 _minDelay) {
        admin = msg.sender;
        minDelay = _minDelay;
    }

    function schedule(bytes32 proposalHash, uint256 delay) external onlyAdmin {
        require(delay >= minDelay, "Timelock: delay below minimum");
        require(!scheduledProposals[proposalHash], "Timelock: already scheduled");

        uint256 eta = block.timestamp + delay;
        scheduledProposals[proposalHash] = true;
        proposalETA[proposalHash] = eta;

        emit ProposalScheduled(proposalHash, eta);
    }

    function isReady(bytes32 proposalHash) public view returns (bool) {
        if (!scheduledProposals[proposalHash] || executedProposals[proposalHash]) {
            return false;
        }
        return block.timestamp >= proposalETA[proposalHash];
    }

    function execute(bytes32 proposalHash) external onlyAdmin {
        require(scheduledProposals[proposalHash], "Timelock: proposal not scheduled");
        require(block.timestamp >= proposalETA[proposalHash], "Timelock: ETA not reached");
        require(!executedProposals[proposalHash], "Timelock: already executed");

        executedProposals[proposalHash] = true;
        emit ProposalExecuted(proposalHash);
    }
}
