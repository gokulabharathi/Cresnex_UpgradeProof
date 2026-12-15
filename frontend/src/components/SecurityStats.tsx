"use client";

import React from "react";

interface SecurityStatsProps {
  totalUpgrades: number;
  executedCount: number;
  blockedCount: number;
  pendingCount: number;
}

export default function SecurityStats({
  totalUpgrades,
  executedCount,
  blockedCount,
  pendingCount
}: SecurityStatsProps) {
  const stats = [
    {
      value: String(totalUpgrades),
      label: "Total Upgrades Analyzed",
      icon: (
        <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      bg: "bg-blue-600/10 border-blue-500/20"
    },
    {
      value: String(executedCount),
      label: "Passed / Executed",
      icon: (
        <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      bg: "bg-emerald-600/10 border-emerald-500/20"
    },
    {
      value: String(blockedCount),
      label: "Blocked (Unsafe)",
      icon: (
        <svg className="w-5 h-5 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      ),
      bg: "bg-rose-600/10 border-rose-500/20"
    },
    {
      value: String(pendingCount),
      label: "Pending / Warning",
      icon: (
        <svg className="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      bg: "bg-amber-600/10 border-amber-500/20"
    }
  ];

  return (
    <div className="rounded-2xl bg-[#0b0f19]/90 border border-slate-800/90 p-6 space-y-5 shadow-xl backdrop-blur-md flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center space-x-2">
        <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 012-2h2a2 2 0 012 2v6a2 2 0 01-2 2h-2a2 2 0 01-2-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
        <h3 className="font-extrabold text-base text-slate-100">
          Security Statistics
        </h3>
      </div>

      {/* 2x2 Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        {stats.map((stat, idx) => (
          <div key={idx} className={`p-4 rounded-xl border ${stat.bg} flex flex-col justify-between space-y-2`}>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-extrabold text-slate-100">{stat.value}</span>
              <div className="p-2 rounded-lg bg-slate-900/60">{stat.icon}</div>
            </div>
            <p className="text-[11px] font-semibold text-slate-400 leading-tight">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      {/* Bottom Quote Block */}
      <div className="rounded-xl p-4 bg-slate-900/60 border border-slate-800/80 flex items-start space-x-3">
        <span className="text-2xl text-blue-400 font-serif leading-none">“</span>
        <div className="space-y-1">
          <p className="text-xs italic text-slate-300">
            Security is not a feature, it&apos;s a foundation.
          </p>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            — Cresnex UpgradeProof
          </p>
        </div>
      </div>
    </div>
  );
}
