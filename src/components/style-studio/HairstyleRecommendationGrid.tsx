"use client";

import React from "react";
import { Sparkles, CheckCircle2, Wand2 } from "lucide-react";

export interface StyleRecommendation {
  id: string;
  name: string;
  category: string;
  description: string;
  why_it_suits: string;
  maintenance_level: "low" | "medium" | "high";
  recommended_length: "short" | "medium" | "long";
  styles: string[];
  suggested_color?: string | null;
  tryon_available: boolean;
}

interface HairstyleRecommendationGridProps {
  recommendations: StyleRecommendation[];
  categories: string[];
  activeCategory: string;
  onCategoryChange: (cat: string) => void;
  selectedStyleId?: string | null;
  tryOnAvailable: boolean;
  hasPhoto: boolean;
  onSelectStyle: (style: StyleRecommendation) => void;
  onRequestTryOn: (style: StyleRecommendation) => void;
  disclaimer: string;
}

export function HairstyleRecommendationGrid({
  recommendations,
  categories,
  activeCategory,
  onCategoryChange,
  selectedStyleId,
  tryOnAvailable,
  hasPhoto,
  onSelectStyle,
  onRequestTryOn,
  disclaimer,
}: HairstyleRecommendationGridProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {["all", ...categories].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => onCategoryChange(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
              activeCategory === cat
                ? "border-[#36251D] bg-[#36251D] text-[#F2E7D5]"
                : "border-[#D9C8B3] bg-[#F5ECE0] text-[#756257] hover:text-[#36251D]"
            }`}
          >
            {cat === "all" ? "All Categories" : cat}
          </button>
        ))}
      </div>

      {recommendations.length === 0 ? (
        <div className="rounded-2xl border border-[#D9C8B3] bg-[#F5ECE0] p-8 text-center space-y-2">
          <p className="text-sm font-bold text-[#36251D]">No styles match that exact combination</p>
          <p className="text-xs text-[#756257]">
            Try switching to &ldquo;All Categories&rdquo; or broadening your length/maintenance filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {recommendations.map((style) => {
            const isSelected = selectedStyleId === style.id;
            return (
              <div
                key={style.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                  isSelected
                    ? "border-[#36251D] bg-[#E8D8C4]"
                    : "border-[#D9C8B3] bg-[#F5ECE0] hover:border-[#36251D]/50"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#756257]">
                        {style.category}
                      </span>
                      <h4 className="text-sm font-serif font-bold text-[#36251D] mt-0.5">{style.name}</h4>
                    </div>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-[#36251D] shrink-0" />}
                  </div>

                  <p className="text-xs text-[#36251D] leading-relaxed">{style.description}</p>
                  <p className="text-[11px] text-[#756257] leading-relaxed bg-[#FBF8F2] rounded-xl p-2.5 border border-[#D9C8B3]">
                    <span className="text-[#36251D] font-semibold">Why it may suit: </span>
                    {style.why_it_suits}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#E8D8C4] text-[#36251D] capitalize">
                      {style.recommended_length} length
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#E8D8C4] text-[#36251D] capitalize">
                      {style.maintenance_level} maintenance
                    </span>
                    {style.suggested_color && (
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#36251D]/10 text-[#36251D] font-medium">
                        {style.suggested_color}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#D9C8B3]">
                  <button
                    type="button"
                    onClick={() => onSelectStyle(style)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? "bg-[#36251D] text-[#F2E7D5]"
                        : "bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] border border-[#D9C8B3]"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isSelected ? "Selected" : "Use This Style"}</span>
                  </button>

                  {tryOnAvailable && hasPhoto && style.tryon_available && (
                    <button
                      type="button"
                      onClick={() => onRequestTryOn(style)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] transition-all cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-[11px] text-[#9A8678] leading-relaxed">{disclaimer}</p>
    </div>
  );
}
