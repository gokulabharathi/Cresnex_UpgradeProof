"use client";

import React, { useState } from "react";

interface DocumentationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function DocumentationModal({ isOpen, onClose }: DocumentationModalProps) {
  const [docTab, setDocTab] = useState<"OVERVIEW" | "STORAGE" | "ABI" | "CTVD" | "TIMELOCK">("OVERVIEW");

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="bg-[#0b0f19] border border-slate-800 rounded-2xl max-w-4xl w-full p-6 space-y-5 shadow-2xl relative max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <div>
              <h3 className="font-extrabold text-lg text-slate-100">
                Documentation & Specification
              </h3>
              <p className="text-xs text-slate-400">
                Cresnex UpgradeProof 8-point verification methodology & smart contract governance rules.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Doc Sub-tabs */}
        <div className="flex space-x-2 border-b border-slate-800/80 pb-2 shrink-0 overflow-x-auto">
          {(["OVERVIEW", "STORAGE", "ABI", "CTVD", "TIMELOCK"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setDocTab(t)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                docTab === t
                  ? "bg-blue-600/20 text-blue-400 border border-blue-500/40"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {t === "OVERVIEW" && "Architecture Overview"}
              {t === "STORAGE" && "Storage Layout Rules"}
              {t === "ABI" && "ABI & 4-Byte Selectors"}
              {t === "CTVD" && "CTVD + Slither Engine"}
              {t === "TIMELOCK" && "Timelock & Decision"}
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div className="overflow-y-auto space-y-4 text-xs text-slate-300 pr-2 leading-relaxed flex-1">
          {docTab === "OVERVIEW" && (
            <div className="space-y-3">
              <h4 className="font-bold text-sm text-slate-100">8-Point Verification Engine Architecture</h4>
              <p>
                Cresnex UpgradeProof is an automated security verification and governance enforcement engine for EVM upgradeable smart contracts (ERC1967, UUPS, Transparent, and Diamond proxies).
              </p>
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="font-bold text-blue-400">8 Key Verification Modules:</div>
                <ol className="list-decimal list-inside space-y-1 text-slate-400 font-mono text-[11px]">
                  <li>Storage Slot Layout Comparison (Zero slot shifting)</li>
                  <li>ABI & 4-Byte Function Selector Breaking Changes Inspector</li>
                  <li>Initializer Guard & Reinitializer Modifier Checker</li>
                  <li>Access Control Modifier Diff Inspector (onlyOwner / onlyRole)</li>
                  <li>Bytecode & Metadata Digest Verifier</li>
                  <li>Automated Foundry Fuzzing & Invariant Suite Execution</li>
                  <li>Cryptographic Upgrade Safety Manifest Generator</li>
                  <li>Multi-Sig Threshold & Timelock Enforcement Gate</li>
                </ol>
              </div>
            </div>
          )}

          {docTab === "STORAGE" && (
            <div className="space-y-3">
              <h4 className="font-bold text-sm text-slate-100">Storage Layout Rules for Upgradeable Contracts</h4>
              <p>
                When upgrading a proxy contract implementation, the EVM maps storage variables strictly by slot indexes (slot 0, slot 1, ...).
              </p>
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="font-bold text-amber-400">Critical Storage Rules:</div>
                <ul className="list-disc list-inside space-y-1.5 text-slate-300">
                  <li><strong>Never reorder existing variables:</strong> Changing order corrupts stored contract state.</li>
                  <li><strong>Never change types:</strong> Replacing `uint256` with `address` breaks slot alignment.</li>
                  <li><strong>Shrink storage gaps:</strong> Always decrement `__gap` size when adding new variables to V2.</li>
                </ul>
              </div>
            </div>
          )}

          {docTab === "ABI" && (
            <div className="space-y-3">
              <h4 className="font-bold text-sm text-slate-100">ABI Selector Compatibility</h4>
              <p>
                Function calls are routed using the first 4 bytes of `keccak256("funcName(types)")`. If a function is removed or parameters change in V2, existing integrations will fail silently or revert.
              </p>
            </div>
          )}

          {docTab === "CTVD" && (
            <div className="space-y-3">
              <h4 className="font-bold text-sm text-slate-100">CTVD Graph Vulnerability Detection & Slither</h4>
              <p>
                The CTVD (Contract Transition &amp; Vulnerability Detection) engine builds a Control-Flow and Data-Flow Transition Graph over V1 and V2 functions, state variables, external call sinks, and authorization guards.
              </p>
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="font-bold text-cyan-400">Graph Detectors &amp; 3-Way Decision:</div>
                <ul className="list-disc list-inside space-y-1.5 text-slate-300">
                  <li><strong>Reentrancy CEI Graph:</strong> Flags external calls preceding state variable writes without <code>nonReentrant</code>.</li>
                  <li><strong>Dangerous Sinks:</strong> Detects arbitrary <code>delegatecall</code>, <code>selfdestruct</code>, <code>tx.origin</code> auth, and unchecked <code>.call()</code> returns.</li>
                  <li><strong>PASS / WARNING / BLOCK:</strong> Critical failures produce <strong>BLOCK</strong>; non-critical compiler/transition advisories produce <strong>WARNING</strong>; clean upgrades produce <strong>PASS</strong>.</li>
                </ul>
              </div>
            </div>
          )}

          {docTab === "TIMELOCK" && (
            <div className="space-y-3">
              <h4 className="font-bold text-sm text-slate-100">Timelock & Multi-Sig Enforcement</h4>
              <p>
                Once an upgrade manifest is cryptographically verified as safe, it requires multi-party approval (`2 of 3` signatures) before being queued in the TimelockManager for on-chain execution.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
