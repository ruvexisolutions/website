"use client";

import React from "react";
import { Bookmark, Check, Clock, Scissors, Sparkles } from "lucide-react";
import { RecommendationSnapshot, RecommendedHairstyle } from "@/lib/consultant-api";

interface RecommendationsStepProps {
  snapshot: RecommendationSnapshot;
  savedIds: Set<string>;
  onTryOn: (style: RecommendedHairstyle) => void;
  onSave: (style: RecommendedHairstyle) => void;
  onCreateReport: (style: RecommendedHairstyle) => void;
}

export function RecommendationsStep({
  snapshot,
  savedIds,
  onTryOn,
  onSave,
  onCreateReport,
}: RecommendationsStepProps) {
  const renderCard = (style: RecommendedHairstyle, badge?: string) => {
    const isSaved = savedIds.has(style.hairstyleId);
    return (
      <div
        key={style.hairstyleId}
        className="rounded-2xl bg-[#FFFDF9] border border-[#D9C8B3] p-5 flex flex-col justify-between gap-4"
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              {badge && (
                <span className="inline-block text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#E8D8C4] text-[#36251D] font-bold mb-1">
                  {badge}
                </span>
              )}
              <h4 className="font-serif font-bold text-lg text-[#241710] leading-snug">
                {style.name}
              </h4>
              <span className="text-[11px] font-mono text-[#9A8678]">{style.category}</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-[#36251D] text-[#F2E7D5] text-center shrink-0">
              <span className="text-lg font-mono font-bold block leading-none">
                {style.suitabilityScore}
              </span>
              <span className="text-[9px] font-mono uppercase text-[#E4CFB7]">/ 100</span>
            </div>
          </div>

          <p className="text-xs text-[#756257] leading-relaxed">{style.description}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            <div className="p-2.5 rounded-lg bg-[#FBF8F2] border border-[#D9C8B3]">
              <strong className="text-[#241710] block">Face Balance</strong>
              <span className="text-[#756257]">{style.whyItSuitsFace}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-[#FBF8F2] border border-[#D9C8B3]">
              <strong className="text-[#241710] block">Hair Compatibility</strong>
              <span className="text-[#756257]">{style.hairTextureCompatibility}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <div className="p-2 rounded-lg bg-[#E8D8C4]/50">
              <span className="text-[9px] font-mono uppercase text-[#756257] block">Top Length</span>
              <span className="font-semibold text-[#241710]">{style.suggestedTopLength}</span>
            </div>
            <div className="p-2 rounded-lg bg-[#E8D8C4]/50">
              <span className="text-[9px] font-mono uppercase text-[#756257] block">Side Length</span>
              <span className="font-semibold text-[#241710]">{style.suggestedSideLength}</span>
            </div>
            <div className="p-2 rounded-lg bg-[#E8D8C4]/50">
              <span className="text-[9px] font-mono uppercase text-[#756257] block">Fade</span>
              <span className="font-semibold text-[#241710]">{style.fadeRecommendation}</span>
            </div>
            <div className="p-2 rounded-lg bg-[#E8D8C4]/50">
              <span className="text-[9px] font-mono uppercase text-[#756257] block">Styling</span>
              <span className="font-semibold text-[#241710] inline-flex items-center gap-1">
                <Clock className="w-3 h-3" /> {style.stylingTimeMinutes}m · {style.maintenanceDifficulty}
              </span>
            </div>
          </div>

          {style.recommendedProducts.length > 0 && (
            <div className="text-[11px] text-[#756257]">
              <strong className="text-[#241710]">Products:</strong> {style.recommendedProducts.join(" · ")}
            </div>
          )}

          {style.stylingInstructions.length > 0 && (
            <div className="text-[11px] text-[#756257]">
              <strong className="text-[#241710]">How to style:</strong> {style.stylingInstructions.join(" ")}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-[#D9C8B3]">
          <button
            type="button"
            onClick={() => onTryOn(style)}
            className="flex-1 min-w-[130px] py-2.5 px-3 rounded-xl bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> Try On Virtually
          </button>
          <button
            type="button"
            onClick={() => onSave(style)}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 cursor-pointer ${
              isSaved
                ? "bg-[#E6EEE7] text-[#526B55] border-[#526B55]/40"
                : "bg-[#E8D8C4] text-[#36251D] border-[#D9C8B3]"
            }`}
          >
            {isSaved ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
            {isSaved ? "Saved" : "Save"}
          </button>
          <button
            type="button"
            onClick={() => onCreateReport(style)}
            className="py-2.5 px-3 rounded-xl bg-[#FFFDF9] hover:bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Scissors className="w-3.5 h-3.5" /> Barber Spec
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-6 sm:p-8 space-y-5">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#A97843] font-bold">
            Step 6 · Personalised Ranked Catalogue ({snapshot.engineVersion})
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#241710]">
            Top 5 Recommended Hairstyles
          </h2>
          <p className="text-xs text-[#756257]">
            Ranked specifically from your facial geometry, hair profile, and grooming preferences.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4">
          {snapshot.topRecommendations.map((s, idx) => renderCard(s, `Top Pick #${idx + 1}`))}
        </div>
      </div>

      {snapshot.experimentalAlternatives.length > 0 && (
        <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-6 sm:p-8 space-y-4">
          <div>
            <h3 className="text-xl font-serif font-bold text-[#241710]">
              3 Alternative Hairstyles Worth Experimenting With
            </h3>
            <p className="text-xs text-[#756257]">Bolder silhouettes that still complement your core features.</p>
          </div>
          <div className="grid grid-cols-1 gap-4">
            {snapshot.experimentalAlternatives.map((s) => renderCard(s, "Experiment"))}
          </div>
        </div>
      )}

      {snapshot.lessSuitable.length > 0 && (
        <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-6 sm:p-8 space-y-4">
          <div>
            <h3 className="text-xl font-serif font-bold text-[#241710]">
              Styles That May Be Less Suitable
            </h3>
            <p className="text-xs text-[#756257]">Honest guidance explaining trade-offs against your profile.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {snapshot.lessSuitable.map((s) => (
              <div key={s.hairstyleId} className="p-4 rounded-2xl bg-[#FFFDF9] border border-[#D9C8B3] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-serif font-bold text-sm text-[#241710]">{s.name}</h4>
                  <span className="text-xs font-mono font-bold text-[#9E3F35]">{s.suitabilityScore}/100</span>
                </div>
                <p className="text-[11px] text-[#756257] leading-relaxed">{s.lessSuitableReason}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
