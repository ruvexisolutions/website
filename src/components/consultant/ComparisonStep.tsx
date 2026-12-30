"use client";

import React from "react";
import { CheckCircle2, Scissors, Trash2 } from "lucide-react";
import { GeneratedPreview, RecommendedHairstyle, SavedHairstyle } from "@/lib/consultant-api";

interface ComparisonStepProps {
  saved: SavedHairstyle[];
  previews: GeneratedPreview[];
  recommendations: RecommendedHairstyle[];
  onSelectFinal: (item: SavedHairstyle) => void;
  onRemoveSaved: (id: string) => void;
  onGenerateReport: (item: SavedHairstyle) => void;
}

export function ComparisonStep({
  saved,
  previews,
  recommendations,
  onSelectFinal,
  onRemoveSaved,
  onGenerateReport,
}: ComparisonStepProps) {
  if (saved.length === 0) {
    return (
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-10 text-center space-y-2">
        <h2 className="font-serif font-bold text-xl text-[#241710]">No shortlisted hairstyles yet</h2>
        <p className="text-xs text-[#756257]">
          Save two or more recommended or generated hairstyles to compare suitability, previews, and maintenance side-by-side.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-6 sm:p-8 space-y-6">
      <div>
        <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#A97843] font-bold">
          Step 9 · Compare Shortlisted Styles
        </span>
        <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#241710]">
          Side-by-Side Hairstyle Comparison
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {saved.map((item) => {
          const prv =
            previews.find((p) => p.id === item.previewId && p.previewImageUrl) ||
            previews.find((p) => p.hairstyleId === item.hairstyleId && p.status === "completed" && p.previewImageUrl);
          const meta = recommendations.find((r) => r.hairstyleId === item.hairstyleId);

          return (
            <div
              key={item.id}
              className={`rounded-2xl bg-[#FFFDF9] border p-4 flex flex-col justify-between gap-4 ${
                item.isFinalSelection ? "border-[#36251D] ring-2 ring-[#36251D]/20" : "border-[#D9C8B3]"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    {item.isFinalSelection && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase font-bold text-[#526B55] bg-[#E6EEE7] px-2 py-0.5 rounded-full mb-1">
                        <CheckCircle2 className="w-3 h-3" /> Final Choice
                      </span>
                    )}
                    <h3 className="font-serif font-bold text-base text-[#241710]">{item.hairstyleName}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveSaved(item.id)}
                    aria-label="Remove from shortlist"
                    className="p-1.5 rounded-lg text-[#9A8678] hover:text-[#9E3F35] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="aspect-[4/5] rounded-xl overflow-hidden bg-[#241710]/5 border border-[#D9C8B3] flex items-center justify-center">
                  {prv?.previewImageUrl ? (
                    <img src={prv.previewImageUrl} alt={item.hairstyleName} className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-[11px] text-[#756257] px-4 text-center">
                      No virtual try-on generated yet for this style.
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2 rounded-lg bg-[#FBF8F2] border border-[#D9C8B3]">
                    <span className="text-[9px] font-mono uppercase text-[#9A8678] block">Suitability</span>
                    <span className="font-bold text-[#241710]">
                      {item.suitabilityScore ?? meta?.suitabilityScore ?? "—"} / 100
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#FBF8F2] border border-[#D9C8B3]">
                    <span className="text-[9px] font-mono uppercase text-[#9A8678] block">Maintenance</span>
                    <span className="font-bold text-[#241710] capitalize">
                      {meta?.maintenanceDifficulty || "—"}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#FBF8F2] border border-[#D9C8B3] col-span-2">
                    <span className="text-[9px] font-mono uppercase text-[#9A8678] block">Daily Styling Time</span>
                    <span className="font-bold text-[#241710]">
                      {meta ? `~${meta.stylingTimeMinutes} mins` : "Check recommendation details"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {!item.isFinalSelection && (
                  <button
                    type="button"
                    onClick={() => onSelectFinal(item)}
                    className="w-full py-2.5 px-3 rounded-xl bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] text-xs font-bold cursor-pointer"
                  >
                    Select Final Hairstyle
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onGenerateReport(item)}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Scissors className="w-3.5 h-3.5" /> Create Barber Report
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
