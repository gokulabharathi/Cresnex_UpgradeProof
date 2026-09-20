"use client";

import React from "react";

export default function HeroSection() {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b0f1a] via-[#0e1426] to-[#0c1222] border border-slate-800/80 p-6 md:p-8 flex flex-col lg:flex-row items-center justify-between gap-8 shadow-2xl">
      {/* Background ambient lighting */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 right-10 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

      {/* Hero Left Content */}
      <div className="space-y-4 max-w-2xl relative z-10">
        {/* Top Green Badge */}
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-bold text-emerald-400 tracking-wide uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>SECURE</span>
          <span>•</span>
          <span>TRANSPARENT</span>
          <span>•</span>
          <span>ON-CHAIN ENFORCED</span>
        </div>

        {/* Hero Title */}
        <h1 className="text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
          Cresnex{" "}
          <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
            UpgradeProof
          </span>
        </h1>

        {/* Tagline */}
        <h2 className="text-lg md:text-xl font-bold text-slate-200">
          Validate. Prove. Govern. Upgrade Safely.
        </h2>

        {/* Description */}
        <p className="text-xs md:text-sm text-slate-400 leading-relaxed max-w-xl">
          A security validation and enforcement framework for upgradeable smart contracts. Analyze your upgrade, generate verifiable safety evidence, and execute with confidence.
        </p>
      </div>

      {/* Hero Right: 3D Holographic Isometric Shield Graphic */}
      <div className="relative w-72 h-56 shrink-0 flex items-center justify-center">
        {/* Floating Node Tag 1: Analyze */}
        <div className="absolute top-8 left-0 px-3 py-1 rounded-lg bg-blue-900/40 border border-blue-500/40 backdrop-blur-md text-[11px] font-bold text-blue-300 shadow-lg flex items-center space-x-1 animate-bounce duration-1000">
          <span>⚡ Analyze</span>
        </div>

        {/* Floating Node Tag 2: Prove */}
        <div className="absolute top-2 right-4 px-3 py-1 rounded-lg bg-indigo-900/40 border border-indigo-500/40 backdrop-blur-md text-[11px] font-bold text-indigo-300 shadow-lg flex items-center space-x-1">
          <span>📜 Prove</span>
        </div>

        {/* Floating Node Tag 3: Govern */}
        <div className="absolute bottom-10 right-0 px-3 py-1 rounded-lg bg-cyan-900/40 border border-cyan-500/40 backdrop-blur-md text-[11px] font-bold text-cyan-300 shadow-lg flex items-center space-x-1">
          <span>🏛️ Govern</span>
        </div>

        {/* Floating Node Tag 4: Execute */}
        <div className="absolute bottom-2 left-6 px-3 py-1 rounded-lg bg-emerald-900/40 border border-emerald-500/40 backdrop-blur-md text-[11px] font-bold text-emerald-300 shadow-lg flex items-center space-x-1">
          <span>🚀 Execute</span>
        </div>

        {/* 3D Isometric Cube / Shield Container */}
        <div className="relative group">
          <div className="absolute -inset-4 bg-gradient-to-tr from-blue-600 via-cyan-400 to-indigo-600 rounded-3xl blur-xl opacity-40 group-hover:opacity-75 transition duration-500"></div>
          
          <svg className="w-44 h-44 text-blue-400 relative drop-shadow-[0_10px_25px_rgba(59,130,246,0.5)]" viewBox="0 0 200 200" fill="none">
            {/* Isometric Outer Cube Frame */}
            <path d="M100 20 L170 60 L170 140 L100 180 L30 140 L30 60 Z" stroke="url(#cube-grad)" strokeWidth="2.5" fill="rgba(15, 23, 42, 0.6)" />
            <path d="M100 20 L100 100 L170 140" stroke="url(#cube-grad)" strokeWidth="2" opacity="0.6" />
            <path d="M100 100 L30 140" stroke="url(#cube-grad)" strokeWidth="2" opacity="0.6" />
            <path d="M100 100 L100 180" stroke="url(#cube-grad)" strokeWidth="2" opacity="0.6" />

            {/* Inner Shield Badge */}
            <path d="M100 45 L140 68 L140 115 C140 140 100 155 100 155 C100 155 60 140 60 115 L60 68 Z" fill="url(#shield-fill)" stroke="#60a5fa" strokeWidth="2" />
            
            {/* Checkmark inside Shield */}
            <path d="M85 100 L95 110 L118 85" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />

            {/* Gradients */}
            <defs>
              <linearGradient id="cube-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#3b82f6" />
                <stop offset="50%" stopColor="#06b6d4" />
                <stop offset="100%" stopColor="#6366f1" />
              </linearGradient>
              <linearGradient id="shield-fill" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1e40af" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.7" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>
    </div>
  );
}
