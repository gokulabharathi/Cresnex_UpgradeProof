"use client";

import React from "react";

interface MetaMaskInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MetaMaskInstallModal({ isOpen, onClose }: MetaMaskInstallModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md rounded-2xl bg-[#0d121f] border border-slate-800 p-6 shadow-2xl space-y-5">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors p-1"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Modal Header */}
        <div className="flex items-center space-x-3">
          <div className="h-12 w-12 rounded-xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center shadow-lg shadow-orange-500/5">
            <svg className="w-7 h-7 text-orange-400" viewBox="0 0 24 24" fill="currentColor">
              <path d="M21.1 2.3l-8.6 6.4 1.6-3.8-8.8-2.6L2.9 8.7l1.6 3.8-2.2 4.9 3.5 1.5 2.5 4.3 4.2-2.1 4.2 2.1 2.5-4.3 3.5-1.5-2.2-4.9 1.6-3.8-8.8 2.6 1.6 3.8-8.6-6.4 10.5-1.1 10.5 1.1z" />
            </svg>
          </div>
          <div>
            <h3 className="text-base font-extrabold text-white">MetaMask Not Detected</h3>
            <p className="text-xs text-slate-400">Web3 wallet required for testing & verification</p>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-3 text-xs text-slate-300">
          <p>
            To connect to the <strong>Cresnex UpgradeProof</strong> platform and execute smart contract proxy
            verification on <strong>Sepolia Testnet</strong>, you need the MetaMask browser extension.
          </p>
          <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3 space-y-1.5 text-slate-400 font-mono text-[11px]">
            <div className="flex items-center space-x-2 text-cyan-400 font-bold">
              <span>✓ Supported Networks:</span>
            </div>
            <div>• Ethereum Sepolia Testnet (Chain ID: 11155111)</div>
            <div>• Ethereum Mainnet, Arbitrum One, Base</div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-3 pt-2">
          <a
            href="https://metamask.io/download/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-xs text-center shadow-lg shadow-orange-500/20 transition-all flex items-center justify-center space-x-2"
          >
            <span>Install MetaMask</span>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
