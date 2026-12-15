"use client";

import React, { useState } from "react";
import { LiveProposalItem } from "../types";

interface RecentUpgradesTableProps {
  proposals: LiveProposalItem[];
  onSelectProposal: (proposal: LiveProposalItem) => void;
}

function shortAddr(addr: string): string {
  if (!addr || addr.length < 12) return addr || "N/A";
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

function statusBadge(item: LiveProposalItem): { label: string; color: string } {
  if (item.status === "UPGRADE_EXECUTED") {
    return { label: "Executed", color: "bg-purple-500/15 text-purple-300 border-purple-500/30" };
  }
  if (item.status === "SCHEDULED_IN_TIMELOCK") {
    return { label: "Timelocked", color: "bg-amber-500/15 text-amber-300 border-amber-500/30" };
  }
  if (item.decision === "BLOCK" || item.status === "REJECTED_UNSAFE") {
    return { label: "BLOCK", color: "bg-rose-500/15 text-rose-400 border-rose-500/30" };
  }
  if (item.decision === "WARNING" || item.status === "WARNING_REVIEW_REQUIRED") {
    return { label: "WARNING", color: "bg-amber-500/15 text-amber-400 border-amber-500/30" };
  }
  return { label: "PASS", color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" };
}

export default function RecentUpgradesTable({ proposals, onSelectProposal }: RecentUpgradesTableProps) {
  const [showAll, setShowAll] = useState(false);

  const displayed = showAll ? proposals : proposals.slice(0, 5);

  return (
    <div className="rounded-2xl bg-[#0b0f19]/90 border border-slate-800/90 p-6 space-y-4 shadow-xl backdrop-blur-md">
      {/* Table Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="font-extrabold text-base text-slate-100">
            Recent Upgrades ({proposals.length})
          </h3>
        </div>

        {proposals.length > 5 && (
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors flex items-center space-x-1"
          >
            <span>{showAll ? "Show Less" : "View All"}</span>
            <span>→</span>
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold text-[11px] uppercase tracking-wider">
              <th className="py-2.5 px-3">#</th>
              <th className="py-2.5 px-3">Proxy</th>
              <th className="py-2.5 px-3">V2 Target</th>
              <th className="py-2.5 px-3">Decision</th>
              <th className="py-2.5 px-3">Date</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono">
            {displayed.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-6 px-3 text-center text-slate-400 font-sans">
                  No upgrades verified yet. Click <span className="text-blue-400 font-semibold">Analyze Upgrade Security</span> above to run your first 8-point audit.
                </td>
              </tr>
            ) : (
              displayed.map((item, idx) => {
                const badge = statusBadge(item);
                const dateLabel = item.created_at ? item.created_at.slice(0, 10) : "Today";
                return (
                  <tr key={item.id} className="hover:bg-slate-900/50 transition-colors">
                    <td className="py-3 px-3 text-slate-400 font-sans">{idx + 1}</td>
                    <td className="py-3 px-3 text-slate-200" title={item.proxy_address}>
                      {shortAddr(item.proxy_address)}
                    </td>
                    <td className="py-3 px-3 text-slate-300" title={item.v2_address || item.v2_contract_name}>
                      {item.v2_address ? shortAddr(item.v2_address) : item.v2_contract_name}
                    </td>
                    <td className="py-3 px-3 font-sans">
                      <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-[10px] font-bold border ${badge.color}`}>
                        <span>{badge.label}</span>
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-400 font-sans">{dateLabel}</td>
                    <td className="py-3 px-3 text-right font-sans">
                      <button
                        type="button"
                        onClick={() => onSelectProposal(item)}
                        className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
