"use client";

import React, { useState } from "react";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  backendOnline: boolean;
  apiUrl: string;
  verifyOnchain: boolean;
  onSaveSettings?: (settings: { apiUrl: string; verifyOnchain: boolean; timelockHours: number }) => void;
}

export default function SettingsModal({
  isOpen,
  onClose,
  backendOnline,
  apiUrl: initialApiUrl,
  verifyOnchain: initialVerifyOnchain,
  onSaveSettings
}: SettingsModalProps) {
  const [activeCategory, setActiveCategory] = useState<"NETWORK" | "SECURITY" | "GOVERNANCE" | "WEBHOOKS" | "APPEARANCE">("NETWORK");

  // State values for configurations
  const [rpcUrl, setRpcUrl] = useState("https://ethereum-sepolia-rpc.publicnode.com");
  const [backupRpcUrl, setBackupRpcUrl] = useState("https://rpc.sepolia.org");
  const [chainId, setChainId] = useState("11155111");
  const [confirmations, setConfirmations] = useState("2");

  const [apiUrl, setApiUrl] = useState(initialApiUrl);
  const [autoVerify, setAutoVerify] = useState(true);
  const [verifyOnchain, setVerifyOnchain] = useState(initialVerifyOnchain);
  const [fuzzRuns, setFuzzRuns] = useState("10000");
  const [strictGapCheck, setStrictGapCheck] = useState(true);
  const [pingStatus, setPingStatus] = useState<string | null>(null);

  const [timelockHours, setTimelockHours] = useState("48");
  const [quorum, setQuorum] = useState("2 of 3");
  const [emergencyGuardian, setEmergencyGuardian] = useState("0x8b32A2981329C1E19d7d4F0c13f640e340F5E890");

  const [discordWebhook, setDiscordWebhook] = useState("https://discord.com/api/webhooks/12345678/demo");
  const [ipfsProvider, setIpfsProvider] = useState("Pinata IPFS Gateway");

  const [codeTheme, setCodeTheme] = useState("Dark Sapphire");

  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isOpen) return null;

  const handleTestApi = async () => {
    setPingStatus("Checking...");
    try {
      const res = await fetch(`${apiUrl.replace(/\/$/, "")}/`);
      if (res.ok) {
        const data = await res.json();
        setPingStatus(`Connected (${data.service || "ONLINE"})`);
      } else {
        setPingStatus(`HTTP ${res.status}`);
      }
    } catch {
      setPingStatus("Unreachable");
    }
  };

  const handleSave = () => {
    const cleanedUrl = apiUrl.trim().replace(/\/$/, "") || "http://localhost:8000";
    const parsedHours = Math.max(1, parseInt(timelockHours, 10) || 48);
    try {
      localStorage.setItem(
        "cresnex_settings",
        JSON.stringify({ apiUrl: cleanedUrl, verifyOnchain, timelockHours: parsedHours })
      );
    } catch {
      // Ignore storage errors
    }
    onSaveSettings?.({ apiUrl: cleanedUrl, verifyOnchain, timelockHours: parsedHours });
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 900);
  };

  const categories = [
    { id: "NETWORK", label: "Network & RPC", icon: "🌐" },
    { id: "SECURITY", label: "Verification Engine", icon: "🛡️" },
    { id: "GOVERNANCE", label: "Timelock & Multi-Sig", icon: "🏛️" },
    { id: "WEBHOOKS", label: "Alerts & Webhooks", icon: "🔔" },
    { id: "APPEARANCE", label: "Interface & Theme", icon: "🎨" }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="bg-[#0b0f19] border border-slate-800 rounded-2xl max-w-3xl w-full p-6 space-y-5 shadow-2xl relative max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <div>
              <h3 className="font-extrabold text-lg text-slate-100">
                Cresnex System Settings
              </h3>
              <p className="text-xs text-slate-400">
                Manage RPC endpoints, security engine parameters, timelock rules, and alert webhooks.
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

        {/* Modal Layout: Left Sub-Nav + Right Settings Panel */}
        <div className="flex-1 flex flex-col md:flex-row gap-6 min-h-0 overflow-hidden">
          {/* Sub-Nav List */}
          <div className="w-full md:w-56 space-y-1 shrink-0 border-b md:border-b-0 md:border-r border-slate-800 pr-0 md:pr-4">
            {categories.map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id as any)}
                  className={`w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-blue-600/20 text-blue-400 border border-blue-500/40 shadow-sm"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Right Panel Body */}
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
            {/* 1. NETWORK & RPC */}
            {activeCategory === "NETWORK" && (
              <div className="space-y-4">
                <h4 className="font-bold text-sm text-slate-100">EVM Network & RPC Node Settings</h4>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-300">Primary EVM RPC Endpoint URL</label>
                    <input
                      type="text"
                      value={rpcUrl}
                      onChange={(e) => setRpcUrl(e.target.value)}
                      className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-mono outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-300">Backup Fallback RPC URL</label>
                    <input
                      type="text"
                      value={backupRpcUrl}
                      onChange={(e) => setBackupRpcUrl(e.target.value)}
                      className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-mono outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-300">Target Chain ID</label>
                      <input
                        type="text"
                        value={chainId}
                        onChange={(e) => setChainId(e.target.value)}
                        className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-mono outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-300">Block Confirmations</label>
                      <input
                        type="number"
                        value={confirmations}
                        onChange={(e) => setConfirmations(e.target.value)}
                        className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3 py-2 text-slate-200 outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. SECURITY & ENGINE */}
            {activeCategory === "SECURITY" && (
              <div className="space-y-4">
                <h4 className="font-bold text-sm text-slate-100">8-Point Verification Engine Controls</h4>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-300 flex justify-between">
                      <span>FastAPI Safety Engine API URL</span>
                      <span className={backendOnline ? "text-emerald-400 font-bold" : "text-amber-400 font-bold"}>
                        {backendOnline ? "● API Online" : "● Offline Simulation"}
                      </span>
                    </label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={apiUrl}
                        onChange={(e) => setApiUrl(e.target.value)}
                        className="flex-1 bg-[#090d16] border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-mono outline-none focus:border-blue-500"
                      />
                      <button
                        type="button"
                        onClick={handleTestApi}
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold whitespace-nowrap"
                      >
                        Test Ping
                      </button>
                    </div>
                    {pingStatus && <p className="text-[11px] text-cyan-400 font-mono">{pingStatus}</p>}
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                    <div>
                      <div className="font-bold text-slate-200">Verify ERC-1967 Slot On-Chain via RPC</div>
                      <div className="text-[11px] text-slate-400">Query live implementation slot 0x360894a1... against V1 address</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={verifyOnchain}
                      onChange={(e) => setVerifyOnchain(e.target.checked)}
                      className="h-4 w-4 rounded bg-slate-800 border-slate-700 text-blue-600 focus:ring-0"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                    <div>
                      <div className="font-bold text-slate-200">Auto-Run Safety Verification</div>
                      <div className="text-[11px] text-slate-400">Automatically inspect storage & ABI when code changes</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={autoVerify}
                      onChange={(e) => setAutoVerify(e.target.checked)}
                      className="h-4 w-4 rounded bg-slate-800 border-slate-700 text-blue-600 focus:ring-0"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                    <div>
                      <div className="font-bold text-slate-200">Strict Storage Gap Size Enforcement</div>
                      <div className="text-[11px] text-slate-400">Reject V2 upgrade if __gap array size is not updated</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={strictGapCheck}
                      onChange={(e) => setStrictGapCheck(e.target.checked)}
                      className="h-4 w-4 rounded bg-slate-800 border-slate-700 text-blue-600 focus:ring-0"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-300">Foundry Fuzzing Invariant Runs</label>
                    <input
                      type="number"
                      value={fuzzRuns}
                      onChange={(e) => setFuzzRuns(e.target.value)}
                      className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3 py-2 text-slate-200 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 3. GOVERNANCE */}
            {activeCategory === "GOVERNANCE" && (
              <div className="space-y-4">
                <h4 className="font-bold text-sm text-slate-100">Timelock & Multi-Sig Governance Rules</h4>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-300">Timelock Delay (Hours)</label>
                      <input
                        type="number"
                        value={timelockHours}
                        onChange={(e) => setTimelockHours(e.target.value)}
                        className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3 py-2 text-slate-200 outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-300">Multi-Sig Quorum Threshold</label>
                      <select
                        value={quorum}
                        onChange={(e) => setQuorum(e.target.value)}
                        className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3 py-2 text-slate-200 outline-none focus:border-blue-500"
                      >
                        <option value="2 of 3">2 of 3 Signatures</option>
                        <option value="3 of 5">3 of 5 Signatures</option>
                        <option value="4 of 7">4 of 7 Signatures</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-300">Emergency Upgrade Pause Guardian</label>
                    <input
                      type="text"
                      value={emergencyGuardian}
                      onChange={(e) => setEmergencyGuardian(e.target.value)}
                      className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-mono outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 4. WEBHOOKS & ALERTS */}
            {activeCategory === "WEBHOOKS" && (
              <div className="space-y-4">
                <h4 className="font-bold text-sm text-slate-100">Security Alert Webhooks & IPFS Pinning</h4>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-300">Discord / Slack Alert Webhook URL</label>
                    <input
                      type="text"
                      value={discordWebhook}
                      onChange={(e) => setDiscordWebhook(e.target.value)}
                      className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-mono outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-300">IPFS Safety Manifest Pinning Provider</label>
                    <select
                      value={ipfsProvider}
                      onChange={(e) => setIpfsProvider(e.target.value)}
                      className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3 py-2 text-slate-200 outline-none focus:border-blue-500"
                    >
                      <option value="Pinata IPFS Gateway">Pinata IPFS Cloud</option>
                      <option value="Infura IPFS Node">Infura IPFS Node</option>
                      <option value="Local IPFS Daemon">Local IPFS Node (localhost:5001)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* 5. APPEARANCE */}
            {activeCategory === "APPEARANCE" && (
              <div className="space-y-4">
                <h4 className="font-bold text-sm text-slate-100">Dashboard Theme & Code Highlighting</h4>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-300">Solidity Code Highlighting Theme</label>
                    <select
                      value={codeTheme}
                      onChange={(e) => setCodeTheme(e.target.value)}
                      className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3 py-2 text-slate-200 outline-none focus:border-blue-500"
                    >
                      <option value="Dark Sapphire">Dark Sapphire (Default)</option>
                      <option value="Cyberpunk Neon">Cyberpunk Neon</option>
                      <option value="Dracula Night">Dracula Night</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Save Button */}
        <div className="pt-3 border-t border-slate-800 shrink-0">
          <button
            type="button"
            onClick={handleSave}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold text-xs shadow-lg shadow-blue-600/25 transition-all"
          >
            {savedSuccess ? "✓ Configurations Saved Successfully" : "Save All Configurations"}
          </button>
        </div>
      </div>
    </div>
  );
}
