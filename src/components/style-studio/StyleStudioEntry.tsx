"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, Camera, ArrowRight, Scissors } from "lucide-react";

interface StyleStudioEntryProps {
  onOpen: () => void;
  selectedStyleName?: string | null;
  tryOnAvailable?: boolean;
  salonSlug?: string;
}

export function StyleStudioEntry({
  onOpen,
  selectedStyleName,
  tryOnAvailable = false,
  salonSlug,
}: StyleStudioEntryProps) {
  return (
    <div className="mb-6 rounded-2xl border border-[#D9C8B3] bg-gradient-to-r from-[#FBF8F2] via-[#F5ECE0] to-[#E8D8C4] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 shadow-md">
      <div className="flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-[#36251D]/10 border border-[#36251D]/25 flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5 text-[#36251D]" />
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm sm:text-base font-serif font-bold text-[#36251D]">
              AI Style Studio
            </h3>
            <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#36251D]/10 text-[#36251D] border border-[#36251D]/20">
              {tryOnAvailable ? "Face Scan + Virtual Try-On" : "Face Scan & Style Guide"}
            </span>
          </div>
          <p className="text-xs text-[#756257] mt-1 leading-relaxed">
            {selectedStyleName
              ? `Selected look: ${selectedStyleName}. You can adjust your style or continue booking below.`
              : "Unsure what cut to book? Scan your face on-device for quick style ideas, or open the full AI Hairstyle Consultant with 3-angle analysis & a barber-ready PDF report."}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {salonSlug && (
          <Link
            href={`/consultant?salon=${encodeURIComponent(salonSlug)}`}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-[#FBF8F2] hover:bg-[#FFFDF9] text-[#36251D] border border-[#D9C8B3] transition-all"
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>Full Consultant &amp; PDF</span>
          </Link>
        )}
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] transition-all shrink-0 shadow-md cursor-pointer"
        >
          <Camera className="w-4 h-4" />
          <span>{selectedStyleName ? "Change Style" : "Find My Style"}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
