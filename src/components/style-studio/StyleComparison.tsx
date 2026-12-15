"use client";

import React from "react";
import { Trash2, RotateCcw } from "lucide-react";

export interface GeneratedPreviewItem {
  styleId: string;
  styleName: string;
  hairColor?: string;
  imageUrl: string;
}

interface StyleComparisonProps {
  originalPhotoUrl: string;
  previews: GeneratedPreviewItem[];
  onSelectStyleId: (styleId: string) => void;
  onRemovePhoto: () => void;
  onStartAgain: () => void;
}

export function StyleComparison({
  originalPhotoUrl,
  previews,
  onSelectStyleId,
  onRemovePhoto,
  onStartAgain,
}: StyleComparisonProps) {
  if (previews.length === 0) return null;

  return (
    <div className="rounded-2xl border border-[#D9C8B3] bg-[#F5ECE0] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#36251D]">
          Saved Session Previews ({previews.length})
        </h4>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onRemovePhoto}
            className="inline-flex items-center gap-1 text-[11px] text-rose-700 hover:text-rose-900 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" /> Remove Photo
          </button>
          <button
            type="button"
            onClick={onStartAgain}
            className="inline-flex items-center gap-1 text-[11px] text-[#756257] hover:text-[#36251D] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Start Again
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-xl border border-[#D9C8B3] bg-[#FBF8F2] overflow-hidden">
          <img src={originalPhotoUrl} alt="Original" className="aspect-square w-full object-cover" />
          <div className="p-2 text-[10px] text-[#756257] font-medium truncate">Original</div>
        </div>
        {previews.map((p) => (
          <button
            key={`${p.styleId}-${p.imageUrl}`}
            type="button"
            onClick={() => onSelectStyleId(p.styleId)}
            className="text-left rounded-xl border border-[#D9C8B3] hover:border-[#36251D] bg-[#FBF8F2] overflow-hidden transition-all cursor-pointer"
          >
            <img src={p.imageUrl} alt={p.styleName} className="aspect-square w-full object-cover" />
            <div className="p-2 text-[10px] text-[#36251D] font-semibold truncate">{p.styleName}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
