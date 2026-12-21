"use client";

import React from "react";
import { AlertCircle, ArrowRight, CheckCircle2, Info, Sparkles } from "lucide-react";
import { FacialAnalysis, HairAnalysis } from "@/lib/consultant-api";

interface AnalysisResultsStepProps {
  facial: FacialAnalysis;
  hair: HairAnalysis;
  onContinue: () => void;
}

export function AnalysisResultsStep({ facial, hair, onContinue }: AnalysisResultsStepProps) {
  const confPct = Math.round((facial.confidenceScore || 0) * 100);
  const hairConfPct = Math.round((hair.confidenceScore || 0) * 100);

  return (
    <div className="space-y-6">
      {/* Facial Structure Analysis */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#A97843] font-bold">
              Step 3 · Facial Structure Analysis
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#241710] capitalize">
              {facial.primaryFaceShape} {facial.isHybrid ? "· Hybrid Profile" : "Profile"}
            </h2>
            <p className="text-xs text-[#756257]">
              Analysed via {facial.aiProvider} ({facial.aiModel})
            </p>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-[#FFFDF9] border border-[#D9C8B3] text-right">
            <span className="text-[10px] font-mono uppercase text-[#9A8678] block">Confidence</span>
            <span className="text-lg font-mono font-bold text-[#241710]">
              {confPct}% · {facial.confidenceLevel}
            </span>
          </div>
        </div>

        <p className="text-sm text-[#36251D] leading-relaxed">{facial.explanation}</p>

        {facial.secondaryCharacteristics.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {facial.secondaryCharacteristics.map((trait, idx) => (
              <span
                key={idx}
                className="px-3 py-1 rounded-full text-xs bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3]"
              >
                {trait}
              </span>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {Object.entries(facial.proportions || {}).map(([k, v]) => (
            <div key={k} className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
              <span className="text-[10px] font-mono uppercase text-[#9A8678] block">
                {k.replace(/([A-Z])/g, " $1").trim()}
              </span>
              <span className="text-xs font-bold text-[#241710] capitalize mt-0.5 block">{String(v)}</span>
            </div>
          ))}
          <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
            <span className="text-[10px] font-mono uppercase text-[#9A8678] block">Hairline Shape</span>
            <span className="text-xs font-bold text-[#241710] capitalize mt-0.5 block">
              {(facial.hairlineShape || "Not clearly visible").replace(/_/g, " ")}
            </span>
          </div>
        </div>

        {facial.symmetryNotes && (
          <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-xs text-[#36251D] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#526B55] shrink-0 mt-0.5" />
            <span><strong>Symmetry:</strong> {facial.symmetryNotes}</span>
          </div>
        )}

        {facial.uncertaintyNotes && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span><strong>Analysis note:</strong> {facial.uncertaintyNotes}</span>
          </div>
        )}
      </div>

      {/* Hair Characteristics Analysis */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#A97843] font-bold">
              Step 4 · Hair Characteristics Analysis
            </span>
            <h2 className="text-2xl font-serif font-bold text-[#241710] capitalize">
              {hair.hairType} · {hair.density} Density
            </h2>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-[#FFFDF9] border border-[#D9C8B3] text-right">
            <span className="text-[10px] font-mono uppercase text-[#9A8678] block">Confidence</span>
            <span className="text-lg font-mono font-bold text-[#241710]">
              {hairConfPct}% · {hair.confidenceLevel}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            ["Hair Type", hair.hairType],
            ["Density", hair.density],
            ["Thickness", hair.thickness],
            ["Volume", hair.volume],
            ["Existing Length", hair.existingLength],
            ["Natural Direction", hair.naturalDirection],
          ].map(([label, val]) => (
            <div key={label} className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
              <span className="text-[10px] font-mono uppercase text-[#9A8678] block">{label}</span>
              <span className="text-xs font-bold text-[#241710] capitalize mt-0.5 block">
                {val || "Uncertain"}
              </span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-4 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
            <span className="font-bold text-[#241710] block mb-1">Hairline Characteristics</span>
            <span className="text-[#756257]">{hair.hairlineCharacteristics || "No distinct notes."}</span>
          </div>
          <div className="p-4 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
            <span className="font-bold text-[#241710] block mb-1">Visible Recession Observation</span>
            <span className="text-[#756257]">{hair.visibleRecessionNotes || "None clearly visible."}</span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#E8D8C4]/60 border border-[#D9C8B3] text-[11px] text-[#756257] flex items-start gap-2">
          <Info className="w-4 h-4 text-[#A97843] shrink-0 mt-0.5" />
          <span>{hair.nonMedicalDisclaimer}</span>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onContinue}
            className="px-6 py-3.5 rounded-xl bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Continue to Preferences</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
