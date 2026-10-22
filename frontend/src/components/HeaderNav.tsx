"use client";

import React, { useState, useRef, useEffect } from "react";
import { useWeb3, SUPPORTED_NETWORKS, TARGET_TESTNET_CHAIN_ID } from "../context/Web3Context";
import MetaMaskInstallModal from "./MetaMaskInstallModal";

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
  onOpenDocs,
}: HeaderNavProps) {
  const {
    account,
    chainId,
    balance,
    isConnected,
    isConnecting,
    hasMetaMask,
    isCorrectNetwork,
    currentNetworkName,
    error,
    connectWallet,
    disconnectWallet,
    switchToSepolia,
    switchNetwork,
    clearError,
  } = useWeb3();

  const [isNetworkOpen, setIsNetworkOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const networkDropdownRef = useRef<HTMLDivElement>(null);
  const accountDropdownRef = useRef<HTMLDivElement>(null);

  const networks = [
    { id: "Sepolia Testnet", chainId: 11155111, shortLabel: "Sepolia", icon: "💎", badge: "Testnet" },
    { id: "Ethereum Mainnet", chainId: 1, shortLabel: "Ethereum", icon: "🌐", badge: "Mainnet" },
    { id: "Arbitrum One", chainId: 42161, shortLabel: "Arbitrum", icon: "⚡", badge: "L2" },
    { id: "Base Mainnet", chainId: 8453, shortLabel: "Base", icon: "🔵", badge: "L2" },
  ];

  // Keep selectedNetwork in sync with chainId if connected
  useEffect(() => {
    if (isConnected && chainId) {
      const match = networks.find((n) => n.chainId === chainId);
      if (match) {
        setSelectedNetwork(match.id);
      } else {
        setSelectedNetwork(`Chain ${chainId}`);
      }
    }
  }, [isConnected, chainId, setSelectedNetwork]);

  const navLinks = [
    { id: "home", label: "Home", action: () => setActiveTab("home") },
    { id: "upgrade", label: "Upgrade", action: () => setActiveTab("upgrade") },
    { id: "dashboard", label: "Dashboard", action: () => setActiveTab("dashboard") },
    { id: "contracts", label: "Contracts", action: () => { setActiveTab("contracts"); onOpenExplorer(); } },
    { id: "governance", label: "Governance", action: () => setActiveTab("governance") },
    { id: "documentation", label: "Documentation", action: () => { setActiveTab("documentation"); onOpenDocs(); } },
  ];

  // Close dropdowns on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (networkDropdownRef.current && !networkDropdownRef.current.contains(event.target as Node)) {
        setIsNetworkOpen(false);
      }
      if (accountDropdownRef.current && !accountDropdownRef.current.contains(event.target as Node)) {
        setIsAccountOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleConnectClick = async () => {
    if (!hasMetaMask) {
      setShowInstallModal(true);
      return;
    }
    await connectWallet();
  };

  const handleCopyAddress = () => {
    if (!account) return;
    navigator.clipboard.writeText(account);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSelectNetwork = async (net: typeof networks[0]) => {
    setSelectedNetwork(net.id);
    setIsNetworkOpen(false);
    if (isConnected) {
      await switchNetwork(net.chainId);
    }
  };

  // Truncate address
  const truncatedAddress = account
    ? `${account.substring(0, 6)}...${account.substring(account.length - 4)}`
    : "";

  return (
    <>
      <header className="border-b border-slate-800/80 bg-[#090d16]/90 backdrop-blur-xl sticky top-0 z-40 px-4 md:px-8 py-3 flex items-center justify-between">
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
        <div className="flex items-center space-x-2.5">
          {/* Backend Online status dot */}
          <div className="hidden lg:flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-[#0b0f19] border border-slate-800 text-[11px] font-medium text-slate-300">
            <span
              className={`h-2 w-2 rounded-full ${
                backendOnline
                  ? "bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                  : "bg-amber-400"
              }`}
            ></span>
            <span>{backendOnline ? "API Online" : "Demo Simulation"}</span>
          </div>

          {/* Network Selector / Validation Status */}
          <div className="relative" ref={networkDropdownRef}>
            <button
              type="button"
              onClick={() => setIsNetworkOpen(!isNetworkOpen)}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all shadow-sm ${
                isConnected && !isCorrectNetwork
                  ? "bg-rose-950/40 border-rose-500/50 text-rose-300 hover:border-rose-400"
                  : isConnected && isCorrectNetwork
                  ? "bg-emerald-950/30 border-emerald-500/40 text-emerald-300 hover:border-emerald-400"
                  : "bg-[#0b0f19] border-slate-800 text-slate-200 hover:border-slate-700"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isConnected && !isCorrectNetwork
                    ? "bg-rose-400 animate-ping"
                    : isConnected && isCorrectNetwork
                    ? "bg-emerald-400"
                    : "bg-blue-400"
                }`}
              ></span>
              <span className="hidden sm:inline">
                {isConnected
                  ? isCorrectNetwork
                    ? "Sepolia (Valid)"
                    : `Wrong Net (${currentNetworkName.slice(0, 8)})`
                  : selectedNetwork.split(" ")[0]}
              </span>
              <span className="sm:hidden">
                {isConnected ? (isCorrectNetwork ? "Sepolia" : "Wrong Net") : "Network"}
              </span>
              <svg
                className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isNetworkOpen ? "rotate-180" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {/* Network Dropdown */}
            {isNetworkOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl bg-[#0b0f19] border border-slate-800 shadow-2xl p-1.5 z-50 space-y-1 backdrop-blur-xl animate-fadeIn">
                <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                  <span>Select Network</span>
                  <span className="text-[9px] text-emerald-400 font-normal">Target: Sepolia</span>
                </div>
                {networks.map((net) => {
                  const isCurrent = isConnected
                    ? chainId === net.chainId
                    : selectedNetwork.includes(net.shortLabel);
                  const isTarget = net.chainId === TARGET_TESTNET_CHAIN_ID;

                  return (
                    <button
                      key={net.id}
                      type="button"
                      onClick={() => handleSelectNetwork(net)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                        isCurrent
                          ? "bg-blue-600/20 text-blue-300 border border-blue-500/30"
                          : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        <span>{net.icon}</span>
                        <div className="text-left">
                          <div className="flex items-center space-x-1.5">
                            <span>{net.shortLabel}</span>
                            {isTarget && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                                Recommended
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-500 font-mono">ID: {net.chainId}</span>
                        </div>
                      </div>
                      {isCurrent && <span className="text-blue-400 font-bold">✓</span>}
                    </button>
                  );
                })}

                {/* If connected to wrong network, offer quick switch */}
                {isConnected && !isCorrectNetwork && (
                  <div className="pt-1 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={async () => {
                        setIsNetworkOpen(false);
                        await switchToSepolia();
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 transition-all text-center flex items-center justify-center space-x-1.5"
                    >
                      <span>⚡ Switch to Sepolia</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Wallet Connection Button / Account Dropdown */}
          <div className="relative" ref={accountDropdownRef}>
            {isConnected ? (
              <button
                type="button"
                onClick={() => setIsAccountOpen(!isAccountOpen)}
                className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-md ${
                  isCorrectNetwork
                    ? "bg-gradient-to-r from-blue-900/30 via-slate-900 to-indigo-950/40 border-blue-500/40 text-blue-200 hover:border-blue-400"
                    : "bg-amber-950/30 border-amber-500/40 text-amber-200 hover:border-amber-400"
                }`}
              >
                {/* Identicon Avatar */}
                <div className="h-5 w-5 rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-cyan-400 p-0.5">
                  <div className="h-full w-full bg-[#0b0f19] rounded-full flex items-center justify-center text-[10px]">
                    🦊
                  </div>
                </div>

                <div className="flex flex-col text-left leading-tight">
                  <span className="font-mono text-xs">{truncatedAddress}</span>
                  {balance && (
                    <span className="text-[10px] text-slate-400 font-medium">
                      {balance} ETH
                    </span>
                  )}
                </div>

                <svg
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isAccountOpen ? "rotate-180" : ""}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConnectClick}
                disabled={isConnecting}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-xs shadow-md shadow-orange-500/20 transition-all flex items-center space-x-1.5 disabled:opacity-50"
              >
                {isConnecting ? (
                  <>
                    <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                    </svg>
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 text-orange-100" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M21.1 2.3l-8.6 6.4 1.6-3.8-8.8-2.6L2.9 8.7l1.6 3.8-2.2 4.9 3.5 1.5 2.5 4.3 4.2-2.1 4.2 2.1 2.5-4.3 3.5-1.5-2.2-4.9 1.6-3.8-8.8 2.6 1.6 3.8-8.6-6.4 10.5-1.1 10.5 1.1z" />
                    </svg>
                    <span>Connect MetaMask</span>
                  </>
                )}
              </button>
            )}

            {/* Connected Account Details Popover */}
            {isAccountOpen && isConnected && (
              <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-[#0d121f] border border-slate-800 shadow-2xl p-4 z-50 space-y-3.5 font-sans animate-fadeIn">
                {/* Account Card Header */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div className="flex items-center space-x-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
                    <span className="text-[11px] font-bold text-slate-300">Connected Account</span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 font-mono">
                    MetaMask
                  </span>
                </div>

                {/* Address & Copy */}
                <div className="bg-slate-900/80 rounded-xl p-2.5 border border-slate-800/80">
                  <div className="text-[10px] text-slate-400 uppercase font-semibold mb-1">Wallet Address</div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-blue-300 break-all select-all">
                      {account}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyAddress}
                      className="ml-2 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors shrink-0"
                      title="Copy Address"
                    >
                      {copied ? (
                        <span className="text-emerald-400 text-xs font-bold">✓</span>
                      ) : (
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {/* Balance & Network Row */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-900/60 rounded-xl p-2.5 border border-slate-800/60">
                    <span className="text-[10px] text-slate-400 block mb-0.5 font-medium">Balance</span>
                    <span className="font-bold text-white font-mono">{balance ? `${balance} ETH` : "0.00 ETH"}</span>
                  </div>
                  <div className="bg-slate-900/60 rounded-xl p-2.5 border border-slate-800/60">
                    <span className="text-[10px] text-slate-400 block mb-0.5 font-medium">Network Validation</span>
                    <span
                      className={`text-[11px] font-bold block ${
                        isCorrectNetwork ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {isCorrectNetwork ? "✓ Valid (Sepolia)" : "⚠️ Wrong Network"}
                    </span>
                  </div>
                </div>

                {/* If on wrong network, offer switch button */}
                {!isCorrectNetwork && (
                  <button
                    type="button"
                    onClick={async () => {
                      await switchToSepolia();
                      setIsAccountOpen(false);
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold text-xs transition-all shadow-md shadow-emerald-500/20 flex items-center justify-center space-x-1.5"
                  >
                    <span>Switch to Sepolia (11155111)</span>
                  </button>
                )}

                {/* Action Links */}
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <a
                    href={`https://sepolia.etherscan.io/address/${account}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:text-blue-300 transition-colors flex items-center space-x-1 font-semibold text-[11px]"
                  >
                    <span>View on Sepolia Etherscan</span>
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      disconnectWallet();
                      setIsAccountOpen(false);
                    }}
                    className="text-rose-400 hover:text-rose-300 text-[11px] font-semibold transition-colors"
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Global Error Banner if wallet error */}
      {error && (
        <div className="bg-rose-950/80 border-b border-rose-500/40 px-4 py-2 text-xs text-rose-300 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span>⚠️ {error}</span>
          </div>
          <button
            type="button"
            onClick={clearError}
            className="text-rose-400 hover:text-rose-100 font-bold ml-4"
          >
            ✕
          </button>
        </div>
      )}

      {/* MetaMask Install Modal */}
      <MetaMaskInstallModal isOpen={showInstallModal} onClose={() => setShowInstallModal(false)} />
    </>
  );
}
