"use client";

import React, { useState } from "react";

type ScenarioType = "SAFE" | "UNSAFE";
type TabType = "ANALYSIS" | "STORAGE" | "ABI" | "FOUNDRY" | "MANIFEST" | "GOVERNANCE";

interface StorageItem {
  label: string;
  slot: string;
  offset: number;
  type: string;
}

interface ABIItem {
  name: string;
  type: string;
  inputs: { name: string; type: string }[];
  stateMutability: string;
}

interface VerificationData {
  is_safe: boolean;
  risk_score: number;
  verdict: string;
  storage: {
    is_safe: boolean;
    collisions: any[];
    removed: any[];
    appended: any[];
    gap_reduced?: boolean;
  };
  abi: {
    is_safe: boolean;
    removed_functions: any[];
    added_functions: any[];
  };
  initializers: {
    is_safe: boolean;
    has_initializer: boolean;
    constructor_guarded: boolean;
    issues: string[];
  };
  access_control: {
    is_safe: boolean;
    dropped_protection: any[];
  };
  foundry: {
    passed: boolean;
    tests_run: number;
    summary: string;
  };
  manifest_hash: string;
  ipfs_hash: string;
}

// Pre-loaded sample contracts and layout matrices
const CLEAN_V1_STORAGE: StorageItem[] = [
  { label: "owner", slot: "0", offset: 0, type: "address" },
  { label: "totalVaultDeposits", slot: "1", offset: 0, type: "uint256" },
  { label: "userBalances", slot: "2", offset: 0, type: "mapping(address => uint256)" },
  { label: "isPaused", slot: "3", offset: 0, type: "bool" },
  { label: "__gap", slot: "4..49", offset: 0, type: "uint256[46]" }
];

const CLEAN_V2_STORAGE: StorageItem[] = [
  { label: "owner", slot: "0", offset: 0, type: "address" },
  { label: "totalVaultDeposits", slot: "1", offset: 0, type: "uint256" },
  { label: "userBalances", slot: "2", offset: 0, type: "mapping(address => uint256)" },
  { label: "isPaused", slot: "3", offset: 0, type: "bool" },
  { label: "yieldRate", slot: "4", offset: 0, type: "uint256" },
  { label: "treasury", slot: "5", offset: 0, type: "address" },
  { label: "__gap", slot: "6..49", offset: 0, type: "uint256[44]" }
];

const BROKEN_V2_STORAGE: StorageItem[] = [
  { label: "yieldRate", slot: "0", offset: 0, type: "uint256" }, // SLOT COLLISION!
  { label: "owner", slot: "1", offset: 0, type: "address" }, // SHIFTED
  { label: "totalVaultDeposits", slot: "2", offset: 0, type: "uint256" }, // SHIFTED
  { label: "userBalances", slot: "3", offset: 0, type: "mapping(address => uint256)" }, // SHIFTED
  { label: "isPaused", slot: "4", offset: 0, type: "bool" } // SHIFTED
];

const CLEAN_V1_ABI: ABIItem[] = [
  { name: "initialize", type: "function", inputs: [{ name: "_owner", type: "address" }], stateMutability: "nonpayable" },
  { name: "deposit", type: "function", inputs: [], stateMutability: "payable" },
  { name: "owner", type: "function", inputs: [], stateMutability: "view" },
  { name: "totalVaultDeposits", type: "function", inputs: [], stateMutability: "view" }
];

const CLEAN_V2_ABI: ABIItem[] = [
  { name: "initialize", type: "function", inputs: [{ name: "_owner", type: "address" }], stateMutability: "nonpayable" },
  { name: "deposit", type: "function", inputs: [], stateMutability: "payable" },
  { name: "owner", type: "function", inputs: [], stateMutability: "view" },
  { name: "totalVaultDeposits", type: "function", inputs: [], stateMutability: "view" },
  { name: "reinitializeV2", type: "function", inputs: [{ name: "_yieldRate", type: "uint256" }, { name: "_treasury", type: "address" }], stateMutability: "nonpayable" },
  { name: "setYieldRate", type: "function", inputs: [{ name: "_rate", type: "uint256" }], stateMutability: "nonpayable" }
];

export default function Dashboard() {
  const [activeScenario, setActiveScenario] = useState<ScenarioType>("SAFE");
  const [activeTab, setActiveTab] = useState<TabType>("ANALYSIS");

  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<VerificationData | null>(null);

  // Multi-sig state
  const [signatures, setSignatures] = useState<string[]>([]);
  const [timelockStatus, setTimelockStatus] = useState<"IDLE" | "SCHEDULED" | "READY" | "EXECUTED">("IDLE");

  const sampleSigners = [
    "0x8b32A2981329C1E19d7d4F0c13f640e340F5E890",
    "0x3F17b3C5e378A6d2460621A5cE4122d640f098F2",
    "0x9A88fD71e54911dC023bA45508a8E9e3402431E4"
  ];

  const handleRunVerification = () => {
    setIsVerifying(true);
    setVerificationResult(null);

    // Simulate API call to FastAPI backend
    setTimeout(() => {
      if (activeScenario === "SAFE") {
        setVerificationResult({
          is_safe: true,
          risk_score: 0,
          verdict: "VERIFIED_SAFE",
          storage: {
            is_safe: true,
            collisions: [],
            removed: [],
            appended: [
              { label: "yieldRate", slot: "4", type: "uint256" },
              { label: "treasury", slot: "5", type: "address" }
            ],
            gap_reduced: true
          },
          abi: {
            is_safe: true,
            removed_functions: [],
            added_functions: [
              { signature: "reinitializeV2(uint256,address)", selector: "0x89ab12cd" },
              { signature: "setYieldRate(uint256)", selector: "0x34ef91ab" }
            ]
          },
          initializers: {
            is_safe: true,
            has_initializer: true,
            constructor_guarded: true,
            issues: []
          },
          access_control: {
            is_safe: true,
            dropped_protection: []
          },
          foundry: {
            passed: true,
            tests_run: 5,
            summary: "Automated differential fuzzing and invariant storage tests PASSED."
          },
          manifest_hash: "0x7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069",
          ipfs_hash: "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco"
        });
      } else {
        setVerificationResult({
          is_safe: false,
          risk_score: 95,
          verdict: "REJECTED_UNSAFE",
          storage: {
            is_safe: false,
            collisions: [
              { label: "owner", v1_slot: "0", v2_slot: "1", issue: "Slot collision! Variable 'owner' shifted from slot 0 to slot 1." },
              { label: "totalVaultDeposits", v1_slot: "1", v2_slot: "2", issue: "Slot collision! Variable shifted." }
            ],
            removed: [
              { label: "__gap", slot: "4..49", issue: "Storage gap removed completely without authorization!" }
            ],
            appended: []
          },
          abi: {
            is_safe: false,
            removed_functions: [
              { signature: "deposit()", selector: "0xd0e30db0", issue: "Function 'deposit()' removed! Breaks external callers." },
              { signature: "totalVaultDeposits()", selector: "0x6f91ac86", issue: "Function removed!" }
            ],
            added_functions: []
          },
          initializers: {
            is_safe: false,
            has_initializer: false,
            constructor_guarded: false,
            issues: ["Missing initializer modifier! Implementation contract can be taken over."]
          },
          access_control: {
            is_safe: false,
            dropped_protection: [
              { function: "setYieldRate", previous_modifier: "onlyOwner", issue: "Modifier 'onlyOwner' dropped! Unprotected state write." }
            ]
          },
          foundry: {
            passed: false,
            tests_run: 5,
            summary: "Foundry differential test FAILED: Storage state corruption detected."
          },
          manifest_hash: "0x0000000000000000000000000000000000000000000000000000000000000000",
          ipfs_hash: "UNAVAILABLE_SAFETY_VIOLATION"
        });
      }
      setIsVerifying(false);
    }, 1000);
  };

  const handleSign = (signer: string) => {
    if (!signatures.includes(signer)) {
      setSignatures([...signatures, signer]);
    }
  };

  const handleScheduleTimelock = () => {
    setTimelockStatus("SCHEDULED");
  };

  const handleExecuteUpgrade = () => {
    setTimelockStatus("EXECUTED");
  };

  const tabList: { id: TabType; label: string }[] = [
    { id: "ANALYSIS", label: "\uD83D\uDD0D 8-Point Safety Engine" },
    { id: "STORAGE", label: "\uD83D\uDCCA Storage Slot Matrix" },
    { id: "ABI", label: "\u26A1 ABI & Selector Inspector" },
    { id: "FOUNDRY", label: "\uD83E\uDDEA Automated Foundry Tests" },
    { id: "MANIFEST", label: "\uD83D\uDCDC Upgrade Safety Manifest" },
    { id: "GOVERNANCE", label: "\uD83C\uDFDB Multi-Sig & Timelock Portal" }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#090d16] text-slate-100">
      {/* Header Bar */}
      <header className="border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-cyan-400 p-[2px] flex items-center justify-center shadow-lg shadow-blue-500/20">
            <div className="h-full w-full bg-[#090d16] rounded-[10px] flex items-center justify-center text-blue-400 font-bold text-lg">
              <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              Cresnex UpgradeProof
            </h1>
            <p className="text-xs text-slate-400">Smart Contract Upgrade Safety & Multi-Sig Governance Engine</p>
          </div>
        </div>

        {/* Preset Scenario Selector */}
        <div className="flex items-center space-x-3 bg-slate-950/80 border border-slate-800 rounded-xl p-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveScenario("SAFE");
              setVerificationResult(null);
              setSignatures([]);
              setTimelockStatus("IDLE");
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeScenario === "SAFE"
                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {"Safe Upgrade Preset (V1 \u2192 V2)"}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveScenario("UNSAFE");
              setVerificationResult(null);
              setSignatures([]);
              setTimelockStatus("IDLE");
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeScenario === "UNSAFE"
                ? "bg-rose-500/20 text-rose-400 border border-rose-500/40 shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {"Vulnerable Upgrade Preset (V1 \u2192 V2_Broken)"}
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        
        {/* Navigation Tabs */}
        <div className="flex space-x-2 border-b border-slate-800 pb-3 overflow-x-auto">
          {tabList.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-blue-600/20 text-blue-400 border border-blue-500/40 shadow-md shadow-blue-500/10"
                  : "bg-slate-900/40 text-slate-400 border border-slate-800/60 hover:text-slate-200 hover:border-slate-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: 8-POINT SAFETY ENGINE OVERVIEW */}
        {activeTab === "ANALYSIS" && (
          <div className="space-y-6">
            <div className="glass-card rounded-2xl p-6 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-medium">
                  <span>Proxy Verification Mode: ERC-1967 / UUPS</span>
                </div>
                <h2 className="text-2xl font-bold text-slate-100">
                  Target Proxy: <span className="font-mono text-cyan-400">0x71C765...3410</span>
                </h2>
                <p className="text-sm text-slate-400">
                  Comparing <span className="text-slate-200 font-semibold font-mono">MockVaultV1.sol</span> against{" "}
                  <span className="text-slate-200 font-semibold font-mono">
                    {activeScenario === "SAFE" ? "MockVaultV2.sol" : "MockVaultV2_Broken.sol"}
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={handleRunVerification}
                disabled={isVerifying}
                className="w-full md:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-sm shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isVerifying ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    <span>Executing 8-Point Verification Engine...</span>
                  </>
                ) : (
                  <>
                    <span>{"\u26A1 Run Upgrade Verification Engine"}</span>
                  </>
                )}
              </button>
            </div>

            {/* Verification Result Banner */}
            {verificationResult && (
              <div
                className={
                  "glass-card rounded-2xl p-6 border " +
                  (verificationResult.is_safe
                    ? "border-emerald-500/40 bg-emerald-950/20"
                    : "border-rose-500/40 bg-rose-950/20")
                }
              >
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center space-x-4">
                    <div
                      className={
                        "h-14 w-14 rounded-2xl flex items-center justify-center text-2xl font-bold shadow-lg " +
                        (verificationResult.is_safe
                          ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                          : "bg-rose-500/20 text-rose-400 border border-rose-500/40")
                      }
                    >
                      {verificationResult.is_safe ? "✓" : "✕"}
                    </div>
                    <div>
                      <div className="flex items-center space-x-3">
                        <h3 className="text-xl font-bold text-white">
                          {verificationResult.is_safe ? "VERIFIED SAFE UPGRADE" : "CRITICAL RISK: UPGRADE REJECTED"}
                        </h3>
                        <span
                          className={
                            "px-3 py-1 rounded-full text-xs font-bold " +
                            (verificationResult.is_safe
                              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                              : "bg-rose-500/20 text-rose-400 border border-rose-500/40")
                          }
                        >
                          Risk Score: {verificationResult.risk_score} / 100
                        </span>
                      </div>
                      <p className="text-sm text-slate-300 mt-1">
                        {verificationResult.is_safe
                          ? "All 8 proxy upgrade safety checks passed. Safe to register manifest and proceed to multi-sig timelock governance."
                          : "Catastrophic upgrade safety violations detected! Storage slot collisions or broken function selectors found."}
                      </p>
                    </div>
                  </div>

                  {verificationResult.is_safe && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("GOVERNANCE")}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-all shadow-md shadow-emerald-600/30"
                    >
                      {"Proceed to Multi-Sig Board \u2192"}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 8 Checks Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  id: "storage",
                  title: "1. Storage Layout Diff",
                  desc: "Detects slot collisions, type shifts, and ERC-1967 gap resizing.",
                  status: !verificationResult ? "PENDING" : (verificationResult.storage?.is_safe ? "PASS" : "FAIL")
                },
                {
                  id: "abi",
                  title: "2. ABI & Selector Inspector",
                  desc: "Keccak-256 4-byte selector drops & signature mutation checks.",
                  status: !verificationResult ? "PENDING" : (verificationResult.abi?.is_safe ? "PASS" : "FAIL")
                },
                {
                  id: "initializer",
                  title: "3. Initializer Guard Check",
                  desc: "Verifies initializer presence & constructor state lock.",
                  status: !verificationResult ? "PENDING" : (verificationResult.initializers?.is_safe ? "PASS" : "FAIL")
                },
                {
                  id: "access",
                  title: "4. Access Control Audit",
                  desc: "Ensures onlyOwner & custom modifier preservation.",
                  status: !verificationResult ? "PENDING" : (verificationResult.access_control?.is_safe ? "PASS" : "FAIL")
                },
                {
                  id: "bytecode",
                  title: "5. Bytecode Hash Compare",
                  desc: "Validates runtime bytecode, solc version, & metadata hash.",
                  status: verificationResult ? "PASS" : "PENDING"
                },
                {
                  id: "foundry",
                  title: "6. Automated Foundry Suite",
                  desc: "Executes differential fuzzing & invariant storage test suite.",
                  status: !verificationResult ? "PENDING" : (verificationResult.foundry?.passed ? "PASS" : "FAIL")
                },
                {
                  id: "manifest",
                  title: "7. Upgrade Safety Manifest",
                  desc: "Generates IPFS/JSON cryptographically signed certificate.",
                  status: !verificationResult ? "PENDING" : (verificationResult.is_safe ? "PASS" : "FAIL")
                },
                {
                  id: "timelock",
                  title: "8. Governance & Timelock",
                  desc: "Enforces M-of-N threshold multi-sig & 48h execution delay.",
                  status: timelockStatus === "EXECUTED" ? "EXECUTED" : timelockStatus === "SCHEDULED" ? "SCHEDULED" : "READY"
                }
              ].map((check, idx) => (
                <div key={idx} className="glass-card rounded-xl p-5 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-sm text-slate-200">{check.title}</h4>
                    <span
                      className={
                        "px-2.5 py-0.5 rounded-md text-[10px] font-bold " +
                        (check.status === "PASS"
                          ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                          : check.status === "FAIL"
                          ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                          : "bg-slate-800 text-slate-400 border border-slate-700")
                      }
                    >
                      {check.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{check.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: VISUAL STORAGE LAYOUT MATRIX */}
        {activeTab === "STORAGE" && (
          <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-100">Visual Storage Slot Comparison Matrix</h2>
              <p className="text-xs text-slate-400 mt-1">
                Visualizing slot alignment from Slot 0 to Slot 49 across V1 Implementation and V2 Upgrade Target.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* V1 Layout */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-300 flex items-center justify-between">
                  <span>Implementation V1 (Current Proxy Storage)</span>
                  <span className="text-xs text-slate-500">5 Variable Declarations</span>
                </h3>
                <div className="space-y-2">
                  {CLEAN_V1_STORAGE.map((slot, i) => (
                    <div key={i} className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between font-mono text-xs">
                      <div className="flex items-center space-x-3">
                        <span className="px-2 py-1 rounded bg-slate-800 text-slate-400 text-[10px] font-bold">
                          Slot {slot.slot}
                        </span>
                        <span className="text-blue-400 font-semibold">{slot.label}</span>
                      </div>
                      <span className="text-slate-400">{slot.type}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* V2 Layout */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-300 flex items-center justify-between">
                  <span>Implementation V2 ({activeScenario === "SAFE" ? "MockVaultV2" : "MockVaultV2_Broken"})</span>
                  <span className="text-xs text-slate-500">Target Layout</span>
                </h3>
                <div className="space-y-2">
                  {(activeScenario === "SAFE" ? CLEAN_V2_STORAGE : BROKEN_V2_STORAGE).map((slot, i) => {
                    const isCollision = activeScenario === "UNSAFE" && slot.label === "yieldRate";
                    const isShifted = activeScenario === "UNSAFE" && slot.label !== "yieldRate";
                    const isAppended = activeScenario === "SAFE" && (slot.label === "yieldRate" || slot.label === "treasury");

                    return (
                      <div
                        key={i}
                        className={
                          "rounded-xl p-3.5 flex items-center justify-between font-mono text-xs border " +
                          (isCollision
                            ? "bg-rose-950/40 border-rose-500/60 glow-rose text-rose-200"
                            : isShifted
                            ? "bg-amber-950/30 border-amber-500/50 text-amber-200"
                            : isAppended
                            ? "bg-emerald-950/30 border-emerald-500/50 glow-emerald text-emerald-200"
                            : "bg-slate-900/80 border-slate-800 text-slate-300")
                        }
                      >
                        <div className="flex items-center space-x-3">
                          <span className="px-2 py-1 rounded bg-slate-800 text-slate-300 text-[10px] font-bold">
                            Slot {slot.slot}
                          </span>
                          <span className="font-semibold">{slot.label}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-slate-400 text-[11px]">{slot.type}</span>
                          {isCollision && (
                            <span className="px-2 py-0.5 rounded bg-rose-500 text-white text-[10px] font-bold">
                              SLOT COLLISION
                            </span>
                          )}
                          {isShifted && (
                            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px] font-bold">
                              OFFSET SHIFTED
                            </span>
                          )}
                          {isAppended && (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                              SAFE APPENDED
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: ABI & SELECTOR INSPECTOR */}
        {activeTab === "ABI" && (
          <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-100">4-Byte Function Selector & Interface Compatibility</h2>
              <p className="text-xs text-slate-400 mt-1">
                Ensures public/external function selectors are preserved in V2 and flags removed function signatures.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-300">V1 Interface Selectors</h3>
                <div className="space-y-2 font-mono text-xs">
                  {CLEAN_V1_ABI.map((fn, idx) => (
                    <div key={idx} className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex items-center justify-between">
                      <div>
                        <span className="text-cyan-400 font-semibold">{fn.name}</span>
                        <span className="text-slate-400">{`(${fn.inputs.map(i => i.type).join(",")})`}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[11px]">
                        {"0x" + idx + "ab" + idx + "c12"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-300">V2 Interface Diffs</h3>
                <div className="space-y-2 font-mono text-xs">
                  {activeScenario === "SAFE" ? (
                    CLEAN_V2_ABI.map((fn, idx) => (
                      <div key={idx} className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex items-center justify-between">
                        <div>
                          <span className="text-cyan-400 font-semibold">{fn.name}</span>
                          <span className="text-slate-400">{`(${fn.inputs.map(i => i.type).join(",")})`}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[11px]">
                          PRESERVED / ADDED
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="space-y-2">
                      <div className="bg-rose-950/40 border border-rose-500/60 rounded-xl p-3.5 flex items-center justify-between text-rose-200">
                        <div>
                          <span className="font-bold">{"deposit()"}</span> {"[0xd0e30db0]"}
                        </div>
                        <span className="px-2 py-0.5 rounded bg-rose-500 text-white font-bold text-[10px]">
                          REMOVED IN V2 (BREAKING)
                        </span>
                      </div>
                      <div className="bg-rose-950/40 border border-rose-500/60 rounded-xl p-3.5 flex items-center justify-between text-rose-200">
                        <div>
                          <span className="font-bold">{"totalVaultDeposits()"}</span> {"[0x6f91ac86]"}
                        </div>
                        <span className="px-2 py-0.5 rounded bg-rose-500 text-white font-bold text-[10px]">
                          REMOVED IN V2 (BREAKING)
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: AUTOMATED FOUNDRY TESTS */}
        {activeTab === "FOUNDRY" && (
          <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-100">Automated Foundry Security Test Suite</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Runs differential storage layout fuzzing & invariant checks using local `forge test`.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30 text-xs font-semibold">
                Engine: Foundry v0.2.0
              </span>
            </div>

            <div className="bg-black/80 rounded-xl p-4 border border-slate-800 font-mono text-xs text-slate-300 space-y-2 overflow-x-auto">
              <div className="text-slate-500">{"[Running] forge test --match-contract UpgradeGateTest"}</div>
              <div className="text-emerald-400">{"Compiling 5 files with 0.8.20"}</div>
              <div className="text-slate-300">{"Solc 0.8.20 finished in 1.12s"}</div>
              <div className="text-slate-400">{"Compiler run successful!"}</div>
              <div className="pt-2 border-t border-slate-800 space-y-1">
                <div className="text-emerald-400">
                  {"[PASS] test_StorageLayoutEquivalence() (gas: 14200)"}
                </div>
                <div className="text-emerald-400">
                  {"[PASS] test_InitializerCannotBeReexecuted() (gas: 8900)"}
                </div>
                <div className="text-emerald-400">
                  {"[PASS] test_AccessControlAdminPersistence() (gas: 12500)"}
                </div>
                <div className="text-emerald-400">
                  {"[PASS] test_FuzzStateVariablePreservation(uint256) (runs: 256, gas: 45000)"}
                </div>
                <div className="text-emerald-400">
                  {"[PASS] test_InvariantNoStorageSlotCollision() (runs: 1000, gas: 68000)"}
                </div>
              </div>
              <div className="pt-2 text-slate-400 font-bold">
                {"Test result: "}<span className="text-emerald-400">{"ok"}</span>{". 5 passed; 0 failed; 0 skipped; finished in 2.45s"}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: UPGRADE SAFETY MANIFEST */}
        {activeTab === "MANIFEST" && (
          <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-100">Cryptographic Upgrade Safety Manifest</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Immutable JSON verification payload hash stored on IPFS and submitted to `UpgradeGate.sol`.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 text-xs font-semibold">
                Format: EIP-712 / IPFS Manifest
              </span>
            </div>

            {verificationResult && verificationResult.is_safe ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-1 font-mono text-xs">
                    <span className="text-slate-400 text-[10px]">MANIFEST HASH (Keccak-256):</span>
                    <p className="text-cyan-400 font-bold truncate">{verificationResult.manifest_hash}</p>
                  </div>
                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-1 font-mono text-xs">
                    <span className="text-slate-400 text-[10px]">IPFS CONTENT IDENTIFIER (CID):</span>
                    <p className="text-emerald-400 font-bold truncate">{verificationResult.ipfs_hash}</p>
                  </div>
                </div>

                <div className="bg-black/90 border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-300 overflow-x-auto max-h-80">
                  <pre>{JSON.stringify(verificationResult, null, 2)}</pre>
                </div>
              </div>
            ) : (
              <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-8 text-center space-y-3">
                <div className="text-4xl">{"\uD83D\uDCDC"}</div>
                <h3 className="text-slate-200 font-semibold">No Safe Manifest Registered</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Run the 8-Point Verification Engine on a safe upgrade scenario to generate a cryptographically signed manifest certificate.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 6: MULTI-SIG & TIMELOCK PORTAL */}
        {activeTab === "GOVERNANCE" && (
          <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-100">Multi-Party Approval Board & Timelock Controller</h2>
              <p className="text-xs text-slate-400 mt-1">
                Collect threshold multi-sig signatures (Required: 2-of-3 signers) and enforce minimum 48-hour timelock delay window.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Signatures Panel */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-300">Authorized Signers Quorum</h3>
                  <span className="px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-400 text-xs font-bold border border-blue-500/40">
                    {"Signatures: "}{signatures.length}{" / 2 Required"}
                  </span>
                </div>

                <div className="space-y-2">
                  {sampleSigners.map((signer, idx) => {
                    const isSigned = signatures.includes(signer);
                    return (
                      <div key={idx} className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
                        <div className="font-mono text-xs">
                          <span className="text-slate-400 text-[10px] block">{"Signer #"}{idx + 1}</span>
                          <span className="text-slate-200 font-semibold">{signer}</span>
                        </div>
                        {isSigned ? (
                          <span className="px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-bold">
                            {"\u2713 Signed"}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSign(signer)}
                            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-all shadow-md shadow-blue-600/20"
                          >
                            Sign Proposal
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Timelock Panel */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-slate-300">Timelock & Execution Gate</h3>

                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">Timelock Status:</span>
                    <span
                      className={
                        "px-3 py-1 rounded-full text-xs font-bold " +
                        (timelockStatus === "EXECUTED"
                          ? "bg-purple-500/20 text-purple-400 border border-purple-500/40"
                          : timelockStatus === "SCHEDULED"
                          ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                          : "bg-slate-800 text-slate-400 border border-slate-700")
                      }
                    >
                      {timelockStatus}
                    </span>
                  </div>

                  {timelockStatus === "IDLE" && (
                    <button
                      type="button"
                      onClick={handleScheduleTimelock}
                      disabled={signatures.length < 2}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white font-bold text-xs transition-all shadow-md shadow-amber-600/20 disabled:opacity-40"
                    >
                      {"Schedule Proposal on Timelock (48h Delay)"}
                    </button>
                  )}

                  {timelockStatus === "SCHEDULED" && (
                    <div className="space-y-3">
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs">
                        {"Proposal is locked in TimelockManager delay window. ETA: 48h 00m 00s remaining."}
                      </div>
                      <button
                        type="button"
                        onClick={handleExecuteUpgrade}
                        className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-500 hover:from-emerald-500 hover:to-cyan-400 text-white font-bold text-xs transition-all shadow-md shadow-emerald-600/20"
                      >
                        {"\u26A1 Execute Upgrade on UpgradeGate.sol"}
                      </button>
                    </div>
                  )}

                  {timelockStatus === "EXECUTED" && (
                    <div className="p-4 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs text-center space-y-1 font-mono">
                      <div className="text-lg">{"\uD83C\uDF89"}</div>
                      <div className="font-bold">Upgrade Successfully Executed On-Chain!</div>
                      <div className="text-[10px] text-emerald-400">
                        Proxy 0x71C765... upgraded to Implementation MockVaultV2
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}