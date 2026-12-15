"use client";

import React, { useState } from "react";
import { useWeb3 } from "../context/Web3Context";

import { ScenarioType } from "../types";

interface StartUpgradeFormProps {
  proxyAddress: string;
  setProxyAddress: (addr: string) => void;
  v1Address: string;
  setV1Address: (addr: string) => void;
  v2Address: string;
  setV2Address: (addr: string) => void;
  selectedNetwork: string;
  setSelectedNetwork: (net: string) => void;
  activeScenario: ScenarioType;
  onSelectScenario: (s: ScenarioType) => void;
  onOpenCustomCode: () => void;
  verifyOnchain: boolean;
  setVerifyOnchain: (v: boolean) => void;
  onAnalyze: () => void;
  isVerifying: boolean;
}

export default function StartUpgradeForm({
  proxyAddress,
  setProxyAddress,
  v1Address,
  setV1Address,
  v2Address,
  setV2Address,
  selectedNetwork,
  setSelectedNetwork,
  activeScenario,
  onSelectScenario,
  onOpenCustomCode,
  verifyOnchain,
  setVerifyOnchain,
  onAnalyze,
  isVerifying
}: StartUpgradeFormProps) {
  const { account, isConnected, isCorrectNetwork, currentNetworkName, switchToSepolia } = useWeb3();
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = (text: string, field: string) => {
    if (text) {
      navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1500);
    }
  };

  const handleLoadExample = () => {
    setProxyAddress("0x71C7656A2ab8912eF01231a4091A8095C233410");
    setV1Address("0x8b32A2981329C1E19d7d4F0c13f640e340F5E890");
    setV2Address("0x3F17b3C5e378A6d2460621A5cE4122d640f098F2");
  };

  return (
    <div id="start-upgrade-form" className="rounded-2xl bg-[#0b0f19]/90 border border-slate-800/90 p-6 space-y-6 shadow-xl relative backdrop-blur-md scroll-mt-24">
      {/* Card Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
            </svg>
          </div>
          <div>
            <h3 className="font-extrabold text-base text-slate-100">
              Start a New Upgrade
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Enter your contract details to analyze a proposed upgrade.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLoadExample}
          className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors flex items-center space-x-1"
        >
          <span>View Example</span>
          <span>→</span>
        </button>
      </div>

      {/* Form Grid 2x2 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Field 1: Proxy Contract Address */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300 flex justify-between">
            <span>Proxy Contract Address</span>
            {copiedField === "proxy" && <span className="text-[10px] text-emerald-400 font-normal">Copied!</span>}
          </label>
          <div className="relative">
            <input
              type="text"
              value={proxyAddress}
              onChange={(e) => setProxyAddress(e.target.value)}
              placeholder="0x..."
              className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 font-mono outline-none focus:border-blue-500 transition-all"
            />
            <button
              type="button"
              onClick={() => handleCopy(proxyAddress, "proxy")}
              className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Field 2: Current Implementation (V1) */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300 flex justify-between">
            <span>Current Implementation (V1)</span>
            {copiedField === "v1" && <span className="text-[10px] text-emerald-400 font-normal">Copied!</span>}
          </label>
          <div className="relative">
            <input
              type="text"
              value={v1Address}
              onChange={(e) => setV1Address(e.target.value)}
              placeholder="0x..."
              className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 font-mono outline-none focus:border-blue-500 transition-all"
            />
            <button
              type="button"
              onClick={() => handleCopy(v1Address, "v1")}
              className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Field 3: New Implementation (V2) */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300 flex justify-between">
            <span>New Implementation (V2)</span>
            {copiedField === "v2" && <span className="text-[10px] text-emerald-400 font-normal">Copied!</span>}
          </label>
          <div className="relative">
            <input
              type="text"
              value={v2Address}
              onChange={(e) => setV2Address(e.target.value)}
              placeholder="0x..."
              className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 font-mono outline-none focus:border-blue-500 transition-all"
            />
            <button
              type="button"
              onClick={() => handleCopy(v2Address, "v2")}
              className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Field 4: Network Selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300">
            Network
          </label>
          <div className="relative">
            <select
              value={selectedNetwork}
              onChange={(e) => setSelectedNetwork(e.target.value)}
              className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 outline-none focus:border-blue-500 transition-all cursor-pointer appearance-none"
            >
              <option value="Sepolia Testnet">💎 Sepolia Testnet</option>
              <option value="Ethereum Mainnet">🌐 Ethereum Mainnet</option>
              <option value="Arbitrum One">⚡ Arbitrum One</option>
              <option value="Base Mainnet">🔵 Base Mainnet</option>
            </select>
            <div className="absolute right-3 top-3 pointer-events-none text-slate-400">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
          {/* Web3 Network Validation Subtext */}
          {isConnected && (
            <div className="text-[11px] pt-1 flex items-center justify-between">
              {isCorrectNetwork ? (
                <span className="text-emerald-400 flex items-center space-x-1">
                  <span>✓</span>
                  <span>MetaMask synced to Sepolia (11155111)</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={switchToSepolia}
                  className="text-amber-400 hover:text-amber-300 font-semibold underline flex items-center space-x-1"
                >
                  <span>⚠️ MetaMask on {currentNetworkName}. Switch to Sepolia</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Contract Scenario & On-Chain Check Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#090d16] border border-slate-800/80">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-400">Implementation Source:</span>
          <button
            type="button"
            onClick={() => onSelectScenario("SAFE")}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
              activeScenario === "SAFE"
                ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                : "bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200"
            }`}
          >
            ✓ Safe Vault V1→V2
          </button>
          <button
            type="button"
            onClick={() => onSelectScenario("UNSAFE")}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
              activeScenario === "UNSAFE"
                ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                : "bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200"
            }`}
          >
            ⚠️ Vulnerable V1→V2
          </button>
          <button
            type="button"
            onClick={onOpenCustomCode}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
              activeScenario === "CUSTOM"
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40"
                : "bg-slate-900 text-cyan-400 border-slate-800 hover:border-cyan-500/40"
            }`}
          >
            Paste Custom Solidity
          </button>
        </div>

        <label className="flex items-center space-x-2 text-[11px] text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={verifyOnchain}
            onChange={(e) => setVerifyOnchain(e.target.checked)}
            className="h-3.5 w-3.5 rounded bg-slate-900 border-slate-700 text-blue-500 focus:ring-0"
          />
          <span>Verify ERC-1967 slot via RPC</span>
        </label>
      </div>

      {/* Primary Submit Button */}
      <button
        type="button"
        onClick={onAnalyze}
        disabled={isVerifying}
        className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold text-sm shadow-xl shadow-blue-600/30 transition-all flex items-center justify-center space-x-2 border border-blue-400/30 group"
      >
        {isVerifying ? (
          <>
            <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span>Analyzing 8-Point Security Matrix...</span>
          </>
        ) : (
          <>
            <span>Analyze Upgrade Security</span>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </>
        )}
      </button>
    </div>
  );
}
