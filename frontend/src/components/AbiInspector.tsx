"use client";

import React, { useState } from "react";
import { ABIItem, ScenarioType } from "../types";
import { ethers } from "ethers";

interface AbiInspectorProps {
  v1Abi: ABIItem[];
  v2Abi: ABIItem[];
  activeScenario: ScenarioType;
}

export default function AbiInspector({
  v1Abi,
  v2Abi,
  activeScenario
}: AbiInspectorProps) {
  const [customFunctionSig, setCustomFunctionSig] = useState("transfer(address,uint256)");
  const [calculatedSelector, setCalculatedSelector] = useState("0xa9059cbb");

  const handleCalculateSelector = (sig: string) => {
    setCustomFunctionSig(sig);
    try {
      if (!sig.trim()) return;
      const hash = ethers.keccak256(ethers.toUtf8Bytes(sig.trim()));
      setCalculatedSelector(hash.substring(0, 10));
    } catch (e) {
      setCalculatedSelector("Invalid Signature Syntax");
    }
  };

  const isUnsafe = activeScenario === "UNSAFE";

  return (
    <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-bold text-slate-100">4-Byte Function Selector & Interface Inspector</h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                !isUnsafe
                  ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                  : "bg-rose-500/20 text-rose-400 border-rose-500/30"
              }`}
            >
              {!isUnsafe ? "100% Backwards Compatible" : "3 Breaking Function Drops"}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Audits public & external function selectors to prevent broken dApp interface calls and unexpected reverts after proxy upgrades.
          </p>
        </div>
      </div>

      {/* Interactive 4-Byte Calculator Widget */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-300 flex items-center space-x-2">
            <span className="text-cyan-400">⚡ Keccak-256 4-Byte Selector Calculator</span>
          </span>
          <span className="text-[10px] text-slate-500">Live Ethers.js Keccak Engine</span>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <input
            type="text"
            value={customFunctionSig}
            onChange={(e) => handleCalculateSelector(e.target.value)}
            placeholder="e.g. swapExactTokensForTokens(uint256,uint256,address[],address,uint256)"
            className="w-full bg-slate-950 border border-slate-700 text-slate-200 font-mono text-xs rounded-xl px-3.5 py-2.5 outline-none focus:border-cyan-400 transition-all"
          />
          <div className="w-full sm:w-auto bg-cyan-950/60 border border-cyan-500/40 rounded-xl px-4 py-2.5 font-mono text-xs text-cyan-300 font-bold flex items-center justify-between space-x-3">
            <span className="text-[10px] text-slate-400 uppercase">Selector:</span>
            <span>{calculatedSelector}</span>
          </div>
        </div>
      </div>

      {/* ABI Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* V1 Functions */}
        <div className="space-y-3">
          <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-xl px-4 py-2.5">
            <span className="text-xs font-bold text-slate-200">V1 Implementation Interface</span>
            <span className="text-[10px] text-slate-400 font-mono">5 Selectors</span>
          </div>

          <div className="space-y-2 font-mono text-xs">
            {v1Abi.map((fn, idx) => (
              <div key={idx} className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
                <div>
                  <span className="text-cyan-400 font-bold">{fn.name}</span>
                  <span className="text-slate-400">{`(${fn.inputs.map((i) => i.type).join(",")})`}</span>
                </div>
                <span className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-bold">
                  {fn.selector || "0x" + idx + "ab12cd"}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* V2 Interface Diff */}
        <div className="space-y-3">
          <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-xl px-4 py-2.5">
            <span className="text-xs font-bold text-slate-200">Target V2 Interface Diffs</span>
            <span className="text-[10px] text-emerald-400 font-mono">
              {!isUnsafe ? "+2 New Selectors" : "-3 Dropped Selectors"}
            </span>
          </div>

          <div className="space-y-2 font-mono text-xs">
            {!isUnsafe ? (
              v2Abi.map((fn, idx) => {
                const isNew = fn.name === "reinitializeV2" || fn.name === "setYieldRate";
                return (
                  <div
                    key={idx}
                    className={`rounded-xl p-3.5 flex items-center justify-between border ${
                      isNew ? "bg-emerald-950/30 border-emerald-500/60 text-emerald-200" : "bg-slate-900/80 border-slate-800 text-slate-300"
                    }`}
                  >
                    <div>
                      <span className="font-bold">{fn.name}</span>
                      <span className="text-slate-400">{`(${fn.inputs.map((i) => i.type).join(",")})`}</span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px]">
                        {fn.selector || "0x" + idx + "ef91ab"}
                      </span>
                      {isNew ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/40">
                          NEW ADDED
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]">
                          PRESERVED
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="space-y-2">
                <div className="bg-rose-950/40 border border-rose-500/70 rounded-xl p-3.5 flex items-center justify-between text-rose-200">
                  <div>
                    <span className="font-bold text-white">deposit()</span>
                    <span className="text-rose-400 text-[11px] block">[0xd0e30db0]</span>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-rose-500 text-white text-[10px] font-extrabold uppercase">
                    DROPPED (BREAKING CHANGE)
                  </span>
                </div>

                <div className="bg-rose-950/40 border border-rose-500/70 rounded-xl p-3.5 flex items-center justify-between text-rose-200">
                  <div>
                    <span className="font-bold text-white">withdraw(uint256)</span>
                    <span className="text-rose-400 text-[11px] block">[0x2e1a7d4d]</span>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-rose-500 text-white text-[10px] font-extrabold uppercase">
                    DROPPED (BREAKING CHANGE)
                  </span>
                </div>

                <div className="bg-rose-950/40 border border-rose-500/70 rounded-xl p-3.5 flex items-center justify-between text-rose-200">
                  <div>
                    <span className="font-bold text-white">totalVaultDeposits()</span>
                    <span className="text-rose-400 text-[11px] block">[0x6f91ac86]</span>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-rose-500 text-white text-[10px] font-extrabold uppercase">
                    DROPPED (BREAKING CHANGE)
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
