"use client";

import React, { useState } from "react";
import { ArrowRight, Camera, ShieldCheck, Sparkles, SlidersHorizontal } from "lucide-react";

interface OnboardingConsentStepProps {
  initialConsent: boolean;
  initialTrainingConsent: boolean;
  initialRetentionDays: number;
  saving: boolean;
  onStart: (consent: {
    photoProcessingConsent: boolean;
    modelTrainingConsent: boolean;
    retentionDays: number;
  }) => void;
}

export function OnboardingConsentStep({
  initialConsent,
  initialTrainingConsent,
  initialRetentionDays,
  saving,
  onStart,
}: OnboardingConsentStepProps) {
  const [accepted, setAccepted] = useState(initialConsent);
  const [trainingConsent, setTrainingConsent] = useState(initialTrainingConsent);
  const [retentionDays, setRetentionDays] = useState(initialRetentionDays || 30);

  return (
    <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-6 sm:p-10 shadow-sm space-y-8">
      <div className="max-w-2xl space-y-3">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-[#A97843] font-bold">
          <Sparkles className="w-3.5 h-3.5" /> Personal Grooming Consultation
        </span>
        <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#241710] leading-tight">
          Discover the hairstyle built for your face, hair, and routine.
        </h2>
        <p className="text-sm text-[#756257] leading-relaxed">
          We analyse three angles of your face and hair separately from a curated styling catalogue, generate
          identity-preserving previews, and produce a clear haircut specification sheet to show your barber.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            icon: Camera,
            title: "1. AI Facial & Hair Analysis",
            desc: "Front, left, and right photos are validated for lighting and sharpness before computing hybrid face proportions and visual hair characteristics.",
          },
          {
            icon: SlidersHorizontal,
            title: "2. Ranked Recommendations",
            desc: "Combines your real analysis with length, style, maintenance, fade, and product preferences — never generic one-size-fits-all templates.",
          },
          {
            icon: Sparkles,
            title: "3. Realistic Virtual Try-On",
            desc: "Preview shortlisted cuts on your own photo while preserving your face, tone, and expression. Compare options and download a barber PDF.",
          },
        ].map((card) => (
          <div
            key={card.title}
            className="p-5 rounded-2xl bg-[#FFFDF9] border border-[#D9C8B3] space-y-2"
          >
            <div className="w-9 h-9 rounded-xl bg-[#E8D8C4] text-[#36251D] flex items-center justify-center">
              <card.icon className="w-4 h-4" />
            </div>
            <h3 className="font-serif font-bold text-base text-[#241710]">{card.title}</h3>
            <p className="text-xs text-[#756257] leading-relaxed">{card.desc}</p>
          </div>
        ))}
      </div>

      {/* Privacy & Consent */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#E8D8C4]/60 border border-[#D9C8B3] space-y-4">
        <div className="flex items-center gap-2 text-[#241710]">
          <ShieldCheck className="w-5 h-5 text-[#526B55]" />
          <h3 className="font-serif font-bold text-base">Privacy &amp; Photo-Processing Consent</h3>
        </div>
        <p className="text-xs text-[#756257] leading-relaxed">
          Your uploaded photographs and generated previews are stored exclusively in a <strong>private encrypted bucket</strong> accessed
          via short-lived signed URLs. They are never publicly listed, and you may permanently delete all photos and previews at any time.
          Visual hair notes are styling guidance only — never medical diagnoses.
        </p>

        <label className="flex items-start gap-3 cursor-pointer text-xs text-[#36251D]">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            className="mt-0.5 accent-[#36251D]"
          />
          <span>
            <strong>Required:</strong> I am an adult and explicitly consent to uploading my photographs for private AI facial/hair
            analysis and virtual hairstyle preview generation.
          </span>
        </label>

        <label className="flex items-start gap-3 cursor-pointer text-xs text-[#756257]">
          <input
            type="checkbox"
            checked={trainingConsent}
            onChange={(e) => setTrainingConsent(e.target.checked)}
            className="mt-0.5 accent-[#36251D]"
          />
          <span>
            <strong>Optional (off by default):</strong> Allow anonymized retention for model improvement. Leaving this unchecked
            ensures your photos are never used for model training.
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#756257]">
            Auto-retention window:
          </span>
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setRetentionDays(d)}
              className={`px-3 py-1 rounded-full font-mono text-[11px] border cursor-pointer transition-colors ${
                retentionDays === d
                  ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D]"
                  : "bg-[#FFFDF9] text-[#756257] border-[#D9C8B3]"
              }`}
            >
              {d} days
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end">
        <button
          type="button"
          disabled={!accepted || saving}
          onClick={() =>
            onStart({
              photoProcessingConsent: accepted,
              modelTrainingConsent: trainingConsent,
              retentionDays,
            })
          }
          className="px-7 py-3.5 rounded-xl bg-[#36251D] hover:bg-[#241710] disabled:opacity-40 text-[#F2E7D5] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <span>{saving ? "Saving Consent..." : "Start Analysis"}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
