"use client";

import React, { useState } from "react";
import { ScenarioType } from "../types";

interface NavbarProps {
  activeScenario: ScenarioType;
  setActiveScenario: (s: ScenarioType) => void;
  onOpenCustomCodeModal: () => void;
  onOpenReportModal: () => void;
  backendOnline: boolean;
  selectedNetwork: string;
  setSelectedNetwork: (n: string) => void;
}

export default function Navbar({
  activeScenario,
  setActiveScenario,
  onOpenCustomCodeModal,
  onOpenReportModal,
  backendOnline,
  selectedNetwork,
  setSelectedNetwork
}: NavbarProps) {
  const [walletConnected, setWalletConnected] = useState(false);
  const [activeAccount, setActiveAccount] = useState("0x8b32A2981329C1E19d7d4F0c13f640e340F5E890");
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);

  const mockAccounts = [
    { name: "Signer #1 (Deployer)", addr: "0x8b32A2981329C1E19d7d4F0c13f640e340F5E890", role: "Multi-Sig Owner" },
    { name: "Signer #2 (Auditor)", addr: "0x3F17b3C5e378A6d2460621A5cE4122d640f098F2", role: "Security Board" },
    { name: "Signer #3 (Timelock)", addr: "0x9A88fD71e54911dC023bA45508a8E9e3402431E4", role: "Timelock Admin" }
  ];

  return (
    <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-50 px-4 md:px-8 py-3.5 flex flex-col md:flex-row items-center justify-between gap-4">
      {/* Brand & Status */}
      <div className="flex items-center space-x-3 w-full md:w-auto justify-between md:justify-start">
        <div className="flex items-center space-x-3">
          <div className="relative group">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 via-cyan-400 to-indigo-600 rounded-xl blur opacity-60 group-hover:opacity-100 transition duration-500"></div>
            <div className="relative h-10 w-10 rounded-xl bg-[#090d16] border border-blue-500/40 flex items-center justify-center text-blue-400 font-extrabold text-xl shadow-lg">
              <svg className="w-6 h-6 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
          </div>

          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg md:text-xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-cyan-300 bg-clip-text text-transparent">
                CRESNEX UPGRADEPROOF
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/30">
                v1.0
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Proxy Upgrade Safety Verification Engine & Timelock Governance Gate
            </p>
          </div>
        </div>

        {/* Backend Online Pill */}
        <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-slate-900/90 border border-slate-800 text-[11px] font-medium text-slate-300">
          <span className={`h-2 w-2 rounded-full ${backendOnline ? "bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" : "bg-amber-400"}`}></span>
          <span>{backendOnline ? "API Engine: Online (FastAPI)" : "API: Demo Simulation"}</span>
        </div>
      </div>

      {/* Control Buttons & Wallet Connect */}
      <div className="flex flex-wrap items-center justify-end gap-2.5 w-full md:w-auto">
        {/* Network Switcher */}
        <div className="relative">
          <select
            value={selectedNetwork}
            onChange={(e) => setSelectedNetwork(e.target.value)}
            className="bg-slate-900 border border-slate-800 text-slate-200 text-xs font-semibold rounded-xl px-3 py-2 outline-none focus:border-blue-500 transition-all cursor-pointer"
          >
            <option value="Ethereum Mainnet">🌐 Ethereum Mainnet</option>
            <option value="Arbitrum One">⚡ Arbitrum One</option>
            <option value="Base Mainnet">🔵 Base Mainnet</option>
            <option value="Anvil Localhost">🛠️ Anvil Localhost (31337)</option>
          </select>
        </div>

        {/* Preset Selector */}
        <div className="flex items-center p-1 bg-slate-900/90 border border-slate-800 rounded-xl space-x-1">
          <button
            type="button"
            onClick={() => setActiveScenario("SAFE")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeScenario === "SAFE"
                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            ✓ Safe V1→V2
          </button>
          <button
            type="button"
            onClick={() => setActiveScenario("UNSAFE")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeScenario === "UNSAFE"
                ? "bg-rose-500/20 text-rose-400 border border-rose-500/40 shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            ⚠️ Vulnerable V1→V2
          </button>
        </div>

        {/* Custom Code Modal Trigger */}
        <button
          type="button"
          onClick={onOpenCustomCodeModal}
          className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-400 text-xs font-bold transition-all flex items-center space-x-1.5"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
          </svg>
          <span>Custom Solidity</span>
        </button>

        {/* Audit Certificate Trigger */}
        <button
          type="button"
          onClick={onOpenReportModal}
          className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-emerald-400 text-xs font-bold transition-all flex items-center space-x-1.5"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span>Audit Report</span>
        </button>

        {/* Connect Wallet */}
        <div className="relative">
          {walletConnected ? (
            <button
              type="button"
              onClick={() => setShowAccountDropdown(!showAccountDropdown)}
              className="px-3.5 py-2 rounded-xl bg-blue-600/20 border border-blue-500/50 text-blue-300 font-mono text-xs font-bold transition-all flex items-center space-x-2 shadow-md shadow-blue-500/10"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping"></span>
              <span>{`${activeAccount.substring(0, 6)}...${activeAccount.substring(38)}`}</span>
              <svg className="w-3.5 h-3.5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setWalletConnected(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-blue-600/20 transition-all flex items-center space-x-1.5"
            >
              <svg className="w-4 h-4 text-cyan-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <span>Connect Wallet</span>
            </button>
          )}

          {/* Account Dropdown */}
          {showAccountDropdown && (
            <div className="absolute right-0 mt-2 w-64 rounded-xl bg-slate-900 border border-slate-800 shadow-2xl p-2 z-50 font-sans space-y-1">
              <div className="px-3 py-1.5 text-[10px] uppercase tracking-wider font-bold text-slate-400 border-b border-slate-800">
                Switch Multi-Sig Role
              </div>
              {mockAccounts.map((acc, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setActiveAccount(acc.addr);
                    setShowAccountDropdown(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs flex flex-col transition-all ${
                    activeAccount === acc.addr
                      ? "bg-blue-600/20 border border-blue-500/40 text-blue-300"
                      : "hover:bg-slate-800 text-slate-300"
                  }`}
                >
                  <span className="font-bold text-white">{acc.name}</span>
                  <span className="text-[10px] text-slate-400 font-mono">{acc.addr.substring(0, 10)}...</span>
                </button>
              ))}
              <div className="pt-1 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setWalletConnected(false);
                    setShowAccountDropdown(false);
                  }}
                  className="w-full px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-400 hover:bg-rose-500/10 transition-all text-left"
                >
                  Disconnect Wallet
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
