"use client";

import React from "react";

export interface StylePreferencesState {
  preferred_length: "short" | "medium" | "long" | "no_preference";
  preferred_style: "" | "classic" | "modern" | "professional" | "casual" | "trendy" | "low_maintenance";
  maintenance: "" | "low" | "medium" | "high";
  hair_color: string;
}

interface StylePreferenceFormProps {
  value: StylePreferencesState;
  onChange: (next: StylePreferencesState) => void;
  onSubmit: () => void;
  onSkip: () => void;
  isLoading?: boolean;
}

const LENGTH_OPTS = [
  { id: "no_preference", label: "No preference" },
  { id: "short", label: "Short" },
  { id: "medium", label: "Medium" },
  { id: "long", label: "Long" },
] as const;

const VIBE_OPTS = [
  { id: "", label: "Any style" },
  { id: "classic", label: "Classic" },
  { id: "modern", label: "Modern" },
  { id: "professional", label: "Professional" },
  { id: "casual", label: "Casual" },
  { id: "trendy", label: "Trendy" },
  { id: "low_maintenance", label: "Low-maintenance" },
] as const;

const MAINT_OPTS = [
  { id: "", label: "Any" },
  { id: "low", label: "Low" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
] as const;

const COLOR_OPTS = [
  "Keep my natural colour",
  "Black",
  "Brown",
  "Dark brown",
  "Blonde",
  "Copper",
];

export function StylePreferenceForm({
  value,
  onChange,
  onSubmit,
  onSkip,
  isLoading = false,
}: StylePreferenceFormProps) {
  const isPresetColor = COLOR_OPTS.includes(value.hair_color);

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-[#36251D] mb-2">Preferred Hair Length</label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {LENGTH_OPTS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange({ ...value, preferred_length: opt.id })}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                value.preferred_length === opt.id
                  ? "border-[#36251D] bg-[#36251D] text-[#F2E7D5]"
                  : "border-[#D9C8B3] bg-[#F5ECE0] text-[#36251D] hover:border-[#36251D]/50"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-[#36251D] mb-2">Preferred Style Vibe</label>
        <div className="flex flex-wrap gap-2">
          {VIBE_OPTS.map((opt) => (
            <button
              key={opt.id || "any"}
              type="button"
              onClick={() => onChange({ ...value, preferred_style: opt.id })}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                value.preferred_style === opt.id
                  ? "border-[#36251D] bg-[#36251D] text-[#F2E7D5]"
                  : "border-[#D9C8B3] bg-[#F5ECE0] text-[#36251D] hover:border-[#36251D]/50"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-[#36251D] mb-2">Daily Maintenance</label>
        <div className="grid grid-cols-4 gap-2">
          {MAINT_OPTS.map((opt) => (
            <button
              key={opt.id || "any"}
              type="button"
              onClick={() => onChange({ ...value, maintenance: opt.id })}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                value.maintenance === opt.id
                  ? "border-[#36251D] bg-[#36251D] text-[#F2E7D5]"
                  : "border-[#D9C8B3] bg-[#F5ECE0] text-[#36251D] hover:border-[#36251D]/50"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-[#36251D] mb-2">Hair Colour Preference</label>
        <div className="flex flex-wrap gap-2 mb-2">
          {COLOR_OPTS.map((clr) => (
            <button
              key={clr}
              type="button"
              onClick={() => onChange({ ...value, hair_color: clr })}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                value.hair_color === clr
                  ? "border-[#36251D] bg-[#36251D] text-[#F2E7D5]"
                  : "border-[#D9C8B3] bg-[#F5ECE0] text-[#36251D] hover:border-[#36251D]/50"
              }`}
            >
              {clr}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={isPresetColor ? "" : value.hair_color}
          onChange={(e) => onChange({ ...value, hair_color: e.target.value })}
          placeholder="Or type a custom colour (e.g. warm caramel balayage)"
          maxLength={60}
          className="w-full px-3.5 py-2 rounded-xl bg-[#F5ECE0] border border-[#D9C8B3] text-xs text-[#36251D] placeholder:text-[#9A8678] focus:outline-none focus:border-[#36251D]"
        />
      </div>

      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <button
          type="button"
          disabled={isLoading}
          onClick={onSubmit}
          className="flex-1 px-4 py-3 rounded-xl text-xs font-bold bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] disabled:opacity-50 cursor-pointer"
        >
          {isLoading ? "Finding Recommendations..." : "Get Hairstyle Recommendations"}
        </button>
        <button
          type="button"
          disabled={isLoading}
          onClick={onSkip}
          className="px-4 py-3 rounded-xl text-xs font-semibold bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] border border-[#D9C8B3] cursor-pointer"
        >
          Skip Questions
        </button>
      </div>
    </div>
  );
}
