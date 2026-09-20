"use client";

import React, { useState, useRef, useEffect } from "react";

interface HeaderNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  selectedNetwork: string;
  setSelectedNetwork: (net: string) => void;
  backendOnline: boolean;
  onOpenExplorer: () => void;
  onOpenDocs: () => void;
}

export default function HeaderNav({
  activeTab,
  setActiveTab,
  selectedNetwork,
  setSelectedNetwork,
  backendOnline,
  onOpenExplorer,
  onOpenDocs
}: HeaderNavProps) {
  const [walletAddress] = useState("0xA3...7F2D");
  const [isNetworkOpen, setIsNetworkOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const networks = [
    { id: "Sepolia Testnet", shortLabel: "Sepolia", icon: "💎", color: "text-emerald-400" },
    { id: "Ethereum Mainnet", shortLabel: "Ethereum", icon: "🌐", color: "text-blue-400" },
    { id: "Arbitrum One", shortLabel: "Arbitrum", icon: "⚡", color: "text-cyan-400" },
    { id: "Base Mainnet", shortLabel: "Base", icon: "🔵", color: "text-indigo-400" }
  ];

  const activeNetworkObj = networks.find((n) => n.id === selectedNetwork) || networks[0];

  const navLinks = [
    { id: "home", label: "Home", action: () => setActiveTab("home") },
    { id: "upgrade", label: "Upgrade", action: () => setActiveTab("upgrade") },
    { id: "dashboard", label: "Dashboard", action: () => setActiveTab("dashboard") },
    { id: "contracts", label: "Contracts", action: () => { setActiveTab("contracts"); onOpenExplorer(); } },
    { id: "governance", label: "Governance", action: () => setActiveTab("governance") },
    { id: "documentation", label: "Documentation", action: () => { setActiveTab("documentation"); onOpenDocs(); } }
  ];

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsNetworkOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="border-b border-slate-800/80 bg-[#090d16]/90 backdrop-blur-xl sticky top-0 z-50 px-6 py-3 flex items-center justify-between">
      {/* Brand Logo */}
      <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab("home")}>
        <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-400 p-0.5 shadow-md">
          <div className="h-full w-full bg-[#0b0f19] rounded-[6px] flex items-center justify-center">
            <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
        </div>
        <span className="font-extrabold text-slate-100 text-sm tracking-tight hidden sm:inline">
          Cresnex <span className="text-blue-400">UpgradeProof</span>
        </span>
      </div>

      {/* Center Nav Links */}
      <nav className="hidden md:flex items-center space-x-6 text-xs font-semibold">
        {navLinks.map((link) => {
          const isActive = activeTab === link.id;
          return (
            <button
              key={link.id}
              type="button"
              onClick={link.action}
              className={`transition-colors py-1 ${
                isActive
                  ? "text-blue-400 border-b-2 border-blue-500 font-bold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {link.label}
            </button>
          );
        })}
      </nav>

      {/* Right Controls */}
      <div className="flex items-center space-x-3">
        {/* Backend Online status dot */}
        <div className="hidden lg:flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-[#0b0f19] border border-slate-800 text-[11px] font-medium text-slate-300">
          <span className={`h-2 w-2 rounded-full ${backendOnline ? "bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" : "bg-amber-400"}`}></span>
          <span>{backendOnline ? "API Online" : "Demo Mode"}</span>
        </div>

        {/* Custom Dark Network Selector Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setIsNetworkOpen(!isNetworkOpen)}
            className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-[#0b0f19] border border-slate-800 text-xs font-semibold text-slate-200 hover:border-slate-700 transition-all shadow-sm"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
            <span>{activeNetworkObj.shortLabel}</span>
            <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isNetworkOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {/* Dark Glassmorphic Dropdown Popover */}
          {isNetworkOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-xl bg-[#0b0f19] border border-slate-800 shadow-2xl p-1.5 z-50 space-y-0.5 backdrop-blur-xl">
              <div className="px-2.5 py-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Select Network
              </div>
              {networks.map((net) => {
                const isSelected = net.id === selectedNetwork;
                return (
                  <button
                    key={net.id}
                    type="button"
                    onClick={() => {
                      setSelectedNetwork(net.id);
                      setIsNetworkOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                      isSelected
                        ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
                        : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <span>{net.icon}</span>
                      <span>{net.shortLabel}</span>
                    </div>
                    {isSelected && <span className="text-blue-400 font-bold">✓</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Wallet Badge */}
        <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-[#0b0f19] border border-slate-800 text-xs font-mono font-bold text-slate-200 shadow-sm">
          <div className="h-4 w-4 rounded-full bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400"></div>
          <span>{walletAddress}</span>
        </div>
      </div>
    </header>
  );
}
