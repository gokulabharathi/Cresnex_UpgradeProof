"use client";

import React, { useState, useEffect } from "react";
import { VerificationData, SignerState } from "../types";
import { useWeb3 } from "../context/Web3Context";

interface GovernancePortalProps {
  verificationResult: VerificationData | null;
  signatures: string[];
  onSignProposal: (address: string, signature?: string) => void;
  timelockStatus: string;
  setTimelockStatus: (status: "IDLE" | "TIMELOCK_SCHEDULED" | "UPGRADE_EXECUTED") => void;
  proposalId?: string | null;
  backendOnline?: boolean;
  apiBase?: string;
}

export default function GovernancePortal({
  verificationResult,
  signatures,
  onSignProposal,
  timelockStatus,
  setTimelockStatus,
  proposalId,
  backendOnline = false,
  apiBase = "http://localhost:8000"
}: GovernancePortalProps) {
  const { account, signer, isConnected, isCorrectNetwork, switchToSepolia, currentNetworkName } = useWeb3();
  const [delayMode, setDelayMode] = useState<"STANDARD" | "INSTANT">("INSTANT");
  const [countdown, setCountdown] = useState<number>(10);
  const [txHash, setTxHash] = useState<string>("");
  const [isSigningMetaMask, setIsSigningMetaMask] = useState<boolean>(false);
  const [metaMaskSignError, setMetaMaskSignError] = useState<string | null>(null);

  const baseSigners: SignerState[] = [
    { address: "0x8b32A2981329C1E19d7d4F0c13f640e340F5E890", name: "Signer #1 (Protocol Lead)", role: "Deployer Admin", signed: signatures.includes("0x8b32A2981329C1E19d7d4F0c13f640e340F5E890") },
    { address: "0x3F17b3C5e378A6d2460621A5cE4122d640f098F2", name: "Signer #2 (Security Auditor)", role: "Auditing Firm", signed: signatures.includes("0x3F17b3C5e378A6d2460621A5cE4122d640f098F2") },
    { address: "0x9A88fD71e54911dC023bA45508a8E9e3402431E4", name: "Signer #3 (Community Delegate)", role: "Governance Board", signed: signatures.includes("0x9A88fD71e54911dC023bA45508a8E9e3402431E4") }
  ];

  const signers = [...baseSigners];
  if (account && !signers.some(s => s.address.toLowerCase() === account.toLowerCase())) {
    signers.push({
      address: account,
      name: "Connected Signer (You)",
      role: "Sepolia MetaMask Validator",
      signed: signatures.includes(account)
    });
  }

  const requiredThreshold = 2;
  const isQuorumReached = signatures.length >= requiredThreshold;
  const isSafe = verificationResult?.is_safe ?? false;

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (timelockStatus === "TIMELOCK_SCHEDULED" && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [timelockStatus, countdown]);

  const handleScheduleTimelock = async () => {
    const delaySeconds = delayMode === "INSTANT" ? 10 : 172800;
    if (backendOnline && proposalId) {
      try {
        await fetch(`${apiBase}/api/contracts/governance/schedule`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            proposal_id: proposalId,
            timelock_delay_seconds: delaySeconds
          })
        });
      } catch (e) {
        console.warn("Backend schedule sync failed:", e);
      }
    }
    setTimelockStatus("TIMELOCK_SCHEDULED");
    setCountdown(delaySeconds);
  };

  const handleExecuteUpgrade = async () => {
    const generatedHash = "0x9e81f72a41d08c52089b3f11a45e7d91a920b72c9103e481df9001b2a95c89f2";
    if (backendOnline && proposalId) {
      try {
        const res = await fetch(`${apiBase}/api/contracts/governance/execute`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            proposal_id: proposalId,
            tx_hash: generatedHash
          })
        });
        if (res.ok) {
          const data = await res.json();
          setTxHash(data.proposal?.execution_tx_hash || generatedHash);
          setTimelockStatus("UPGRADE_EXECUTED");
          return;
        }
      } catch (e) {
        console.warn("Backend execute sync failed:", e);
      }
    }
    setTimelockStatus("UPGRADE_EXECUTED");
    setTxHash(generatedHash);
  };

  const handleMetaMaskSign = async (addr: string) => {
    setMetaMaskSignError(null);
    if (!signer) {
      onSignProposal(addr, "eip712-simulated-signature");
      return;
    }

    try {
      setIsSigningMetaMask(true);
      const manifestHash = verificationResult?.manifest_hash || "0x9e81f72a41d08c52089b3f11a45e7d91";
      const message = `Cresnex UpgradeProof Safety Manifest Sign-Off\nManifest: ${manifestHash}\nNetwork: Sepolia Testnet (11155111)\nSigner: ${addr}`;
      const sig = await signer.signMessage(message);
      onSignProposal(addr, sig);
    } catch (err: any) {
      console.error("MetaMask sign error:", err);
      if (err.code === 4001) {
        setMetaMaskSignError("Signature request rejected in MetaMask.");
      } else {
        setMetaMaskSignError(err.message || "Failed to sign message.");
      }
    } finally {
      setIsSigningMetaMask(false);
    }
  };

  return (
    <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-bold text-slate-100">Multi-Party Approval Board & Timelock Enforcement Gate</h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                timelockStatus === "UPGRADE_EXECUTED"
                  ? "bg-purple-500/20 text-purple-400 border-purple-500/30"
                  : timelockStatus === "TIMELOCK_SCHEDULED"
                  ? "bg-amber-500/20 text-amber-400 border-amber-500/30"
                  : "bg-blue-500/20 text-blue-400 border-blue-500/30"
              }`}
            >
              Status: {timelockStatus}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Collect off-chain M-of-N signatures on the Upgrade Safety Manifest hash and queue contract on `TimelockManager.sol` on Sepolia.
          </p>
        </div>

        {isConnected && (
          <div className="flex items-center space-x-2">
            <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${isCorrectNetwork ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" : "bg-rose-500/10 text-rose-400 border-rose-500/30"}`}>
              {isCorrectNetwork ? "Sepolia Connected ✓" : `Wrong Net: ${currentNetworkName}`}
            </span>
          </div>
        )}
      </div>

      {!isSafe && (
        <div className="bg-rose-950/40 border border-rose-500/50 rounded-xl p-4 text-rose-200 text-xs flex items-center space-x-3">
          <div className="text-xl">🛑</div>
          <div>
            <span className="font-bold block text-rose-300">Governance Signing Disabled</span>
            <span>You must run the 8-Point Verification Engine on a verified safe upgrade scenario before multi-sig signing can begin.</span>
          </div>
        </div>
      )}

      {metaMaskSignError && (
        <div className="bg-rose-950/60 border border-rose-500/40 rounded-xl p-3 text-xs text-rose-300 flex items-center justify-between">
          <span>⚠️ {metaMaskSignError}</span>
          <button type="button" onClick={() => setMetaMaskSignError(null)} className="text-rose-400 font-bold ml-2">✕</button>
        </div>
      )}

      {/* Grid: Multi-Sig Signers vs Timelock Gate */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Multi-Sig Signers Panel */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200">Authorized Signers Quorum</h3>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border ${
                isQuorumReached
                  ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                  : "bg-blue-500/20 text-blue-400 border-blue-500/40"
              }`}
            >
              Signatures: {signatures.length} / {requiredThreshold} Threshold Reached
            </span>
          </div>

          <div className="space-y-2.5">
            {signers.map((s, idx) => {
              const isUserAccount = account && s.address.toLowerCase() === account.toLowerCase();
              return (
                <div
                  key={idx}
                  className={`border rounded-xl p-4 flex items-center justify-between transition-all ${
                    isUserAccount
                      ? "bg-blue-950/30 border-blue-500/40 shadow-sm"
                      : "bg-slate-900/80 border-slate-800"
                  }`}
                >
                  <div className="space-y-0.5 font-mono text-xs">
                    <span className="text-slate-400 text-[10px] block uppercase font-bold flex items-center space-x-1.5">
                      <span>{s.name} ({s.role})</span>
                      {isUserAccount && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                          Your Wallet
                        </span>
                      )}
                    </span>
                    <span className="text-slate-200 font-bold break-all">{s.address}</span>
                  </div>

                  {s.signed ? (
                    <span className="px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-bold flex items-center space-x-1 shrink-0 ml-2">
                      <span>✓</span>
                      <span>Signed</span>
                    </span>
                  ) : (
                    <div className="shrink-0 ml-2">
                      {isUserAccount && isConnected && !isCorrectNetwork ? (
                        <button
                          type="button"
                          onClick={switchToSepolia}
                          className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-bold hover:bg-amber-500/30 transition-all"
                        >
                          Switch to Sepolia
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => (isUserAccount ? handleMetaMaskSign(s.address) : onSignProposal(s.address))}
                          disabled={!isSafe || isSigningMetaMask}
                          className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md shadow-blue-600/20 disabled:opacity-40 flex items-center space-x-1"
                        >
                          {isSigningMetaMask && isUserAccount ? (
                            <span>Signing...</span>
                          ) : (
                            <span>{isUserAccount ? "Sign via MetaMask" : "Sign EIP-712"}</span>
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Timelock Control Panel */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-200">Timelock Delay & On-Chain Upgrade Gate</h3>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Timelock Window Mode:</span>
              <div className="flex items-center space-x-1 bg-slate-950 border border-slate-800 rounded-lg p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setDelayMode("INSTANT")}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all ${
                    delayMode === "INSTANT" ? "bg-amber-500/20 text-amber-300 border border-amber-500/40" : "text-slate-400"
                  }`}
                >
                  ⚡ 10s Demo Mode
                </button>
                <button
                  type="button"
                  onClick={() => setDelayMode("STANDARD")}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all ${
                    delayMode === "STANDARD" ? "bg-blue-500/20 text-blue-300 border border-blue-500/40" : "text-slate-400"
                  }`}
                >
                  🛡️ 48h Production
                </button>
              </div>
            </div>

            {/* Timelock Scheduling Status */}
            {timelockStatus === "IDLE" && (
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-center space-y-3">
                <p className="text-xs text-slate-400">
                  {isQuorumReached
                    ? "Quorum reached! You can now queue the upgrade into TimelockManager.sol."
                    : `Threshold requires ${requiredThreshold} signatures before scheduling timelock.`}
                </p>
                <button
                  type="button"
                  onClick={handleScheduleTimelock}
                  disabled={!isQuorumReached}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold transition-all disabled:opacity-40 shadow-lg shadow-amber-500/10"
                >
                  Queue Timelock Operation
                </button>
              </div>
            )}

            {timelockStatus === "TIMELOCK_SCHEDULED" && (
              <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/30 text-center space-y-3">
                <span className="text-[11px] text-amber-400 font-bold block uppercase tracking-wider">
                  Timelock Delay Active
                </span>
                <div className="font-mono text-3xl font-extrabold text-amber-300">
                  {countdown > 0 ? `${countdown}s` : "0s (Ready)"}
                </div>
                <p className="text-[11px] text-slate-400">
                  {countdown > 0
                    ? "Waiting for delay period to elapse before upgrade execution."
                    : "Delay period elapsed! Authorized to execute on proxy."}
                </p>
                <button
                  type="button"
                  onClick={handleExecuteUpgrade}
                  disabled={countdown > 0}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold transition-all disabled:opacity-40 shadow-lg shadow-purple-600/20"
                >
                  Execute Proxy Upgrade
                </button>
              </div>
            )}

            {timelockStatus === "UPGRADE_EXECUTED" && (
              <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/40 text-center space-y-2">
                <div className="text-2xl">🎉</div>
                <span className="text-xs font-bold text-emerald-400 block">
                  Upgrade Executed Successfully on Proxy!
                </span>
                <div className="font-mono text-[10px] text-slate-400 break-all bg-slate-950/60 p-2 rounded-lg border border-slate-800">
                  Tx: {txHash}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
