"use client";

import React, { useState } from "react";
import { CODE_SNIPPET_V1, CODE_SNIPPET_V2_SAFE, CODE_SNIPPET_V2_UNSAFE } from "../data/mockData";

interface CustomCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAnalyzeCustomCode: (v1Code: string, v2Code: string) => void;
}

export default function CustomCodeModal({
  isOpen,
  onClose,
  onAnalyzeCustomCode
}: CustomCodeModalProps) {
  const [v1Code, setV1Code] = useState<string>(CODE_SNIPPET_V1);
  const [v2Code, setV2Code] = useState<string>(CODE_SNIPPET_V2_SAFE);

  if (!isOpen) return null;

  const handleLoadUnsafePreset = () => {
    setV2Code(CODE_SNIPPET_V2_UNSAFE);
  };

  const handleLoadSafePreset = () => {
    setV2Code(CODE_SNIPPET_V2_SAFE);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#090d16] border border-slate-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-white flex items-center space-x-2">
              <span>Custom Solidity Source Code Analysis</span>
            </h3>
            <p className="text-xs text-slate-400">
              Paste or edit V1 and V2 Solidity source code to run the 8-Point Security Analysis Engine.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white text-xl font-bold p-1"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300">Quick Presets:</span>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handleLoadSafePreset}
                className="px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-bold hover:bg-emerald-500/30 transition-all"
              >
                Load Safe V2 Preset
              </button>
              <button
                type="button"
                onClick={handleLoadUnsafePreset}
                className="px-3 py-1 rounded-lg bg-rose-500/20 text-rose-400 border border-rose-500/40 text-xs font-bold hover:bg-rose-500/30 transition-all"
              >
                Load Vulnerable V2 Preset
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* V1 Code Editor */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase">
                Implementation V1 Source Code:
              </label>
              <textarea
                value={v1Code}
                onChange={(e) => setV1Code(e.target.value)}
                rows={14}
                className="w-full bg-black/90 border border-slate-800 text-cyan-300 font-mono text-xs p-3 rounded-xl outline-none focus:border-cyan-500 leading-relaxed"
              />
            </div>

            {/* V2 Code Editor */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase">
                Target V2 Upgrade Source Code:
              </label>
              <textarea
                value={v2Code}
                onChange={(e) => setV2Code(e.target.value)}
                rows={14}
                className="w-full bg-black/90 border border-slate-800 text-emerald-300 font-mono text-xs p-3 rounded-xl outline-none focus:border-emerald-500 leading-relaxed"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-end space-x-3 bg-slate-950">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 text-xs font-bold hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onAnalyzeCustomCode(v1Code, v2Code);
              onClose();
            }}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs shadow-lg shadow-blue-600/20"
          >
            Analyze Custom Contracts
          </button>
        </div>
      </div>
    </div>
  );
}
