export const DEFAULT_SEPOLIA_ADDRESSES = {
  upgradeGate: process.env.NEXT_PUBLIC_UPGRADE_GATE_ADDRESS || "",
  timelock: process.env.NEXT_PUBLIC_TIMELOCK_ADDRESS || ""
};

export const UPGRADE_GATE_ABI = [
  "function timelock() view returns (address)",
  "function signatureThreshold() view returns (uint256)",
  "function isSigner(address) view returns (bool)",
  "function signatureCount(bytes32) view returns (uint256)",
  "function verifiedManifests(bytes32) view returns (bool)",
  "function registerVerifiedManifest(bytes32 proposalId, bytes32 manifestHash, bool isSafe) external",
  "function signUpgradeProposal(bytes32 proposalId, bytes32 manifestHash) external",
  "function executeUpgrade(address proxy, address newImplementation, bytes32 proposalId, bytes32 manifestHash, bytes initData) external",
  "event ManifestVerified(bytes32 indexed proposalId, bytes32 indexed manifestHash, bool isSafe)",
  "event ProposalSigned(bytes32 indexed proposalId, address indexed signer)",
  "event UpgradeExecuted(address indexed proxy, address indexed newImplementation, bytes32 manifestHash)"
];

export const TIMELOCK_MANAGER_ABI = [
  "function admin() view returns (address)",
  "function minDelay() view returns (uint256)",
  "function scheduledProposals(bytes32) view returns (bool)",
  "function proposalETA(bytes32) view returns (uint256)",
  "function isReady(bytes32) view returns (bool)",
  "function schedule(bytes32 proposalHash, uint256 delay) external",
  "function execute(bytes32 proposalHash) external"
];
