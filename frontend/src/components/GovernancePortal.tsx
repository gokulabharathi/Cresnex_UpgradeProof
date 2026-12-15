"use client";

import React, { useState, useEffect } from "react";
import { ethers } from "ethers";
import { VerificationData, SignerState } from "../types";
import { useWeb3 } from "../context/Web3Context";
import {
  CONTRACT_ARTIFACTS,
  DEFAULT_SEPOLIA_ADDRESSES,
  UPGRADE_GATE_ABI
} from "../contracts/UpgradeGate";

interface GovernancePortalProps {
  verificationResult: VerificationData | null;
  signatures: string[];
  onSignProposal: (address: string, signature?: string) => void;
  timelockStatus: string;
  setTimelockStatus: (status: "IDLE" | "TIMELOCK_SCHEDULED" | "UPGRADE_EXECUTED") => void;
  proposalId?: string | null;
  proxyAddress?: string;
  v2Address?: string;
  onDeployedAddresses?: (addrs: { proxy: string; v1: string; v2: string; gate: string; timelock: string }) => void;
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
  proxyAddress = "0x71C7656A2ab8912eF01231a4091A8095C233410",
  v2Address = "0x3F17b3C5e378A6d2460621A5cE4122d640f098F2",
  onDeployedAddresses,
  backendOnline = false,
  apiBase = "http://localhost:8000"
}: GovernancePortalProps) {
  const { account, signer, isConnected, isCorrectNetwork, switchToSepolia, currentNetworkName } = useWeb3();
  const [delayMode, setDelayMode] = useState<"STANDARD" | "INSTANT">("INSTANT");
  const [countdown, setCountdown] = useState<number>(10);
  const [txHash, setTxHash] = useState<string>("");
  const [isSigningMetaMask, setIsSigningMetaMask] = useState<boolean>(false);
  const [isSendingOnchain, setIsSendingOnchain] = useState<boolean>(false);
  const [deployStep, setDeployStep] = useState<string | null>(null);
  const [metaMaskSignError, setMetaMaskSignError] = useState<string | null>(null);

  const [executionMode, setExecutionMode] = useState<"SIMULATION" | "ONCHAIN">("SIMULATION");
  const [gateAddress, setGateAddress] = useState<string>(DEFAULT_SEPOLIA_ADDRESSES.upgradeGate);
  const [timelockAddress, setTimelockAddress] = useState<string>(DEFAULT_SEPOLIA_ADDRESSES.timelock);
  const [manifestRegisteredOnchain, setManifestRegisteredOnchain] = useState<boolean>(false);
  const [requiredThreshold, setRequiredThreshold] = useState<number>(2);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("cresnex_sepolia_contracts");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.gate) setGateAddress(parsed.gate);
        if (parsed.timelock) setTimelockAddress(parsed.timelock);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const baseSigners: SignerState[] = [
    { address: "0x8b32A2981329C1E19d7d4F0c13f640e340F5E890", name: "Signer #1 (Protocol Lead)", role: "Deployer Admin", signed: signatures.includes("0x8b32A2981329C1E19d7d4F0c13f640e340F5E890") },
    { address: "0x3F17b3C5e378A6d2460621A5cE4122d640f098F2", name: "Signer #2 (Security Auditor)", role: "Auditing Firm", signed: signatures.includes("0x3F17b3C5e378A6d2460621A5cE4122d640f098F2") },
    { address: "0x9A88fD71e54911dC023bA45508a8E9e3402431E4", name: "Signer #3 (Community Delegate)", role: "Governance Board", signed: signatures.includes("0x9A88fD71e54911dC023bA45508a8E9e3402431E4") }
  ];

  const signers = [...baseSigners];
  if (account && !signers.some((s) => s.address.toLowerCase() === account.toLowerCase())) {
    signers.push({
      address: account,
      name: "Connected Signer (You)",
      role: "Sepolia MetaMask Validator",
      signed: signatures.includes(account)
    });
  }

  const isQuorumReached = signatures.length >= requiredThreshold;
  const isSafe = verificationResult?.is_safe ?? false;
  const decision = verificationResult?.decision || (isSafe ? "PASS" : "BLOCK");
  const isBlocked = decision === "BLOCK" || !isSafe;

  const proposalBytes32 = ethers.keccak256(ethers.toUtf8Bytes(proposalId || "prop-default"));
  const manifestBytes32 =
    verificationResult?.manifest_hash && verificationResult.manifest_hash.length === 66
      ? verificationResult.manifest_hash
      : ethers.keccak256(ethers.toUtf8Bytes(verificationResult?.manifest_hash || "manifest"));

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (timelockStatus === "TIMELOCK_SCHEDULED" && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [timelockStatus, countdown]);

  const handleDeploySepoliaSuite = async () => {
    setMetaMaskSignError(null);
    if (!signer || !account) {
      setMetaMaskSignError("Connect your MetaMask wallet first.");
      return;
    }
    if (!isCorrectNetwork) {
      await switchToSepolia();
      return;
    }
    try {
      setIsSendingOnchain(true);
      setDeployStep("1/6 Deploying TimelockManager (10s delay)...");
      const tlFactory = new ethers.ContractFactory(
        CONTRACT_ARTIFACTS.TimelockManager.abi,
        CONTRACT_ARTIFACTS.TimelockManager.bytecode,
        signer
      );
      const tl = await tlFactory.deploy(10);
      await tl.waitForDeployment();
      const tlAddr = await tl.getAddress();

      setDeployStep("2/6 Deploying UpgradeGate (1-of-3 quorum for your wallet)...");
      const signersList = [
        account,
        "0x8b32A2981329C1E19d7d4F0c13f640e340F5E890",
        "0x3F17b3C5e378A6d2460621A5cE4122d640f098F2"
      ];
      const gateFactory = new ethers.ContractFactory(
        CONTRACT_ARTIFACTS.UpgradeGate.abi,
        CONTRACT_ARTIFACTS.UpgradeGate.bytecode,
        signer
      );
      const gate = await gateFactory.deploy(tlAddr, signersList, 1);
      await gate.waitForDeployment();
      const gateAddr = await gate.getAddress();

      setDeployStep("3/6 Linking UpgradeGate on TimelockManager...");
      const linkTx = await (tl as any).setUpgradeGate(gateAddr);
      await linkTx.wait();

      setDeployStep("4/6 Deploying MockVaultV1...");
      const v1Factory = new ethers.ContractFactory(
        CONTRACT_ARTIFACTS.MockVaultV1.abi,
        CONTRACT_ARTIFACTS.MockVaultV1.bytecode,
        signer
      );
      const v1 = await v1Factory.deploy();
      await v1.waitForDeployment();
      const v1Addr = await v1.getAddress();

      setDeployStep("5/6 Deploying MockVaultV2...");
      const v2Factory = new ethers.ContractFactory(
        CONTRACT_ARTIFACTS.MockVaultV2.abi,
        CONTRACT_ARTIFACTS.MockVaultV2.bytecode,
        signer
      );
      const v2 = await v2Factory.deploy();
      await v2.waitForDeployment();
      const v2Addr = await v2.getAddress();

      setDeployStep("6/6 Deploying CresnexProxy (ERC-1967)...");
      const v1Iface = new ethers.Interface(CONTRACT_ARTIFACTS.MockVaultV1.abi);
      const initData = v1Iface.encodeFunctionData("initialize", [account]);
      const proxyFactory = new ethers.ContractFactory(
        CONTRACT_ARTIFACTS.CresnexProxy.abi,
        CONTRACT_ARTIFACTS.CresnexProxy.bytecode,
        signer
      );
      const proxy = await proxyFactory.deploy(v1Addr, gateAddr, initData);
      await proxy.waitForDeployment();
      const proxyAddr = await proxy.getAddress();

      setGateAddress(gateAddr);
      setTimelockAddress(tlAddr);
      setRequiredThreshold(1);
      try {
        localStorage.setItem(
          "cresnex_sepolia_contracts",
          JSON.stringify({ gate: gateAddr, timelock: tlAddr, proxy: proxyAddr, v1: v1Addr, v2: v2Addr })
        );
      } catch {
        // Ignore storage errors
      }
      onDeployedAddresses?.({ proxy: proxyAddr, v1: v1Addr, v2: v2Addr, gate: gateAddr, timelock: tlAddr });
      setDeployStep(`Deployed! Proxy: ${proxyAddr}`);
    } catch (err: any) {
      setMetaMaskSignError(err?.shortMessage || err?.message || "Sepolia contract deployment failed.");
      setDeployStep(null);
    } finally {
      setIsSendingOnchain(false);
    }
  };

  const handleRegisterManifestOnchain = async () => {
    setMetaMaskSignError(null);
    if (!signer || !ethers.isAddress(gateAddress)) {
      setMetaMaskSignError("Connect MetaMask on Sepolia and enter a valid UpgradeGate contract address.");
      return;
    }
    try {
      setIsSendingOnchain(true);
      const gate = new ethers.Contract(gateAddress, UPGRADE_GATE_ABI, signer);
      const tx = await gate.registerVerifiedManifest(proposalBytes32, manifestBytes32, true);
      await tx.wait();
      setManifestRegisteredOnchain(true);
      setTxHash(tx.hash);
    } catch (err: any) {
      setMetaMaskSignError(err?.shortMessage || err?.message || "On-chain manifest registration failed.");
    } finally {
      setIsSendingOnchain(false);
    }
  };

  const handleScheduleTimelock = async () => {
    setMetaMaskSignError(null);
    const delaySeconds = delayMode === "INSTANT" ? 10 : 172800;

    if (executionMode === "ONCHAIN") {
      if (!signer || !ethers.isAddress(gateAddress)) {
        setMetaMaskSignError("Enter a valid UpgradeGate address and connect MetaMask on Sepolia.");
        return;
      }
      try {
        setIsSendingOnchain(true);
        const gate = new ethers.Contract(gateAddress, UPGRADE_GATE_ABI, signer);
        const tx = await gate.scheduleUpgrade(proposalBytes32, delaySeconds);
        await tx.wait();
        setTxHash(tx.hash);
      } catch (err: any) {
        setMetaMaskSignError(err?.shortMessage || err?.message || "Timelock schedule transaction failed.");
        setIsSendingOnchain(false);
        return;
      } finally {
        setIsSendingOnchain(false);
      }
    }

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
    setMetaMaskSignError(null);
    let finalHash = `0x${ethers.keccak256(ethers.toUtf8Bytes(`${proposalBytes32}-${Date.now()}`)).slice(2)}`;

    if (executionMode === "ONCHAIN") {
      if (!signer || !ethers.isAddress(gateAddress) || !ethers.isAddress(proxyAddress) || !ethers.isAddress(v2Address)) {
        setMetaMaskSignError("Valid UpgradeGate, Proxy, and V2 Implementation addresses are required for on-chain execution.");
        return;
      }
      try {
        setIsSendingOnchain(true);
        const gate = new ethers.Contract(gateAddress, UPGRADE_GATE_ABI, signer);
        const tx = await gate.executeUpgrade(proxyAddress, v2Address, proposalBytes32, manifestBytes32, "0x");
        await tx.wait();
        finalHash = tx.hash;
      } catch (err: any) {
        setMetaMaskSignError(err?.shortMessage || err?.message || "UpgradeGate.executeUpgrade failed.");
        setIsSendingOnchain(false);
        return;
      } finally {
        setIsSendingOnchain(false);
      }
    }

    if (backendOnline && proposalId) {
      try {
        const res = await fetch(`${apiBase}/api/contracts/governance/execute`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            proposal_id: proposalId,
            tx_hash: finalHash
          })
        });
        if (res.ok) {
          const data = await res.json();
          setTxHash(data.proposal?.execution_tx_hash || finalHash);
          setTimelockStatus("UPGRADE_EXECUTED");
          return;
        }
      } catch (e) {
        console.warn("Backend execute sync failed:", e);
      }
    }
    setTimelockStatus("UPGRADE_EXECUTED");
    setTxHash(finalHash);
  };

  const handleMetaMaskSign = async (addr: string) => {
    setMetaMaskSignError(null);
    if (!signer) {
      onSignProposal(addr, "eip712-simulated-signature");
      return;
    }

    try {
      setIsSigningMetaMask(true);
      if (executionMode === "ONCHAIN" && ethers.isAddress(gateAddress)) {
        const gate = new ethers.Contract(gateAddress, UPGRADE_GATE_ABI, signer);
        const tx = await gate.signUpgradeProposal(proposalBytes32, manifestBytes32);
        await tx.wait();
        setTxHash(tx.hash);
        onSignProposal(addr, tx.hash);
      } else {
        const manifestHash = verificationResult?.manifest_hash || "0x9e81f72a41d08c52089b3f11a45e7d91";
        const message = `Cresnex UpgradeProof Safety Manifest Sign-Off\nManifest: ${manifestHash}\nNetwork: Sepolia Testnet (11155111)\nSigner: ${addr}`;
        const sig = await signer.signMessage(message);
        onSignProposal(addr, sig);
      }
    } catch (err: any) {
      console.error("MetaMask sign error:", err);
      if (err.code === 4001) {
        setMetaMaskSignError("Signature request rejected in MetaMask.");
      } else {
        setMetaMaskSignError(err?.shortMessage || err?.message || "Failed to sign message.");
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
            <h2 className="text-lg font-bold text-slate-100">Module 7 & 8: Governance Approval & UpgradeGate</h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                timelockStatus === "UPGRADE_EXECUTED"
                  ? "bg-purple-500/20 text-purple-400 border-purple-500/30"
                  : timelockStatus === "TIMELOCK_SCHEDULED"
                  ? "bg-amber-500/20 text-amber-400 border-amber-500/30"
                  : "bg-blue-500/20 text-blue-400 border-blue-500/30"
              }`}
            >
              Decision: {decision} · {timelockStatus}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Enforces PASS / WARNING / BLOCK decision, collects 2-of-N signatures on the Safety Manifest, and schedules execution via `TimelockManager.sol` & `UpgradeGate.sol`.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1 bg-slate-950 border border-slate-800 rounded-lg p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setExecutionMode("SIMULATION")}
              className={`px-2.5 py-1 rounded font-bold transition-all ${
                executionMode === "SIMULATION" ? "bg-blue-600 text-white" : "text-slate-400"
              }`}
            >
              Backend + EIP-712
            </button>
            <button
              type="button"
              onClick={() => setExecutionMode("ONCHAIN")}
              className={`px-2.5 py-1 rounded font-bold transition-all ${
                executionMode === "ONCHAIN" ? "bg-emerald-600 text-white" : "text-slate-400"
              }`}
            >
              On-Chain Sepolia
            </button>
          </div>

          {isConnected && (
            <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${isCorrectNetwork ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" : "bg-rose-500/10 text-rose-400 border-rose-500/30"}`}>
              {isCorrectNetwork ? "Sepolia ✓" : currentNetworkName}
            </span>
          )}
        </div>
      </div>

      {/* On-Chain Sepolia Contract Address Inputs */}
      {executionMode === "ONCHAIN" && (
        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <label className="text-slate-400 font-semibold">Deployed UpgradeGate.sol Address (Sepolia)</label>
              <input
                type="text"
                value={gateAddress}
                onChange={(e) => setGateAddress(e.target.value)}
                placeholder="0x... (UpgradeGate contract)"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 font-mono text-slate-200 outline-none focus:border-emerald-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-slate-400 font-semibold">Deployed TimelockManager.sol Address (Sepolia)</label>
              <input
                type="text"
                value={timelockAddress}
                onChange={(e) => setTimelockAddress(e.target.value)}
                placeholder="0x... (TimelockManager contract)"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 font-mono text-slate-200 outline-none focus:border-emerald-500"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-400 font-mono">
              bytes32 Proposal: {proposalBytes32.slice(0, 14)}... · Manifest: {manifestBytes32.slice(0, 14)}...
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDeploySepoliaSuite}
                disabled={isSendingOnchain}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold disabled:opacity-40"
              >
                {isSendingOnchain && deployStep ? "Deploying..." : "Deploy Contracts to Sepolia (MetaMask)"}
              </button>
              <button
                type="button"
                onClick={handleRegisterManifestOnchain}
                disabled={isBlocked || isSendingOnchain || manifestRegisteredOnchain}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold disabled:opacity-40"
              >
                {manifestRegisteredOnchain ? "✓ Manifest Registered On-Chain" : "1. Register Manifest on UpgradeGate"}
              </button>
            </div>
          </div>
          {deployStep && <p className="text-[11px] font-mono text-cyan-400">{deployStep}</p>}
        </div>
      )}

      {isBlocked && (
        <div className="bg-rose-950/40 border border-rose-500/50 rounded-xl p-4 text-rose-200 text-xs flex items-center space-x-3">
          <div className="text-xl">🛑</div>
          <div>
            <span className="font-bold block text-rose-300">Decision: BLOCK — Governance Signing Disabled</span>
            <span>You must run the 8-Point Verification Engine on a PASS or WARNING upgrade before multi-sig signing can begin.</span>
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
                          onClick={() => (isUserAccount ? handleMetaMaskSign(s.address) : onSignProposal(s.address, "eip712-signer-approval"))}
                          disabled={isBlocked || isSigningMetaMask}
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
                  disabled={!isQuorumReached || isBlocked || isSendingOnchain}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold transition-all disabled:opacity-40 shadow-lg shadow-amber-500/10"
                >
                  {isSendingOnchain ? "Submitting Tx..." : "Queue Timelock Operation"}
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
                  disabled={countdown > 0 || isSendingOnchain}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold transition-all disabled:opacity-40 shadow-lg shadow-purple-600/20"
                >
                  {isSendingOnchain ? "Executing On-Chain..." : "Execute Proxy Upgrade"}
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
                {executionMode === "ONCHAIN" && txHash && (
                  <a
                    href={`https://sepolia.etherscan.io/tx/${txHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block text-xs font-bold text-cyan-400 underline"
                  >
                    View on Sepolia Etherscan ↗
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
