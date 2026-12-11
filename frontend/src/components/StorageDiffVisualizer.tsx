"use client";

import React, { useState } from "react";
import { StorageItem, StorageDiffResult, ScenarioType } from "../types";

interface StorageDiffVisualizerProps {
  v1Storage: StorageItem[];
  v2Storage: StorageItem[];
  storageResult?: StorageDiffResult;
  activeScenario: ScenarioType;
}

export default function StorageDiffVisualizer({
  v1Storage,
  v2Storage,
  storageResult,
  activeScenario
}: StorageDiffVisualizerProps) {
  const [viewMode, setViewMode] = useState<"MATRIX" | "JSON">("MATRIX");
  const [slotFilter, setSlotFilter] = useState<"ALL" | "COLLISIONS" | "APPENDED">("ALL");

  const isSafe = storageResult ? storageResult.is_safe : activeScenario !== "UNSAFE";
  const hasCollisions = storageResult
    ? storageResult.collisions.length > 0 || storageResult.removed.length > 0
    : activeScenario === "UNSAFE";

  const collisionLabels = new Set((storageResult?.collisions || []).map((c) => c.label));
  const appendedLabels = new Set((storageResult?.appended || []).map((a) => a.label));
  const v1Map = new Map(v1Storage.map((s) => [s.label, s]));

  return (
    <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-6">
      {/* Header controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-bold text-slate-100">Visual Storage Slot Comparison Matrix</h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                isSafe
                  ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                  : "bg-rose-500/20 text-rose-400 border-rose-500/30"
              }`}
            >
              {isSafe ? "Layout Preserved (Safe)" : "Slot Collision Detected (Unsafe)"}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Tracks state variable slot allocations, type alignments, and storage gap shrink (`__gap`) from Slot 0 to Slot 49.
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setViewMode("MATRIX")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              viewMode === "MATRIX" ? "bg-blue-600 text-white shadow-md" : "text-slate-400 hover:text-white"
            }`}
          >
            Visual Matrix
          </button>
          <button
            type="button"
            onClick={() => setViewMode("JSON")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              viewMode === "JSON" ? "bg-blue-600 text-white shadow-md" : "text-slate-400 hover:text-white"
            }`}
          >
            Raw Storage JSON
          </button>
        </div>
      </div>

      {/* Collision Alert Banner */}
      {hasCollisions && (
        <div className="bg-rose-950/40 border border-rose-500/50 rounded-xl p-4 flex items-start space-x-3 text-rose-200 text-xs">
          <div className="text-xl">🚨</div>
          <div className="space-y-1">
            <h4 className="font-bold text-sm text-rose-300">Storage Layout Overwrite Hazard Detected!</h4>
            <p>
              Modifying existing variable slot order or inserting new state variables before legacy slots causes catastrophic state corruption when existing contract storage is read by V2.
            </p>
            {storageResult && (storageResult.collisions.length > 0 || storageResult.removed.length > 0) && (
              <ul className="pt-1 space-y-0.5 text-[11px] text-rose-300 font-mono">
                {storageResult.collisions.map((c, idx) => (
                  <li key={`col-${idx}`}>• {c.issue}</li>
                ))}
                {storageResult.removed.map((r, idx) => (
                  <li key={`rem-${idx}`}>• {r.issue}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {viewMode === "MATRIX" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* V1 Layout Column */}
          <div className="space-y-3">
            <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-xl px-4 py-2.5">
              <span className="text-xs font-bold text-slate-200">Implementation V1 Layout</span>
              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/50 px-2 py-0.5 rounded border border-cyan-800">
                {v1Storage.length} State Variables
              </span>
            </div>

            <div className="space-y-2">
              {v1Storage.map((slot, i) => (
                <div
                  key={i}
                  className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between font-mono text-xs hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <span className="px-2 py-1 rounded bg-slate-800 text-slate-300 text-[10px] font-bold border border-slate-700">
                      Slot {slot.slot}
                    </span>
                    <span className="text-cyan-400 font-bold">{slot.label}</span>
                  </div>
                  <span className="text-slate-400 text-[11px] font-semibold">{slot.type}</span>
                </div>
              ))}
            </div>
          </div>

          {/* V2 Layout Column */}
          <div className="space-y-3">
            <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-xl px-4 py-2.5">
              <span className="text-xs font-bold text-slate-200">Target V2 Upgrade Layout</span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                  isSafe
                    ? "text-emerald-400 bg-emerald-950/50 border-emerald-800"
                    : "text-rose-400 bg-rose-950/50 border-rose-800"
                }`}
              >
                {isSafe ? "Layout Compatible" : "Shift / Collision"}
              </span>
            </div>

            <div className="space-y-2">
              {v2Storage.map((slot, i) => {
                const v1Match = v1Map.get(slot.label);
                const isGapAdjusted = slot.label.includes("__gap") && v1Match && v1Match.slot !== slot.slot;
                const isShifted =
                  !slot.label.includes("__gap") &&
                  ((v1Match && (v1Match.slot !== slot.slot || v1Match.offset !== slot.offset)) ||
                    (collisionLabels.has(slot.label) && Boolean(v1Match)));
                const isCollision =
                  collisionLabels.has(slot.label) && !v1Match;
                const isAppended =
                  appendedLabels.has(slot.label) ||
                  (!storageResult && activeScenario === "SAFE" && !v1Match && !slot.label.includes("__gap"));

                if (slotFilter === "COLLISIONS" && !isCollision && !isShifted) return null;
                if (slotFilter === "APPENDED" && !isAppended) return null;

                return (
                  <div
                    key={i}
                    className={`rounded-xl p-3.5 flex items-center justify-between font-mono text-xs border transition-all ${
                      isCollision
                        ? "bg-rose-950/40 border-rose-500/80 text-rose-200 shadow-md shadow-rose-900/20 animate-pulse"
                        : isShifted
                        ? "bg-amber-950/30 border-amber-500/60 text-amber-200"
                        : isAppended
                        ? "bg-emerald-950/30 border-emerald-500/60 text-emerald-200 shadow-md shadow-emerald-900/10"
                        : isGapAdjusted
                        ? "bg-blue-950/20 border-blue-500/40 text-blue-300"
                        : "bg-slate-900/80 border-slate-800 text-slate-300"
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <span className="px-2 py-1 rounded bg-slate-800 text-slate-200 text-[10px] font-bold border border-slate-700">
                        Slot {slot.slot}
                      </span>
                      <span className="font-bold">{slot.label}</span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <span className="text-slate-400 text-[11px] hidden sm:inline">{slot.type}</span>
                      {isCollision && (
                        <span className="px-2 py-0.5 rounded bg-rose-500 text-white text-[10px] font-extrabold uppercase tracking-wide">
                          SLOT OVERWRITE
                        </span>
                      )}
                      {isShifted && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold">
                          SHIFTED
                        </span>
                      )}
                      {isAppended && (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                          GAP APPENDED
                        </span>
                      )}
                      {isGapAdjusted && (
                        <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/40 text-[10px] font-bold">
                          GAP ADJUSTED
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-400">V1 Storage Layout Schema:</span>
            <div className="bg-black/90 border border-slate-800 rounded-xl p-4 font-mono text-xs text-cyan-300 overflow-x-auto max-h-96">
              <pre>{JSON.stringify(v1Storage, null, 2)}</pre>
            </div>
          </div>
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-400">V2 Storage Layout Schema:</span>
            <div className="bg-black/90 border border-slate-800 rounded-xl p-4 font-mono text-xs text-emerald-300 overflow-x-auto max-h-96">
              <pre>{JSON.stringify(v2Storage, null, 2)}</pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
