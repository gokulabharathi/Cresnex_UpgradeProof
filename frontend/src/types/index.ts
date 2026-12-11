export type ScenarioType = "SAFE" | "UNSAFE" | "CUSTOM";

export type TabType = 
  | "OVERVIEW" 
  | "STORAGE" 
  | "ABI" 
  | "INITIALIZER" 
  | "FOUNDRY" 
  | "MANIFEST" 
  | "GOVERNANCE";

export interface StorageItem {
  label: string;
  slot: string;
  offset: number;
  type: string;
}

export interface ABIItem {
  name: string;
  type: string;
  inputs: { name: string; type: string }[];
  stateMutability: string;
  selector?: string;
}

export interface StorageDiffResult {
  is_safe: boolean;
  collisions: Array<{ label: string; v1_slot: string; v2_slot: string; issue: string }>;
  removed: Array<{ label: string; slot: string; issue: string }>;
  appended: Array<{ label: string; slot: string; type: string }>;
  warnings?: string[];
  gap_reduced?: boolean;
  gap_details?: { v1_gap_size: number; v2_gap_size: number };
}

export interface ABICompatibilityResult {
  is_safe: boolean;
  removed_functions: Array<{ signature: string; selector: string; issue: string }>;
  added_functions: Array<{ signature: string; selector: string; stateMutability?: string }>;
  changed_functions?: Array<{ selector: string; signature: string; v1_mutability: string; v2_mutability: string; issue: string }>;
  modified_functions?: Array<{ signature: string; issue: string }>;
}

export interface InitializerResult {
  is_safe: boolean;
  has_initializer: boolean;
  has_reinitializer?: boolean;
  constructor_guarded: boolean;
  reinitializer_version?: number | null;
  issues: string[];
  warnings?: string[];
}

export interface AccessControlResult {
  is_safe: boolean;
  dropped_protection: Array<{ function: string; previous_modifier: string; issue: string }>;
  protected_functions?: Array<{ function: string; modifier: string }>;
  added_protection?: Array<{ function: string; modifier: string }>;
}

export interface BytecodeResult {
  is_safe: boolean;
  v1_hash: string;
  v2_hash: string;
  solc_version_v1: string;
  solc_version_v2: string;
  metadata_differs: boolean;
}

export interface FoundryTestResult {
  passed: boolean;
  tests_run: number;
  tests_passed: number;
  tests_failed: number;
  gas_used_total: number;
  summary: string;
  logs: Array<{ name: string; passed: boolean; gas: number; details?: string }>;
}

export interface VerificationData {
  is_safe: boolean;
  risk_score: number;
  verdict: "VERIFIED_SAFE" | "REJECTED_UNSAFE" | "WARNING_REVIEW_REQUIRED";
  storage: StorageDiffResult;
  abi: ABICompatibilityResult;
  initializers: InitializerResult;
  access_control: AccessControlResult;
  bytecode: BytecodeResult;
  foundry: FoundryTestResult;
  manifest_hash: string;
  ipfs_hash: string;
  timestamp: string;
}

export interface SignerState {
  address: string;
  name: string;
  role: string;
  signed: boolean;
  signedAt?: string;
  signature?: string;
}

export interface ProposalRecord {
  id: string;
  title: string;
  proxyAddress: string;
  v1ContractName: string;
  v2ContractName: string;
  network: string;
  riskScore: number;
  status: "PENDING_VERIFICATION" | "VERIFIED_SAFE" | "REJECTED_UNSAFE" | "APPROVED_FOR_TIMELOCK" | "TIMELOCK_SCHEDULED" | "UPGRADE_EXECUTED";
  manifestHash: string;
  ipfsHash: string;
  signers: SignerState[];
  requiredSignatures: number;
  timelockEta?: string;
  timelockDelaySeconds: number;
  createdAt: string;
}
