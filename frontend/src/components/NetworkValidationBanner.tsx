"use client";

import React, { useState } from "react";
import { useWeb3 } from "../context/Web3Context";

export default function NetworkValidationBanner() {
  const { isConnected, isCorrectNetwork, currentNetworkName, switchToSepolia, chainId } = useWeb3();
  const [isSwitching, setIsSwitching] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  // If not connected, or already on correct network (Sepolia), or dismissed, don't show
  if (!isConnected || isCorrectNetwork || isDismissed) {
    return null;
  }

  const handleSwitch = async () => {
    setIsSwitching(true);
    try {
      await switchToSepolia();
    } finally {
      setIsSwitching(false);
    }
  };

  return (
    <div className="bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-rose-500/20 border-b border-amber-500/40 px-4 py-2.5 backdrop-blur-md">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2.5 text-amber-200">
          <div className="h-6 w-6 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 font-bold shrink-0">
            ⚠️
          </div>
          <div>
            <span className="font-bold text-amber-300">Invalid Network Detected: </span>
            <span>
              MetaMask is currently connected to <strong>{currentNetworkName}</strong> (Chain ID:{" "}
              {chainId ?? "Unknown"}). Cresnex UpgradeProof testing is configured for{" "}
              <strong className="text-emerald-300">Sepolia Testnet (Chain ID: 11155111)</strong>.
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            type="button"
            onClick={handleSwitch}
            disabled={isSwitching}
            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold text-xs shadow-md shadow-emerald-500/20 transition-all flex items-center space-x-1.5 disabled:opacity-50"
          >
            {isSwitching ? (
              <>
                <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                <span>Switching...</span>
              </>
            ) : (
              <>
                <span>Switch to Sepolia</span>
                <span className="text-[10px] bg-emerald-400/20 px-1.5 py-0.5 rounded border border-emerald-400/30">
                  11155111
                </span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setIsDismissed(true)}
            className="p-1 rounded-lg text-amber-400 hover:text-amber-200 hover:bg-amber-500/10 transition-colors"
            title="Dismiss warning"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
