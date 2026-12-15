"use client";

import React, { useState } from "react";

interface ExplorerContract {
  name: string;
  proxy: string;
  implV1: string;
  implV2: string;
  type: string;
  network: string;
  status: string;
}

interface ContractExplorerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectContract: (contract: { proxy: string; v1: string; v2: string; network: string }) => void;
}

export default function ContractExplorerModal({
  isOpen,
  onClose,
  onSelectContract
}: ContractExplorerModalProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const contractsList: ExplorerContract[] = [
    {
      name: "CresnexVault Proxy",
      proxy: "0x71C7656A2ab8912eF01231a4091A8095C233410",
      implV1: "0x8b32A2981329C1E19d7d4F0c13f640e340F5E890",
      implV2: "0x3F17b3C5e378A6d2460621A5cE4122d640f098F2",
      type: "ERC1967Proxy",
      network: "Sepolia Testnet",
      status: "Verified Safe"
    },
    {
      name: "UpgradeGate Governance",
      proxy: "0x9A88fD71e54911dC023bA45508a8E9e3402431E4",
      implV1: "0x1111222233334444555566667777888899990000",
      implV2: "0x2222333344445555666677778888999900001111",
      type: "TransparentUpgradeableProxy",
      network: "Ethereum Mainnet",
      status: "Verified Safe"
    },
    {
      name: "TimelockManager Gate",
      proxy: "0x5566778899001122334455667788990011223344",
      implV1: "0xabc123def456abc123def456abc123def456abc1",
      implV2: "0xdef456abc123def456abc123def456abc123def4",
      type: "Custom UpgradeGate",
      network: "Arbitrum One",
      status: "Verification Pending"
    }
  ];

  if (!isOpen) return null;

  const filteredContracts = contractsList.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.proxy.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="bg-[#0b0f19] border border-slate-800 rounded-2xl max-w-3xl w-full p-6 space-y-5 shadow-2xl relative">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <div>
              <h3 className="font-extrabold text-lg text-slate-100">
                Contract Explorer
              </h3>
              <p className="text-xs text-slate-400">
                Explore registered proxy contracts, implementations, and upgrade manifests.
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

        {/* Search Input */}
        <div className="relative">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by contract name or proxy address..."
            className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-200 outline-none focus:border-blue-500 transition-all pl-10"
          />
          <svg className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

        {/* List */}
        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
          {filteredContracts.map((contract, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-blue-500/50 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-sm text-slate-100">{contract.name}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/30">
                    {contract.type}
                  </span>
                </div>
                <p className="text-xs font-mono text-slate-400">
                  Proxy: <span className="text-blue-300">{contract.proxy}</span>
                </p>
                <div className="flex items-center space-x-3 text-[11px] text-slate-400 pt-1">
                  <span>Network: {contract.network}</span>
                  <span>•</span>
                  <span className="text-emerald-400 font-semibold">{contract.status}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSelectContract({
                    proxy: contract.proxy,
                    v1: contract.implV1,
                    v2: contract.implV2,
                    network: contract.network
                  });
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition-all shrink-0"
              >
                Analyze Contract →
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
