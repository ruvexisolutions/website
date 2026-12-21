"use client";

import React, { useState } from "react";
import { ArrowRight, RefreshCw } from "lucide-react";
import { ConsultantPreferences } from "@/lib/consultant-api";

interface PreferencesStepProps {
  initial?: ConsultantPreferences | null;
  submitting: boolean;
  onSubmit: (prefs: ConsultantPreferences) => void;
}

const QUESTIONS: Array<{
  key: keyof ConsultantPreferences;
  label: string;
  options: Array<{ value: string; label: string }>;
}> = [
  {
    key: "preferredLength",
    label: "1. Preferred hairstyle length",
    options: [
      { value: "short", label: "Short" },
      { value: "medium", label: "Medium" },
      { value: "long", label: "Long" },
      { value: "skip", label: "Skip" },
    ],
  },
  {
    key: "appearance",
    label: "2. Preferred appearance",
    options: [
      { value: "professional", label: "Professional" },
      { value: "casual", label: "Casual" },
      { value: "trendy", label: "Trendy" },
      { value: "classic", label: "Classic" },
      { value: "skip", label: "Skip" },
    ],
  },
  {
    key: "maintenance",
    label: "3. Daily maintenance commitment",
    options: [
      { value: "low", label: "Low" },
      { value: "medium", label: "Medium" },
      { value: "high", label: "High" },
      { value: "skip", label: "Skip" },
    ],
  },
  {
    key: "stylingProducts",
    label: "4. Willingness to use styling products",
    options: [
      { value: "none", label: "None" },
      { value: "occasional", label: "Occasional" },
      { value: "daily", label: "Daily" },
      { value: "skip", label: "Skip" },
    ],
  },
  {
    key: "fadePreference",
    label: "5. Fade preference",
    options: [
      { value: "low", label: "Low Fade" },
      { value: "mid", label: "Mid Fade" },
      { value: "high", label: "High Fade" },
      { value: "taper", label: "Taper Fade" },
      { value: "no_fade", label: "No Fade" },
      { value: "skip", label: "Skip" },
    ],
  },
  {
    key: "willingnessToExperiment",
    label: "6. Willingness to experiment",
    options: [
      { value: "conservative", label: "Conservative" },
      { value: "moderate", label: "Moderate" },
      { value: "experimental", label: "Experimental" },
      { value: "skip", label: "Skip" },
    ],
  },
];

export function PreferencesStep({ initial, submitting, onSubmit }: PreferencesStepProps) {
  const [prefs, setPrefs] = useState<ConsultantPreferences>({
    preferredLength: initial?.preferredLength || "skip",
    appearance: initial?.appearance || "skip",
    maintenance: initial?.maintenance || "low",
    stylingProducts: initial?.stylingProducts || "occasional",
    fadePreference: initial?.fadePreference || "skip",
    willingnessToExperiment: initial?.willingnessToExperiment || "moderate",
    notes: initial?.notes || "",
  });

  return (
    <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
      <div className="space-y-1.5">
        <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#A97843] font-bold">
          Step 5 · Personal Grooming Preferences
        </span>
        <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#241710]">
          Tailor recommendations to your routine
        </h2>
        <p className="text-xs text-[#756257]">
          Every question can be skipped if you want our engine to rank purely by your face and hair profile.
        </p>
      </div>

      <div className="space-y-5">
        {QUESTIONS.map((q) => (
          <div key={q.key} className="space-y-2">
            <label className="text-xs font-bold text-[#241710] block">{q.label}</label>
            <div className="flex flex-wrap gap-2">
              {q.options.map((opt) => {
                const active = prefs[q.key] === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPrefs((p) => ({ ...p, [q.key]: opt.value }))}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D]"
                        : "bg-[#FFFDF9] text-[#756257] border-[#D9C8B3] hover:text-[#241710]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <div className="space-y-2">
          <label className="text-xs font-bold text-[#241710] block">
            Optional notes (e.g. office dress code, cowlicks, preferred vibe)
          </label>
          <textarea
            rows={2}
            value={prefs.notes || ""}
            onChange={(e) => setPrefs((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Anything else your stylist should consider..."
            className="w-full rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] px-3.5 py-2.5 text-xs text-[#241710] focus:outline-none focus:border-[#36251D]"
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="button"
          disabled={submitting}
          onClick={() => onSubmit(prefs)}
          className="px-6 py-3.5 rounded-xl bg-[#36251D] hover:bg-[#241710] disabled:opacity-50 text-[#F2E7D5] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
        >
          {submitting ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Generating Ranked Catalogue...</span>
            </>
          ) : (
            <>
              <span>Generate Recommendations</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
