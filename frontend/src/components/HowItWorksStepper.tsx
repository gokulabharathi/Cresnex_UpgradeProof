"use client";

import React from "react";

export default function HowItWorksStepper() {
  const steps = [
    {
      num: 1,
      numBg: "bg-blue-600 text-white shadow-blue-500/30",
      title: "Analyze",
      desc: "Run storage, ABI, initializer, access control, CTVD and behavioral tests."
    },
    {
      num: 2,
      numBg: "bg-indigo-600 text-white shadow-indigo-500/30",
      title: "Generate Evidence",
      desc: "Combine results into a verifiable safety manifest."
    },
    {
      num: 3,
      numBg: "bg-emerald-600 text-white shadow-emerald-500/30",
      title: "Governance Approval",
      desc: "Request multi-party review and approval."
    },
    {
      num: 4,
      numBg: "bg-amber-600 text-white shadow-amber-500/30",
      title: "Timelock",
      desc: "Wait for the timelock period."
    },
    {
      num: 5,
      numBg: "bg-slate-700 text-slate-200 shadow-slate-700/30",
      title: "Execute",
      desc: "Upgrade is executed on-chain via UpgradeGate."
    }
  ];

  return (
    <div className="rounded-2xl bg-[#0b0f19]/90 border border-slate-800/90 p-6 space-y-5 shadow-xl backdrop-blur-md h-full flex flex-col justify-between">
      <h3 className="font-extrabold text-base text-slate-100">
        How It Works
      </h3>

      <div className="space-y-4">
        {steps.map((step) => (
          <div key={step.num} className="flex items-start space-x-3 group">
            <div className={`h-7 w-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-md ${step.numBg}`}>
              {step.num}
            </div>
            <div>
              <h4 className="font-bold text-xs text-slate-200 group-hover:text-blue-400 transition-colors">
                {step.title}
              </h4>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                {step.desc}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
