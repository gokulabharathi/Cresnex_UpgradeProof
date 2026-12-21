"use client";

import React, { useState, useEffect, useCallback } from "react";
import { ScenarioType, TabType, VerificationData, StorageItem, ABIItem, LiveProposalItem } from "../types";
import {
  V1_STORAGE_PRESET,
  V2_SAFE_STORAGE_PRESET,
  V2_UNSAFE_STORAGE_PRESET,
  V1_ABI_PRESET,
  V2_SAFE_ABI_PRESET,
  V2_UNSAFE_ABI_PRESET,
  SAFE_VERIFICATION_RESULT,
  UNSAFE_VERIFICATION_RESULT,
  CODE_SNIPPET_V1,
  CODE_SNIPPET_V2_SAFE,
  CODE_SNIPPET_V2_UNSAFE
} from "../data/mockData";

import Sidebar from "../components/Sidebar";
import HeaderNav from "../components/HeaderNav";
import HeroSection from "../components/HeroSection";
import StartUpgradeForm from "../components/StartUpgradeForm";
import HowItWorksStepper from "../components/HowItWorksStepper";
import RecentUpgradesTable from "../components/RecentUpgradesTable";
import SecurityStats from "../components/SecurityStats";

import VerificationOverview from "../components/VerificationOverview";
import StorageDiffVisualizer from "../components/StorageDiffVisualizer";
import AbiInspector from "../components/AbiInspector";
import InitializerGuard from "../components/InitializerGuard";
import CtvdVulnerabilityViewer from "../components/CtvdVulnerabilityViewer";
import FoundryTestRunner from "../components/FoundryTestRunner";
import ManifestViewer from "../components/ManifestViewer";
import GovernancePortal from "../components/GovernancePortal";
import CustomCodeModal from "../components/CustomCodeModal";
import AuditReportModal from "../components/AuditReportModal";
import ContractExplorerModal from "../components/ContractExplorerModal";
import SettingsModal from "../components/SettingsModal";
import DocumentationModal from "../components/DocumentationModal";
import NetworkValidationBanner from "../components/NetworkValidationBanner";

export default function Dashboard() {
  // Navigation & View Mode
  const [activeNav, setActiveNav] = useState<string>("my-upgrades");
  const [activeTopTab, setActiveTopTab] = useState<string>("home");
  const [activeAnalysisTab, setActiveAnalysisTab] = useState<TabType>("OVERVIEW");
  const [viewMode, setViewMode] = useState<"LANDING" | "ANALYSIS">("LANDING");

  // App State
  const [activeScenario, setActiveScenario] = useState<ScenarioType>("SAFE");
  const [selectedNetwork, setSelectedNetwork] = useState<string>("Sepolia Testnet");

  // Contract Address Inputs
  const [proxyAddress, setProxyAddress] = useState<string>("0x71C7656A2ab8912eF01231a4091A8095C233410");
  const [v1Address, setV1Address] = useState<string>("0x8b32A2981329C1E19d7d4F0c13f640e340F5E890");
  const [v2Address, setV2Address] = useState<string>("0x3F17b3C5e378A6d2460621A5cE4122d640f098F2");

  const [apiBase, setApiBase] = useState<string>(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000");
  const [verifyOnchain, setVerifyOnchain] = useState<boolean>(false);

  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [verificationResult, setVerificationResult] = useState<VerificationData | null>(null);
  const [backendOnline, setBackendOnline] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [proposalId, setProposalId] = useState<string | null>(null);
  const [proposals, setProposals] = useState<LiveProposalItem[]>([]);
  const [stats, setStats] = useState<{ total_upgrades: number; executed: number; blocked: number; pending: number }>({
    total_upgrades: 0,
    executed: 0,
    blocked: 0,
    pending: 0
  });

  // Multi-sig and Governance State
  const [signatures, setSignatures] = useState<string[]>([]);
  const [timelockStatus, setTimelockStatus] = useState<"IDLE" | "TIMELOCK_SCHEDULED" | "UPGRADE_EXECUTED">("IDLE");

  // Modals
  const [isCustomCodeModalOpen, setIsCustomCodeModalOpen] = useState<boolean>(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [isExplorerModalOpen, setIsExplorerModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isDocsModalOpen, setIsDocsModalOpen] = useState<boolean>(false);

  // Custom Contract Code & Parsed State
  const [v1ContractName, setV1ContractName] = useState("MockVaultV1.sol");
  const [v2ContractName, setV2ContractName] = useState("MockVaultV2.sol");
  const [customV1Code, setCustomV1Code] = useState<string>(CODE_SNIPPET_V1);
  const [customV2Code, setCustomV2Code] = useState<string>(CODE_SNIPPET_V2_SAFE);
  const [parsedV1Storage, setParsedV1Storage] = useState<StorageItem[] | null>(null);
  const [parsedV2Storage, setParsedV2Storage] = useState<StorageItem[] | null>(null);
  const [parsedV1Abi, setParsedV1Abi] = useState<ABIItem[] | null>(null);
  const [parsedV2Abi, setParsedV2Abi] = useState<ABIItem[] | null>(null);

  const refreshHistory = useCallback(async (baseUrl: string) => {
    try {
      const [pRes, sRes] = await Promise.all([
        fetch(`${baseUrl}/api/contracts/proposals`),
        fetch(`${baseUrl}/api/contracts/stats`)
      ]);
      if (pRes.ok) {
        const list = await pRes.json();
        if (Array.isArray(list)) setProposals(list);
      }
      if (sRes.ok) {
        const st = await sRes.json();
        if (st && typeof st.total_upgrades === "number") setStats(st);
      }
    } catch {
      // Ignore network errors when backend is offline
    }
  }, []);

  // Load saved settings & check if FastAPI backend is online on mount
  useEffect(() => {
    let resolvedBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const saved = localStorage.getItem("cresnex_settings");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.apiUrl) {
          resolvedBase = parsed.apiUrl;
          setApiBase(parsed.apiUrl);
        }
        if (typeof parsed.verifyOnchain === "boolean") {
          setVerifyOnchain(parsed.verifyOnchain);
        }
      }
    } catch {
      // Ignore parse errors
    }

    fetch(`${resolvedBase}/`)
      .then((res) => {
        if (res.ok) {
          setBackendOnline(true);
          refreshHistory(resolvedBase);
        }
      })
      .catch(() => setBackendOnline(false));
  }, [refreshHistory]);

  // Active layouts & ABIs (dynamic parsed results take precedence in CUSTOM mode or when returned by backend)
  const v1Storage: StorageItem[] =
    activeScenario === "CUSTOM" && parsedV1Storage ? parsedV1Storage : V1_STORAGE_PRESET;
  const v2Storage: StorageItem[] =
    activeScenario === "CUSTOM" && parsedV2Storage
      ? parsedV2Storage
      : activeScenario === "SAFE"
      ? V2_SAFE_STORAGE_PRESET
      : V2_UNSAFE_STORAGE_PRESET;
  const v1Abi: ABIItem[] =
    activeScenario === "CUSTOM" && parsedV1Abi ? parsedV1Abi : V1_ABI_PRESET;
  const v2Abi: ABIItem[] =
    activeScenario === "CUSTOM" && parsedV2Abi
      ? parsedV2Abi
      : activeScenario === "SAFE"
      ? V2_SAFE_ABI_PRESET
      : V2_UNSAFE_ABI_PRESET;

  // Run Verification Engine
  const handleRunVerification = async (
    overrideScenario?: ScenarioType,
    overrideV1Code?: string,
    overrideV2Code?: string,
    overrideMeta?: { proxy?: string; v1?: string; v2?: string; network?: string }
  ) => {
    const scenario = overrideScenario ?? activeScenario;
    const effProxy = overrideMeta?.proxy ?? proxyAddress;
    const effV1 = overrideMeta?.v1 ?? v1Address;
    const effV2 = overrideMeta?.v2 ?? v2Address;
    const effNet = overrideMeta?.network ?? selectedNetwork;

    setIsVerifying(true);
    setApiError(null);
    setViewMode("ANALYSIS");
    setSignatures([]);
    setTimelockStatus("IDLE");

    const isCustom = scenario === "CUSTOM";
    const v1Source = isCustom ? (overrideV1Code ?? customV1Code) : CODE_SNIPPET_V1;
    const v2Source = isCustom
      ? (overrideV2Code ?? customV2Code)
      : scenario === "SAFE"
      ? CODE_SNIPPET_V2_SAFE
      : CODE_SNIPPET_V2_UNSAFE;

    const reqV1Storage = isCustom ? null : V1_STORAGE_PRESET;
    const reqV2Storage = isCustom
      ? null
      : scenario === "SAFE"
      ? V2_SAFE_STORAGE_PRESET
      : V2_UNSAFE_STORAGE_PRESET;
    const reqV1Abi = isCustom ? null : V1_ABI_PRESET;
    const reqV2Abi = isCustom
      ? null
      : scenario === "SAFE"
      ? V2_SAFE_ABI_PRESET
      : V2_UNSAFE_ABI_PRESET;

    try {
      const payload = {
        title: isCustom ? "Custom Solidity Upgrade Verification" : "Proxy Upgrade Verification",
        description: "Automated 8-point proxy upgrade inspection",
        network: effNet,
        proxy_address: effProxy,
        v1_address: effV1,
        v2_address: effV2,
        v1_contract_name: isCustom ? "CustomVaultV1.sol" : "MockVaultV1.sol",
        v2_contract_name: isCustom
          ? "CustomVaultV2.sol"
          : scenario === "SAFE"
          ? "MockVaultV2.sol"
          : "MockVaultV2_Broken.sol",
        v1_code: v1Source,
        v2_code: v2Source,
        v1_storage_layout: reqV1Storage,
        v2_storage_layout: reqV2Storage,
        v1_abi: reqV1Abi,
        v2_abi: reqV2Abi,
        parse_from_source: isCustom,
        verify_onchain: verifyOnchain
      };

      const res = await fetch(`${apiBase}/api/contracts/verify-upgrade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const data = await res.json();
        setBackendOnline(true);
        setProposalId(data.proposal_id || null);
        if (isCustom) {
          setParsedV1Storage(data.parsed_v1_storage || null);
          setParsedV2Storage(data.parsed_v2_storage || null);
          setParsedV1Abi(data.parsed_v1_abi || null);
          setParsedV2Abi(data.parsed_v2_abi || null);
        }
        if (data.verification_data) {
          setVerificationResult(data.verification_data);
          setIsVerifying(false);
          refreshHistory(apiBase);
          return;
        }
      }
    } catch (e) {
      console.warn("Backend API error, falling back to local engine", e);
    }

    if (isCustom) {
      setBackendOnline(false);
      setVerificationResult(null);
      setApiError(
        `Could not reach the FastAPI Verification Engine at ${apiBase}. Custom Solidity parsing & CTVD analysis require the backend to be online (run "python main.py" locally or wait ~30s for Render to wake up and click Retry).`
      );
      setIsVerifying(false);
      return;
    }

    // Fallback simulation delay when backend is offline for built-in presets
    setTimeout(() => {
      const fallbackResult = scenario === "SAFE" ? SAFE_VERIFICATION_RESULT : UNSAFE_VERIFICATION_RESULT;
      setVerificationResult(fallbackResult);
      const localItem: LiveProposalItem = {
        id: `local-${Date.now()}`,
        title: "Local Simulation Verification",
        network: effNet,
        proxy_address: effProxy,
        v1_address: effV1,
        v2_address: effV2,
        v1_contract_name: v1ContractName,
        v2_contract_name: v2ContractName,
        decision: fallbackResult.is_safe ? "PASS" : "BLOCK",
        status: fallbackResult.verdict,
        risk_score: fallbackResult.risk_score,
        created_at: new Date().toISOString(),
        verification_data: fallbackResult
      };
      setProposals((prev) => [localItem, ...prev]);
      setStats((prev) => ({
        total_upgrades: prev.total_upgrades + 1,
        executed: prev.executed + (fallbackResult.is_safe ? 1 : 0),
        blocked: prev.blocked + (fallbackResult.is_safe ? 0 : 1),
        pending: prev.pending
      }));
      setIsVerifying(false);
    }, 600);
  };

  const handleSignProposal = async (signerAddress: string, signature = "eip712-signature") => {
    if (backendOnline && proposalId) {
      try {
        await fetch(`${apiBase}/api/contracts/governance/sign`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            proposal_id: proposalId,
            signer_address: signerAddress,
            signature
          })
        });
        refreshHistory(apiBase);
      } catch (e) {
        console.warn("Backend sign sync failed:", e);
      }
    }
    if (!signatures.includes(signerAddress)) {
      setSignatures([...signatures, signerAddress]);
    }
  };

  const handleAnalyzeCustomCode = (v1Code: string, v2Code: string) => {
    setActiveScenario("CUSTOM");
    setV1ContractName("CustomVaultV1.sol");
    setV2ContractName("CustomVaultV2.sol");
    setCustomV1Code(v1Code);
    setCustomV2Code(v2Code);
    handleRunVerification("CUSTOM", v1Code, v2Code);
  };

  const analysisTabList: { id: TabType; label: string; icon: string }[] = [
    { id: "OVERVIEW", label: "8-Point Safety Engine", icon: "🔍" },
    { id: "STORAGE", label: "Storage Slot Matrix", icon: "📊" },
    { id: "ABI", label: "ABI & Selector Inspector", icon: "⚡" },
    { id: "INITIALIZER", label: "Initializer & Access Control", icon: "🛡️" },
    { id: "CTVD", label: "CTVD & Slither Graph", icon: "🕸️" },
    { id: "FOUNDRY", label: "Behavioural & Foundry", icon: "🧪" },
    { id: "MANIFEST", label: "Safety Manifest", icon: "📜" },
    { id: "GOVERNANCE", label: "Decision & Governance", icon: "🏛️" }
  ];

  return (
    <div className="min-h-screen flex bg-[#070a12] text-slate-100 font-sans selection:bg-blue-600 selection:text-white">
      {/* Left Sidebar */}
      <Sidebar
        activeNav={activeNav}
        setActiveNav={(nav) => {
          setActiveNav(nav);
          if (nav === "my-upgrades") {
            setViewMode("LANDING");
          } else if (nav === "governance") {
            setViewMode("ANALYSIS");
            setActiveAnalysisTab("GOVERNANCE");
          }
        }}
        onNewUpgrade={() => {
          setViewMode("LANDING");
          setTimeout(() => {
            document.getElementById("start-upgrade-form")?.scrollIntoView({ behavior: "smooth" });
          }, 100);
        }}
        onOpenExplorer={() => setIsExplorerModalOpen(true)}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        onOpenReport={() => setIsReportModalOpen(true)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header Navigation */}
        <HeaderNav
          activeTab={activeTopTab}
          setActiveTab={(tab) => {
            setActiveTopTab(tab);
            if (tab === "home") {
              setViewMode("LANDING");
              window.scrollTo({ top: 0, behavior: "smooth" });
            } else if (tab === "upgrade") {
              setViewMode("LANDING");
              setTimeout(() => {
                document.getElementById("start-upgrade-form")?.scrollIntoView({ behavior: "smooth" });
              }, 100);
            } else if (tab === "dashboard") {
              setViewMode("ANALYSIS");
              if (!verificationResult) handleRunVerification();
            } else if (tab === "governance") {
              setViewMode("ANALYSIS");
              setActiveAnalysisTab("GOVERNANCE");
            }
          }}
          selectedNetwork={selectedNetwork}
          setSelectedNetwork={setSelectedNetwork}
          backendOnline={backendOnline}
          onOpenExplorer={() => setIsExplorerModalOpen(true)}
          onOpenDocs={() => setIsDocsModalOpen(true)}
        />

        {/* Network Validation Warning Banner */}
        <NetworkValidationBanner />

        {/* Mode Switcher Bar */}
        <div className="bg-[#090d16] border-b border-slate-800/80 px-6 py-2 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setViewMode("LANDING")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === "LANDING"
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              Dashboard Overview
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode("ANALYSIS");
                if (!verificationResult) handleRunVerification();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === "ANALYSIS"
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              8-Point Verification Engine
            </button>
          </div>

          {/* Scenario Preset Switcher */}
          <div className="flex items-center space-x-2">
            <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">Scenario Preset:</span>
            <button
              type="button"
              onClick={() => {
                setActiveScenario("SAFE");
                setVerificationResult(null);
                setV1ContractName("MockVaultV1.sol");
                setV2ContractName("MockVaultV2.sol");
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-all ${
                activeScenario === "SAFE"
                  ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                  : "bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200"
              }`}
            >
              ✓ Safe V1→V2
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveScenario("UNSAFE");
                setVerificationResult(null);
                setV1ContractName("MockVaultV1.sol");
                setV2ContractName("MockVaultV2_Broken.sol");
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-all ${
                activeScenario === "UNSAFE"
                  ? "bg-rose-500/20 text-rose-400 border-rose-500/40"
                  : "bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200"
              }`}
            >
              ⚠️ Vulnerable V1→V2
            </button>
            <button
              type="button"
              onClick={() => setIsCustomCodeModalOpen(true)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-all ${
                activeScenario === "CUSTOM"
                  ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40"
                  : "bg-slate-900 text-cyan-400 border-slate-800 hover:border-slate-700"
              }`}
            >
              Custom Code
            </button>
          </div>
        </div>

        {/* View Mode 1: Main Landing Dashboard */}
        {viewMode === "LANDING" && (
          <main className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
            {/* Hero Banner Section */}
            <HeroSection />

            {/* Middle Section: Start Upgrade Form + How It Works Stepper */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <StartUpgradeForm
                  proxyAddress={proxyAddress}
                  setProxyAddress={setProxyAddress}
                  v1Address={v1Address}
                  setV1Address={setV1Address}
                  v2Address={v2Address}
                  setV2Address={setV2Address}
                  selectedNetwork={selectedNetwork}
                  setSelectedNetwork={setSelectedNetwork}
                  activeScenario={activeScenario}
                  onSelectScenario={(s) => {
                    setActiveScenario(s);
                    setVerificationResult(null);
                    setV1ContractName("MockVaultV1.sol");
                    setV2ContractName(s === "SAFE" ? "MockVaultV2.sol" : "MockVaultV2_Broken.sol");
                  }}
                  onOpenCustomCode={() => setIsCustomCodeModalOpen(true)}
                  verifyOnchain={verifyOnchain}
                  setVerifyOnchain={setVerifyOnchain}
                  onAnalyze={() => handleRunVerification()}
                  isVerifying={isVerifying}
                />
              </div>
              <div className="lg:col-span-1">
                <HowItWorksStepper />
              </div>
            </div>

            {/* Bottom Section: Recent Upgrades Table + Security Statistics Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <RecentUpgradesTable
                  proposals={proposals}
                  onSelectProposal={(item) => {
                    setProxyAddress(item.proxy_address);
                    if (item.v1_address) setV1Address(item.v1_address);
                    if (item.v2_address) setV2Address(item.v2_address);
                    if (item.network) setSelectedNetwork(item.network);
                    setV1ContractName(item.v1_contract_name || "MockVaultV1.sol");
                    setV2ContractName(item.v2_contract_name || "MockVaultV2.sol");
                    setProposalId(item.id);
                    setSignatures((item.signatures || []).map((s) => s.signer_address));
                    setTimelockStatus(
                      item.status === "UPGRADE_EXECUTED"
                        ? "UPGRADE_EXECUTED"
                        : item.timelock_status === "SCHEDULED"
                        ? "TIMELOCK_SCHEDULED"
                        : "IDLE"
                    );
                    if (item.verification_data) {
                      setVerificationResult(item.verification_data);
                      setViewMode("ANALYSIS");
                      setActiveAnalysisTab("OVERVIEW");
                    } else {
                      handleRunVerification(undefined, undefined, undefined, {
                        proxy: item.proxy_address,
                        v1: item.v1_address,
                        v2: item.v2_address,
                        network: item.network
                      });
                    }
                  }}
                />
              </div>
              <div className="lg:col-span-1">
                <SecurityStats
                  totalUpgrades={stats.total_upgrades}
                  executedCount={stats.executed}
                  blockedCount={stats.blocked}
                  pendingCount={stats.pending}
                />
              </div>
            </div>
          </main>
        )}

        {/* View Mode 2: Detailed 8-Point Safety Engine Workspace */}
        {viewMode === "ANALYSIS" && (
          <main className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
            {/* Tab Navigation */}
            <div className="flex space-x-2 border-b border-slate-800/80 pb-3 overflow-x-auto scrollbar-none">
              {analysisTabList.map((tab) => {
                const isActive = activeAnalysisTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveAnalysisTab(tab.id)}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center space-x-2 border ${
                      isActive
                        ? "bg-blue-600/20 text-blue-400 border-blue-500/50 shadow-lg shadow-blue-500/10"
                        : "bg-slate-900/40 text-slate-400 border-slate-800/60 hover:text-slate-200 hover:border-slate-700"
                    }`}
                  >
                    <span>{tab.icon}</span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Backend Offline Alert for Custom Code */}
            {apiError && (
              <div className="bg-amber-950/50 border border-amber-500/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-200">
                <div className="space-y-1">
                  <span className="font-bold text-amber-300 block">⚠️ Backend Engine Unreachable</span>
                  <span>{apiError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRunVerification()}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold shrink-0"
                >
                  Retry Analysis
                </button>
              </div>
            )}

            {/* Tab 1: Overview */}
            {activeAnalysisTab === "OVERVIEW" && (
              <VerificationOverview
                verificationResult={verificationResult}
                isVerifying={isVerifying}
                onRunVerification={() => handleRunVerification()}
                onSelectTab={(t) => setActiveAnalysisTab(t)}
                proxyAddress={proxyAddress}
                setProxyAddress={setProxyAddress}
                v1Name={v1ContractName}
                v2Name={v2ContractName}
                timelockStatus={timelockStatus}
              />
            )}

            {/* Tab 2: Storage Diff */}
            {activeAnalysisTab === "STORAGE" && (
              <StorageDiffVisualizer
                v1Storage={v1Storage}
                v2Storage={v2Storage}
                storageResult={verificationResult?.storage}
                activeScenario={activeScenario}
              />
            )}

            {/* Tab 3: ABI Inspector */}
            {activeAnalysisTab === "ABI" && (
              <AbiInspector
                v1Abi={v1Abi}
                v2Abi={v2Abi}
                abiResult={verificationResult?.abi}
                activeScenario={activeScenario}
              />
            )}

            {/* Tab 4: Initializer Guard */}
            {activeAnalysisTab === "INITIALIZER" && (
              <InitializerGuard
                verificationResult={verificationResult}
                activeScenario={activeScenario}
              />
            )}

            {/* Tab 5: CTVD & Slither Graph */}
            {activeAnalysisTab === "CTVD" && (
              <CtvdVulnerabilityViewer
                verificationResult={verificationResult}
                activeScenario={activeScenario}
              />
            )}

            {/* Tab 6: Foundry Test Runner */}
            {activeAnalysisTab === "FOUNDRY" && (
              <FoundryTestRunner
                verificationResult={verificationResult}
                activeScenario={activeScenario}
                onRunVerification={() => handleRunVerification()}
              />
            )}

            {/* Tab 7: Manifest Viewer */}
            {activeAnalysisTab === "MANIFEST" && (
              <ManifestViewer verificationResult={verificationResult} apiBase={apiBase} />
            )}

            {/* Tab 8: Governance Portal */}
            {activeAnalysisTab === "GOVERNANCE" && (
              <GovernancePortal
                verificationResult={verificationResult}
                signatures={signatures}
                onSignProposal={handleSignProposal}
                timelockStatus={timelockStatus}
                setTimelockStatus={(st) => {
                  setTimelockStatus(st);
                  refreshHistory(apiBase);
                }}
                proposalId={proposalId}
                proxyAddress={proxyAddress}
                v2Address={v2Address}
                onDeployedAddresses={(addrs) => {
                  setProxyAddress(addrs.proxy);
                  setV1Address(addrs.v1);
                  setV2Address(addrs.v2);
                  setSelectedNetwork("Sepolia Testnet");
                }}
                backendOnline={backendOnline}
                apiBase={apiBase}
              />
            )}
          </main>
        )}
      </div>

      {/* Modals */}
      <CustomCodeModal
        isOpen={isCustomCodeModalOpen}
        onClose={() => setIsCustomCodeModalOpen(false)}
        onAnalyzeCustomCode={handleAnalyzeCustomCode}
        apiBase={apiBase}
        selectedNetwork={selectedNetwork}
      />

      <AuditReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        verificationResult={verificationResult}
        proxyAddress={proxyAddress}
        network={selectedNetwork}
      />

      <ContractExplorerModal
        isOpen={isExplorerModalOpen}
        onClose={() => setIsExplorerModalOpen(false)}
        onSelectContract={(c) => {
          setProxyAddress(c.proxy);
          setV1Address(c.v1);
          setV2Address(c.v2);
          setSelectedNetwork(c.network);
          handleRunVerification(undefined, undefined, undefined, c);
        }}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        backendOnline={backendOnline}
        apiUrl={apiBase}
        verifyOnchain={verifyOnchain}
        onSaveSettings={(cfg) => {
          setApiBase(cfg.apiUrl);
          setVerifyOnchain(cfg.verifyOnchain);
          fetch(`${cfg.apiUrl}/`)
            .then((res) => {
              if (res.ok) {
                setBackendOnline(true);
                refreshHistory(cfg.apiUrl);
              }
            })
            .catch(() => setBackendOnline(false));
        }}
      />

      <DocumentationModal
        isOpen={isDocsModalOpen}
        onClose={() => setIsDocsModalOpen(false)}
      />
    </div>
  );
}