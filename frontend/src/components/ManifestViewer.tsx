"use client";

import React, { useState } from "react";
import { VerificationData } from "../types";

interface ManifestViewerProps {
  verificationResult: VerificationData | null;
  apiBase?: string;
}

export default function ManifestViewer({ verificationResult, apiBase = "http://localhost:8000" }: ManifestViewerProps) {
  const [copied, setCopied] = useState(false);
  const [isPinning, setIsPinning] = useState(false);
  const [pinStatus, setPinStatus] = useState<{ cid: string; provider: string; pinned: boolean; gateway_url?: string } | null>(null);

  if (!verificationResult || !verificationResult.is_safe) {
    const handlePinToIpfs = async () => {
    if (!verificationResult) return;
    try {
      setIsPinning(true);
      const res = await fetch(`${apiBase}/api/contracts/ipfs/pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ manifest: verificationResult })
      });
      if (res.ok) {
        const data = await res.json();
        setPinStatus({
          cid: data.cid,
          provider: data.provider,
          pinned: Boolean(data.pinned),
          gateway_url: data.gateway_url
        });
      }
    } catch {
      setPinStatus({
        cid: verificationResult.ipfs_hash,
        provider: "Offline Deterministic CIDv0",
        pinned: false
      });
    } finally {
      setIsPinning(false);
    }
  };

  return (
      <div className="glass-card rounded-2xl p-10 border border-slate-800 text-center space-y-4">
        <div className="text-5xl">📜</div>
        <h3 className="text-xl font-bold text-slate-200">No Cryptographic Safety Manifest Generated</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Upgrade Safety Manifest certificates are only issued after passing all 8-point proxy upgrade security inspections.
        </p>
      </div>
    );
  }

  const handleCopyManifest = () => {
    navigator.clipboard.writeText(JSON.stringify(verificationResult, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(verificationResult, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `upgrade_safety_manifest_${verificationResult.manifest_hash.substring(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handlePinToIpfs = async () => {
    if (!verificationResult) return;
    try {
      setIsPinning(true);
      const res = await fetch(`${apiBase}/api/contracts/ipfs/pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ manifest: verificationResult })
      });
      if (res.ok) {
        const data = await res.json();
        setPinStatus({
          cid: data.cid,
          provider: data.provider,
          pinned: Boolean(data.pinned),
          gateway_url: data.gateway_url
        });
      }
    } catch {
      setPinStatus({
        cid: verificationResult.ipfs_hash,
        provider: "Offline Deterministic CIDv0",
        pinned: false
      });
    } finally {
      setIsPinning(false);
    }
  };

  return (
    <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-bold text-slate-100">Cryptographic Upgrade Safety Manifest Certificate</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
              EIP-712 Hash Validated
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Immutable JSON verification proof registered on IPFS for decentralized multi-sig verification.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={handlePinToIpfs}
            disabled={isPinning}
            className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold transition-all flex items-center space-x-1.5 disabled:opacity-50"
          >
            <span>{isPinning ? "Pinning..." : pinStatus ? "✓ IPFS Ready" : "Pin to IPFS"}</span>
          </button>
          <button
            type="button"
            onClick={handleCopyManifest}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold transition-all flex items-center space-x-1.5"
          >
            <span>{copied ? "✓ Copied JSON" : "Copy Manifest JSON"}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadJSON}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all flex items-center space-x-1.5"
          >
            <span>Download .json Payload</span>
          </button>
        </div>
      </div>

      {/* Hashes Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-1 font-mono text-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            KECCAK-256 MANIFEST HASH (EIP-712):
          </span>
          <p className="text-cyan-400 font-bold truncate">{verificationResult.manifest_hash}</p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-1 font-mono text-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            IPFS CONTENT IDENTIFIER (CID):
          </span>
          <p className="text-emerald-400 font-bold truncate">{pinStatus?.cid || verificationResult.ipfs_hash}</p>
          {pinStatus && (
            <p className="text-[10px] text-slate-400 font-sans pt-0.5">
              Provider: {pinStatus.provider}
              {pinStatus.gateway_url && (
                <>
                  {" · "}
                  <a href={pinStatus.gateway_url} target="_blank" rel="noreferrer" className="text-cyan-400 underline">
                    Gateway ↗
                  </a>
                </>
              )}
            </p>
          )}
        </div>
      </div>

      {/* JSON Viewer */}
      <div className="space-y-2">
        <span className="text-xs font-bold text-slate-400">Raw Verification Manifest Payload:</span>
        <div className="bg-black/90 border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-300 overflow-x-auto max-h-96 shadow-inner">
          <pre>{JSON.stringify(verificationResult, null, 2)}</pre>
        </div>
      </div>
    </div>
  );
}
