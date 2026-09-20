"use client";

import React, { useState, useEffect } from "react";
import { VerificationData, SignerState } from "../types";

interface GovernancePortalProps {
  verificationResult: VerificationData | null;
  signatures: string[];
  onSignProposal: (address: string) => void;
  timelockStatus: string;
  setTimelockStatus: (status: "IDLE" | "TIMELOCK_SCHEDULED" | "UPGRADE_EXECUTED") => void;
}

export default function GovernancePortal({
  verificationResult,
  signatures,
  onSignProposal,
  timelockStatus,
  setTimelockStatus
}: GovernancePortalProps) {
  const [delayMode, setDelayMode] = useState<"STANDARD" | "INSTANT">("INSTANT");
  const [countdown, setCountdown] = useState<number>(10);
  const [txHash, setTxHash] = useState<string>("");

  const signers: SignerState[] = [
    { address: "0x8b32A2981329C1E19d7d4F0c13f640e340F5E890", name: "Signer #1 (Protocol Lead)", role: "Deployer Admin", signed: signatures.includes("0x8b32A2981329C1E19d7d4F0c13f640e340F5E890") },
    { address: "0x3F17b3C5e378A6d2460621A5cE4122d640f098F2", name: "Signer #2 (Security Auditor)", role: "Auditing Firm", signed: signatures.includes("0x3F17b3C5e378A6d2460621A5cE4122d640f098F2") },
    { address: "0x9A88fD71e54911dC023bA45508a8E9e3402431E4", name: "Signer #3 (Community Delegate)", role: "Governance Board", signed: signatures.includes("0x9A88fD71e54911dC023bA45508a8E9e3402431E4") }
  ];

  const requiredThreshold = 2;
  const isQuorumReached = signatures.length >= requiredThreshold;
  const isSafe = verificationResult?.is_safe ?? false;

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (timelockStatus === "TIMELOCK_SCHEDULED" && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [timelockStatus, countdown]);

  const handleScheduleTimelock = () => {
    setTimelockStatus("TIMELOCK_SCHEDULED");
    setCountdown(delayMode === "INSTANT" ? 10 : 172800);
  };

  const handleExecuteUpgrade = () => {
    setTimelockStatus("UPGRADE_EXECUTED");
    setTxHash("0x9e81f72a41d08c52089b3f11a45e7d91a920b72c9103e481df9001b2a95c89f2");
  };

  return (
    <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-bold text-slate-100">Multi-Party Approval Board & Timelock Enforcement Gate</h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                timelockStatus === "UPGRADE_EXECUTED"
                  ? "bg-purple-500/20 text-purple-400 border-purple-500/30"
                  : timelockStatus === "TIMELOCK_SCHEDULED"
                  ? "bg-amber-500/20 text-amber-400 border-amber-500/30"
                  : "bg-blue-500/20 text-blue-400 border-blue-500/30"
              }`}
            >
              Status: {timelockStatus}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Collect off-chain M-of-N signatures on the Upgrade Safety Manifest hash and queue contract on `TimelockManager.sol`.
          </p>
        </div>
      </div>

      {!isSafe && (
        <div className="bg-rose-950/40 border border-rose-500/50 rounded-xl p-4 text-rose-200 text-xs flex items-center space-x-3">
          <div className="text-xl">🛑</div>
          <div>
            <span className="font-bold block text-rose-300">Governance Signing Disabled</span>
            <span>You must run the 8-Point Verification Engine on a verified safe upgrade scenario before multi-sig signing can begin.</span>
          </div>
        </div>
      )}

      {/* Grid: Multi-Sig Signers vs Timelock Gate */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Multi-Sig Signers Panel */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200">Authorized Signers Quorum</h3>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border ${
                isQuorumReached
                  ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                  : "bg-blue-500/20 text-blue-400 border-blue-500/40"
              }`}
            >
              Signatures: {signatures.length} / {requiredThreshold} Threshold Reached
            </span>
          </div>

          <div className="space-y-2.5">
            {signers.map((s, idx) => (
              <div
                key={idx}
                className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex items-center justify-between"
              >
                <div className="space-y-0.5 font-mono text-xs">
                  <span className="text-slate-400 text-[10px] block uppercase font-bold">{s.name} ({s.role})</span>
                  <span className="text-slate-200 font-bold">{s.address}</span>
                </div>

                {s.signed ? (
                  <span className="px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-bold flex items-center space-x-1">
                    <span>✓</span>
                    <span>Signed</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSignProposal(s.address)}
                    disabled={!isSafe}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md shadow-blue-600/20 disabled:opacity-40"
                  >
                    Sign EIP-712
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Timelock Control Panel */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-200">Timelock Delay & On-Chain Upgrade Gate</h3>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Timelock Window Mode:</span>
              <div className="flex items-center space-x-1 bg-slate-950 border border-slate-800 rounded-lg p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setDelayMode("INSTANT")}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all ${
                    delayMode === "INSTANT" ? "bg-amber-500/20 text-amber-300 border border-amber-500/40" : "text-slate-400"
                  }`}
                >
                  ⚡ 10s Demo Mode
                </button>
                <button
                  type="button"
                  onClick={() => setDelayMode("STANDARD")}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all ${
                    delayMode === "STANDARD" ? "bg-blue-500/20 text-blue-300 border border-blue-500/40" : "text-slate-400"
                  }`}
                >
                  🔒 48-Hour Production
                </button>
              </div>
            </div>

            {timelockStatus === "IDLE" && (
              <button
                type="button"
                onClick={handleScheduleTimelock}
                disabled={!isQuorumReached || !isSafe}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white font-extrabold text-xs shadow-lg shadow-amber-600/20 transition-all disabled:opacity-40"
              >
                Schedule Proposal on TimelockManager.sol ({delayMode === "INSTANT" ? "10s Delay" : "48h Delay"})
              </button>
            )}

            {timelockStatus === "TIMELOCK_SCHEDULED" && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/40 text-amber-200 text-xs space-y-2 text-center">
                  <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest block">
                    TIMELOCK COUNTDOWN REMAINING:
                  </span>
                  <div className="text-3xl font-mono font-extrabold text-amber-300 animate-pulse">
                    {countdown > 0 ? `${countdown}s` : "0s (COOL-OFF PASSED)"}
                  </div>
                  <p className="text-[11px] text-amber-400">
                    {countdown > 0 ? "Cool-off timelock delay active." : "Timelock cool-off window complete! Ready to execute upgrade."}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleExecuteUpgrade}
                  disabled={countdown > 0}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-500 hover:from-emerald-500 hover:to-cyan-400 text-white font-extrabold text-xs shadow-xl shadow-emerald-600/25 transition-all disabled:opacity-40"
                >
                  ⚡ Execute Upgrade on UpgradeGate.executeUpgrade()
                </button>
              </div>
            )}

            {timelockStatus === "UPGRADE_EXECUTED" && (
              <div className="p-5 rounded-xl bg-emerald-950/40 border border-emerald-500/50 text-emerald-200 text-xs space-y-2 text-center font-mono">
                <div className="text-3xl">🎉</div>
                <div className="font-extrabold text-sm text-emerald-300">Proxy Upgrade Executed On-Chain!</div>
                <p className="text-[11px] text-emerald-400">
                  Target ERC-1967 Proxy implementation pointer successfully updated to MockVaultV2.
                </p>
                <div className="pt-2 border-t border-emerald-800 text-[10px] text-cyan-300 truncate">
                  Tx Hash: {txHash}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
