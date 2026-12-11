"use client";

import React, { useState, useEffect } from "react";
import { ScenarioType, TabType, VerificationData, StorageItem, ABIItem } from "../types";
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

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [verificationResult, setVerificationResult] = useState<VerificationData | null>(null);
  const [backendOnline, setBackendOnline] = useState<boolean>(false);
  const [proposalId, setProposalId] = useState<string | null>(null);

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

  // Check if FastAPI backend is online on mount
  useEffect(() => {
    fetch(`${API_BASE}/`)
      .then((res) => {
        if (res.ok) setBackendOnline(true);
      })
      .catch(() => setBackendOnline(false));
  }, [API_BASE]);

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
    overrideV2Code?: string
  ) => {
    const scenario = overrideScenario ?? activeScenario;
    setIsVerifying(true);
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
        proxy_address: proxyAddress,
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
        parse_from_source: isCustom
      };

      const res = await fetch(`${API_BASE}/api/contracts/verify-upgrade`, {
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
          return;
        }
      }
    } catch (e) {
      console.warn("Backend API error, falling back to local engine", e);
    }

    // Fallback simulation delay when backend is offline
    setTimeout(() => {
      if (scenario === "SAFE") {
        setVerificationResult(SAFE_VERIFICATION_RESULT);
      } else {
        setVerificationResult(UNSAFE_VERIFICATION_RESULT);
      }
      setIsVerifying(false);
    }, 800);
  };

  const handleSignProposal = async (signerAddress: string, signature = "eip712-signature") => {
    if (backendOnline && proposalId) {
      try {
        await fetch(`${API_BASE}/api/contracts/governance/sign`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            proposal_id: proposalId,
            signer_address: signerAddress,
            signature
          })
        });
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
    { id: "FOUNDRY", label: "Foundry Fuzzing Suite", icon: "🧪" },
    { id: "MANIFEST", label: "Safety Manifest", icon: "📜" },
    { id: "GOVERNANCE", label: "Multi-Sig & Timelock", icon: "🏛️" }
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
                  onSelectUpgrade={(p) => {
                    setProxyAddress(p);
                    handleRunVerification();
                  }}
                />
              </div>
              <div className="lg:col-span-1">
                <SecurityStats />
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

            {/* Tab 5: Foundry Test Runner */}
            {activeAnalysisTab === "FOUNDRY" && (
              <FoundryTestRunner
                verificationResult={verificationResult}
                activeScenario={activeScenario}
                onRunVerification={() => handleRunVerification()}
              />
            )}

            {/* Tab 6: Manifest Viewer */}
            {activeAnalysisTab === "MANIFEST" && (
              <ManifestViewer verificationResult={verificationResult} />
            )}

            {/* Tab 7: Governance Portal */}
            {activeAnalysisTab === "GOVERNANCE" && (
              <GovernancePortal
                verificationResult={verificationResult}
                signatures={signatures}
                onSignProposal={handleSignProposal}
                timelockStatus={timelockStatus}
                setTimelockStatus={setTimelockStatus}
                proposalId={proposalId}
                backendOnline={backendOnline}
                apiBase={API_BASE}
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
        onSelectProxy={(p) => {
          setProxyAddress(p);
          handleRunVerification();
        }}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        backendOnline={backendOnline}
      />

      <DocumentationModal
        isOpen={isDocsModalOpen}
        onClose={() => setIsDocsModalOpen(false)}
      />
    </div>
  );
}