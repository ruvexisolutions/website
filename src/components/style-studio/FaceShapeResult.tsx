"use client";

import React from "react";
import { FACE_SHAPE_OPTIONS, FaceShape } from "@/lib/face-landmarker";
import { Check } from "lucide-react";

interface FaceShapeResultProps {
  selectedShape: FaceShape | null;
  isManualOnly?: boolean;
  onSelectShape: (shape: FaceShape) => void;
}

export function FaceShapeResult({
  selectedShape,
  isManualOnly = false,
  onSelectShape,
}: FaceShapeResultProps) {
  return (
    <div className="rounded-2xl border border-[#D9C8B3] bg-[#F5ECE0] p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h4 className="text-sm font-serif font-bold text-[#36251D]">
            {isManualOnly ? "Select Your Face Shape" : "Approximate Face Shape"}
          </h4>
          <p className="text-[11px] text-[#756257]">
            Approximate shape estimate — confirm or change the selection.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {FACE_SHAPE_OPTIONS.map((opt) => {
          const active = selectedShape === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectShape(opt.id)}
              className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                active
                  ? "border-[#36251D] bg-[#36251D]/10 text-[#36251D]"
                  : "border-[#D9C8B3] bg-[#FBF8F2] text-[#36251D] hover:border-[#36251D]/50"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">{opt.label}</span>
                {active && <Check className="w-3.5 h-3.5 text-[#36251D]" />}
              </div>
              <p className="text-[10px] text-[#756257] mt-0.5 leading-snug">{opt.summary}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
