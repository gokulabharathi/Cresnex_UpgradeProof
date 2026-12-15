import artifactsJson from "./artifacts.json";

export const CONTRACT_ARTIFACTS = artifactsJson as Record<
  "TimelockManager" | "UpgradeGate" | "MockVaultV1" | "MockVaultV2" | "MockVaultV2_Broken" | "CresnexProxy",
  { abi: any[]; bytecode: string }
>;

export const DEFAULT_SEPOLIA_ADDRESSES = {
  upgradeGate: process.env.NEXT_PUBLIC_UPGRADE_GATE_ADDRESS || "",
  timelock: process.env.NEXT_PUBLIC_TIMELOCK_ADDRESS || "",
  proxy: process.env.NEXT_PUBLIC_PROXY_ADDRESS || "",
  v1: process.env.NEXT_PUBLIC_V1_ADDRESS || "",
  v2: process.env.NEXT_PUBLIC_V2_ADDRESS || ""
};

export const UPGRADE_GATE_ABI = CONTRACT_ARTIFACTS.UpgradeGate.abi;
export const TIMELOCK_MANAGER_ABI = CONTRACT_ARTIFACTS.TimelockManager.abi;
