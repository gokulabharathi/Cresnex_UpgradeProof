"use client";

import React from "react";

interface RecentUpgradesTableProps {
  onSelectUpgrade?: (proxy: string) => void;
}

export default function RecentUpgradesTable({ onSelectUpgrade }: RecentUpgradesTableProps) {
  const recentUpgrades = [
    { id: 1, proxy: "0x12a3...9f4b", impl: "0xabcd...5678", status: "Executed", statusColor: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30", date: "2024-12-10" },
    { id: 2, proxy: "0x98ef...4456", impl: "0x1111...2222", status: "Pending", statusColor: "bg-amber-500/10 text-amber-400 border-amber-500/30", date: "2024-12-09" },
    { id: 3, proxy: "0xaabb...7788", impl: "0xdead...beef", status: "Blocked", statusColor: "bg-rose-500/10 text-rose-400 border-rose-500/30", date: "2024-12-08" },
    { id: 4, proxy: "0x5566...9900", impl: "0x1234...abcd", status: "Executed", statusColor: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30", date: "2024-12-05" }
  ];

  return (
    <div className="rounded-2xl bg-[#0b0f19]/90 border border-slate-800/90 p-6 space-y-4 shadow-xl backdrop-blur-md">
      {/* Table Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="font-extrabold text-base text-slate-100">
            Recent Upgrades
          </h3>
        </div>

        <button type="button" className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors flex items-center space-x-1">
          <span>View All</span>
          <span>→</span>
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold text-[11px] uppercase tracking-wider">
              <th className="py-2.5 px-3">#</th>
              <th className="py-2.5 px-3">Proxy</th>
              <th className="py-2.5 px-3">New Implementation</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Date</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono">
            {recentUpgrades.map((item) => (
              <tr key={item.id} className="hover:bg-slate-900/50 transition-colors">
                <td className="py-3 px-3 text-slate-400 font-sans">{item.id}</td>
                <td className="py-3 px-3 text-slate-200">{item.proxy}</td>
                <td className="py-3 px-3 text-slate-300">{item.impl}</td>
                <td className="py-3 px-3 font-sans">
                  <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-[10px] font-bold border ${item.statusColor}`}>
                    <span className="h-1.5 w-1.5 rounded-full fill-current"></span>
                    <span>{item.status}</span>
                  </span>
                </td>
                <td className="py-3 px-3 text-slate-400 font-sans">{item.date}</td>
                <td className="py-3 px-3 text-right font-sans">
                  <button
                    type="button"
                    onClick={() => onSelectUpgrade?.(item.proxy)}
                    className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
