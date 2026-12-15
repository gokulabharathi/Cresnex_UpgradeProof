"use client";

import React, { useState } from "react";
import { VerificationData, TabType } from "../types";

interface VerificationOverviewProps {
  verificationResult: VerificationData | null;
  isVerifying: boolean;
  onRunVerification: () => void;
  onSelectTab: (t: TabType) => void;
  proxyAddress: string;
  setProxyAddress: (a: string) => void;
  v1Name: string;
  v2Name: string;
  timelockStatus: string;
}

export default function VerificationOverview({
  verificationResult,
  isVerifying,
  onRunVerification,
  onSelectTab,
  proxyAddress,
  setProxyAddress,
  v1Name,
  v2Name,
  timelockStatus
}: VerificationOverviewProps) {
  // Checks definition with safe optional chaining
  const checkList = [
    {
      id: "STORAGE" as TabType,
      title: "1. Storage Slot Matrix & Gap Preservation",
      desc: "Storage slot collision detection, offset shift audit, and ERC-1967 __gap sizing.",
      status: !verificationResult ? "PENDING" : verificationResult?.storage?.is_safe ? "PASS" : "FAIL",
      badgeText: verificationResult
        ? verificationResult?.storage?.is_safe
          ? "No Slot Collisions"
          : `${verificationResult?.storage?.collisions?.length || 0} Collision Alert(s)`
        : "Unchecked"
    },
    {
      id: "ABI" as TabType,
      title: "2. ABI & 4-Byte Function Selector Inspector",
      desc: "Keccak-256 selector preservation, signature mutation & breaking function drop inspector.",
      status: !verificationResult ? "PENDING" : verificationResult?.abi?.is_safe ? "PASS" : "FAIL",
      badgeText: verificationResult
        ? verificationResult?.abi?.is_safe
          ? "Selectors Preserved"
          : `${verificationResult?.abi?.removed_functions?.length || 0} Function(s) Dropped`
        : "Unchecked"
    },
    {
      id: "INITIALIZER" as TabType,
      title: "3. Initializer & Constructor Lock Audit",
      desc: "Ensures initializer / reinitializer modifiers and constructor _disableInitializers() state lock.",
      status: !verificationResult ? "PENDING" : verificationResult?.initializers?.is_safe ? "PASS" : "FAIL",
      badgeText: verificationResult
        ? verificationResult?.initializers?.is_safe
          ? "Guarded"
          : "Missing Modifier"
        : "Unchecked"
    },
    {
      id: "INITIALIZER" as TabType,
      title: "4. Access Control & Privilege Escalation",
      desc: "Audits modifier preservation (onlyOwner, onlyRole) across V1 and V2 public setters.",
      status: !verificationResult ? "PENDING" : verificationResult?.access_control?.is_safe ? "PASS" : "FAIL",
      badgeText: verificationResult
        ? verificationResult?.access_control?.is_safe
          ? "Access Control Intact"
          : "Privilege Dropped"
        : "Unchecked"
    },
    {
      id: "CTVD" as TabType,
      title: "5. CTVD Graph + Slither Vulnerability Scan",
      desc: "Control-flow & state-transition graph checks (reentrancy CEI, delegatecall, tx.origin, Proxy link).",
      status: !verificationResult
        ? "PENDING"
        : verificationResult?.ctvd
        ? verificationResult.ctvd.is_safe && (verificationResult?.proxy_relationship?.is_safe ?? true)
          ? "PASS"
          : "FAIL"
        : verificationResult.is_safe
        ? "PASS"
        : "FAIL",
      badgeText: verificationResult?.ctvd
        ? verificationResult.ctvd.is_safe
          ? `${verificationResult.ctvd.graph_stats.v2_nodes} Graph Nodes Clean`
          : `${verificationResult.ctvd.critical_count + verificationResult.ctvd.high_count} Vuln(s) Detected`
        : verificationResult
        ? "Graph Verified"
        : "Unchecked"
    },
    {
      id: "FOUNDRY" as TabType,
      title: "6. Behavioural & Foundry Fuzzing Suite",
      desc: "Executes state preservation, authorization & differential invariant tests.",
      status: !verificationResult ? "PENDING" : verificationResult?.foundry?.passed ? "PASS" : "FAIL",
      badgeText: verificationResult
        ? verificationResult?.foundry?.passed
          ? `${verificationResult?.foundry?.tests_passed || 0}/${verificationResult?.foundry?.tests_run || 0} Passed`
          : `${verificationResult?.foundry?.tests_failed || 0} Test(s) Failed`
        : "Unchecked"
    },
    {
      id: "MANIFEST" as TabType,
      title: "7. Safety Evidence Manifest Generator",
      desc: "Generates Keccak-256 hashed evidence record & IPFS CID payload.",
      status: !verificationResult ? "PENDING" : verificationResult?.is_safe ? "PASS" : "FAIL",
      badgeText: verificationResult
        ? verificationResult?.is_safe
          ? "Manifest Hashed"
          : "Blocked (Unsafe)"
        : "Unchecked"
    },
    {
      id: "GOVERNANCE" as TabType,
      title: "8. Decision Gate & Timelock Enforcement",
      desc: "Evaluates PASS / WARNING / BLOCK decision and enforces multi-sig & timelock.",
      status:
        timelockStatus === "UPGRADE_EXECUTED"
          ? "EXECUTED"
          : timelockStatus === "TIMELOCK_SCHEDULED"
          ? "SCHEDULED"
          : verificationResult?.decision === "BLOCK"
          ? "FAIL"
          : "PASS",
      badgeText:
        timelockStatus === "UPGRADE_EXECUTED"
          ? "Executed On-Chain"
          : timelockStatus === "TIMELOCK_SCHEDULED"
          ? "Locked in Timelock"
          : verificationResult?.decision
          ? `Decision: ${verificationResult.decision}`
          : "Quorum Ready"
    }
  ];

  return (
    <div className="space-y-6">
      {/* Hero Proxy Configuration Banner */}
      <div className="glass-card rounded-2xl p-6 border border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="space-y-3 max-w-2xl z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold">
            <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse"></span>
            <span>Proxy Verification Mode: ERC-1967 UUPS / Transparent</span>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
              Target Proxy Contract Address:
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={proxyAddress}
                onChange={(e) => setProxyAddress(e.target.value)}
                className="w-full sm:w-96 bg-slate-900 border border-slate-700 focus:border-cyan-400 text-cyan-300 font-mono text-sm rounded-xl px-3.5 py-2 outline-none transition-all shadow-inner"
              />
            </div>
          </div>

          <p className="text-xs text-slate-400">
            Current Implementation V1: <span className="text-slate-200 font-semibold font-mono">{v1Name}</span>
            <span className="mx-2 text-slate-600">→</span>
            Upgrade Target V2: <span className="text-cyan-300 font-semibold font-mono">{v2Name}</span>
          </p>
        </div>

        <div className="w-full lg:w-auto z-10 flex flex-col sm:flex-row items-center gap-3">
          <button
            type="button"
            onClick={onRunVerification}
            disabled={isVerifying}
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-sm shadow-xl shadow-blue-500/25 transition-all flex items-center justify-center space-x-2 disabled:opacity-50 group transform hover:-translate-y-0.5 active:translate-y-0"
          >
            {isVerifying ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <span>Running 8-Point Verification Engine...</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5 text-cyan-300 group-hover:rotate-12 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span>Run 8-Point Safety Engine</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Verification Result Summary Card */}
      {verificationResult && (
        <div
          className={`glass-card rounded-2xl p-6 border transition-all duration-500 ${
            verificationResult.is_safe
              ? "border-emerald-500/50 bg-emerald-950/20 shadow-2xl shadow-emerald-900/20"
              : "border-rose-500/50 bg-rose-950/20 shadow-2xl shadow-rose-900/20"
          }`}
        >
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center space-x-5">
              {/* Risk Gauge Dial */}
              <div className="relative flex items-center justify-center">
                <div
                  className={`h-20 w-20 rounded-full flex items-center justify-center text-3xl font-extrabold shadow-inner border-2 ${
                    verificationResult.is_safe
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/50 shadow-emerald-500/20"
                      : "bg-rose-500/10 text-rose-400 border-rose-500/50 shadow-rose-500/20"
                  }`}
                >
                  {verificationResult.is_safe ? "✓" : "✕"}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-xl md:text-2xl font-extrabold text-white">
                    {verificationResult.decision === "WARNING"
                      ? "WARNING: REVIEW REQUIRED BEFORE UPGRADE"
                      : verificationResult.is_safe
                      ? "DECISION: PASS — VERIFIED SAFE UPGRADE"
                      : "DECISION: BLOCK — CRITICAL UPGRADE RISK"}
                  </h3>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold border ${
                      verificationResult.decision === "WARNING"
                        ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                        : verificationResult.is_safe
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                        : "bg-rose-500/20 text-rose-300 border-rose-500/40"
                    }`}
                  >
                    Decision: {verificationResult.decision || (verificationResult.is_safe ? "PASS" : "BLOCK")} • Risk: {verificationResult.risk_score ?? 0} / 100
                  </span>
                </div>
                <p className="text-xs md:text-sm text-slate-300">
                  {verificationResult.is_safe
                    ? "Storage slot layout, 4-byte selectors, initializers, and Foundry test suite passed clean. Cryptographic safety manifest generated."
                    : "Catastrophic upgrade safety violations detected! Storage slot collisions or broken function selectors will corrupt smart contract state."}
                </p>
              </div>
            </div>

            {verificationResult.is_safe ? (
              <button
                type="button"
                onClick={() => onSelectTab("GOVERNANCE")}
                className="w-full md:w-auto whitespace-nowrap px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center space-x-2"
              >
                <span>Proceed to Multi-Sig Board</span>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelectTab("STORAGE")}
                className="w-full md:w-auto whitespace-nowrap px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/30 transition-all flex items-center justify-center space-x-2"
              >
                <span>Inspect Storage Collisions</span>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 8 Checks Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {checkList.map((check, idx) => (
          <div
            key={idx}
            onClick={() => onSelectTab(check.id)}
            className="glass-card glass-card-hover rounded-2xl p-5 border border-slate-800/90 space-y-3 cursor-pointer group relative overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-xs sm:text-sm text-slate-200 group-hover:text-blue-400 transition-colors">
                {check.title}
              </h4>
              <span
                className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold border ${
                  check.status === "PASS"
                    ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                    : check.status === "FAIL"
                    ? "bg-rose-500/20 text-rose-400 border-rose-500/30"
                    : check.status === "EXECUTED"
                    ? "bg-purple-500/20 text-purple-400 border-purple-500/30"
                    : check.status === "SCHEDULED"
                    ? "bg-amber-500/20 text-amber-400 border-amber-500/30"
                    : "bg-slate-800 text-slate-400 border-slate-700"
                }`}
              >
                {check.status}
              </span>
            </div>

            <p className="text-xs text-slate-400 line-clamp-2">{check.desc}</p>

            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-300">{check.badgeText}</span>
              <span className="text-blue-400 group-hover:translate-x-1 transition-transform flex items-center font-bold">
                Inspect →
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
