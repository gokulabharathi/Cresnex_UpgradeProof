"use client";

import React from "react";
import { VerificationData, ScenarioType } from "../types";

interface InitializerGuardProps {
  verificationResult: VerificationData | null;
  activeScenario: ScenarioType;
}

export default function InitializerGuard({
  verificationResult,
  activeScenario
}: InitializerGuardProps) {
  const isDefaultUnsafe = activeScenario === "UNSAFE";

  const initData = verificationResult?.initializers || {
    is_safe: !isDefaultUnsafe,
    has_initializer: !isDefaultUnsafe,
    constructor_guarded: !isDefaultUnsafe,
    reinitializer_version: 2,
    issues: isDefaultUnsafe
      ? ["Constructor missing _disableInitializers() call! Unprotected logic implementation vulnerability."]
      : []
  };

  const accessData = verificationResult?.access_control || {
    is_safe: !isDefaultUnsafe,
    dropped_protection: isDefaultUnsafe
      ? [{ function: "setYieldRate", previous_modifier: "onlyOwner", issue: "Modifier 'onlyOwner' dropped in V2 setter!" }]
      : [],
    protected_functions: !isDefaultUnsafe
      ? [
          { function: "reinitializeV2", modifier: "onlyOwner" },
          { function: "setYieldRate", modifier: "onlyOwner" }
        ]
      : []
  };

  const overallSafe = initData.is_safe && accessData.is_safe;

  return (
    <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-bold text-slate-100">Initializer & Access Control Security Inspector</h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                overallSafe
                  ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                  : "bg-rose-500/20 text-rose-400 border-rose-500/30"
              }`}
            >
              {overallSafe ? "Initializers & Modifiers Locked" : "Critical Security Flaws Found"}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Verifies OpenZeppelin `reinitializer(v)` modifiers, constructor `_disableInitializers()` state locks, and access control modifier preservation.
          </p>
        </div>
      </div>

      {/* 2-Column Audit Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Initializer & Constructor Status */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-200 flex items-center justify-between">
            <span>Initializer & Constructor State Lock</span>
            <span className="text-xs font-mono text-cyan-400">OpenZeppelin Standard</span>
          </h3>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs">
              <span className="text-slate-300 font-semibold">Constructor `_disableInitializers()`</span>
              {initData.constructor_guarded ? (
                <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold">
                  ✓ Guarded
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30 font-bold">
                  ✕ Unprotected
                </span>
              )}
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs">
              <span className="text-slate-300 font-semibold">V2 Initializer / Reinitializer Guard</span>
              {initData.has_initializer ? (
                <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold">
                  {initData.reinitializer_version
                    ? `reinitializer(${initData.reinitializer_version}) Present`
                    : "Initializer Guarded"}
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30 font-bold">
                  Missing Modifier
                </span>
              )}
            </div>
          </div>

          {initData.issues.length > 0 && (
            <div className="p-3.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs space-y-1">
              <span className="font-bold block">⚠️ Vulnerability Alert:</span>
              {initData.issues.map((iss, i) => (
                <p key={i}>• {iss}</p>
              ))}
            </div>
          )}
        </div>

        {/* Access Control Modifier Persistence */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-200 flex items-center justify-between">
            <span>Access Control & Privilege Audit</span>
            <span className="text-xs font-mono text-cyan-400">Modifier Diffing</span>
          </h3>

          <div className="space-y-2 text-xs font-mono">
            {accessData.dropped_protection.map((drop, i) => (
              <div key={`drop-${i}`} className="p-3.5 rounded-xl bg-rose-950/50 border border-rose-500/60 text-rose-200 space-y-1">
                <div className="flex items-center justify-between font-bold">
                  <span>{drop.function}</span>
                  <span className="px-2 py-0.5 rounded bg-rose-500 text-white text-[10px]">
                    ACCESS VIOLATION
                  </span>
                </div>
                <p className="text-[11px] text-rose-300">{drop.issue}</p>
              </div>
            ))}

            {(accessData.protected_functions || []).map((pf, i) => (
              <div
                key={`prot-${i}`}
                className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/40 text-emerald-200 flex items-center justify-between"
              >
                <span>{pf.function} → protected by {pf.modifier}</span>
                <span className="text-emerald-400 font-bold">✓ Intact</span>
              </div>
            ))}

            {accessData.is_safe && (!accessData.protected_functions || accessData.protected_functions.length === 0) && (
              <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/40 text-emerald-200 flex items-center justify-between">
                <span>No dropped access-control modifiers detected</span>
                <span className="text-emerald-400 font-bold">✓ Intact</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
