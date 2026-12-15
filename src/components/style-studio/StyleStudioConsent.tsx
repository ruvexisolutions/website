"use client";

import React from "react";
import { ShieldCheck, Camera, Upload, Sparkles } from "lucide-react";

interface StyleStudioConsentProps {
  consentAccepted: boolean;
  onConsentChange: (checked: boolean) => void;
  onStartScan: () => void;
  onUploadPhoto: () => void;
  onSkipToBooking: () => void;
  retentionDisclosure: string;
}

export function StyleStudioConsent({
  consentAccepted,
  onConsentChange,
  onStartScan,
  onUploadPhoto,
  onSkipToBooking,
  retentionDisclosure,
}: StyleStudioConsentProps) {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#D9C8B3] bg-[#F5ECE0] p-5 space-y-2.5">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-5 h-5 text-[#36251D]" />
          <h3 className="text-lg font-serif font-bold text-[#36251D]">Find Your Ideal Hairstyle</h3>
        </div>
        <p className="text-xs sm:text-sm text-[#756257] leading-relaxed">
          Scan your face or upload a portrait to get an approximate face-shape guide, tailored hairstyle
          suggestions, and optional AI virtual try-on previews before you book.
        </p>
      </div>

      <div className="rounded-2xl border border-emerald-700/25 bg-emerald-500/10 p-4 sm:p-5 space-y-2.5">
        <div className="flex items-center gap-2 text-emerald-800 text-xs font-bold uppercase tracking-wider">
          <ShieldCheck className="w-4 h-4" />
          <span>Privacy &amp; Photo-Processing Notice (Adults 18+ Only)</span>
        </div>
        <ul className="text-xs text-[#36251D] space-y-1.5 list-disc pl-4 leading-relaxed">
          <li>
            <strong>Local facial analysis:</strong> Face-shape estimates are calculated on your device from
            facial proportions only — never identity, age, race, or ethnicity.
          </li>
          <li>
            <strong>No upload for face shape:</strong> Your photograph is never uploaded to RUVEXI merely to
            calculate face shape.
          </li>
          <li>
            <strong>Virtual try-on transfer:</strong> Only when you explicitly request a virtual try-on is your
            photo sent to RUVEXI&apos;s server and forwarded to the configured AI try-on provider.
          </li>
          <li>
            <strong>Provider retention:</strong> Input photos are held only temporarily during processing;
            generated preview images on TryItOn&apos;s CDN (<code className="text-[11px]">cdn.tryiton.now</code>)
            expire automatically after roughly 72 hours.
          </li>
          <li>
            <strong>RUVEXI non-storage:</strong> RUVEXI does not store your selfie or generated previews in its
            database or permanent file storage.
          </li>
          {retentionDisclosure && <li className="text-[#756257]">{retentionDisclosure}</li>}
        </ul>
      </div>

      <label className="flex items-start gap-3 p-4 rounded-xl border border-[#D9C8B3] bg-[#F5ECE0] cursor-pointer hover:border-[#36251D] transition-colors">
        <input
          type="checkbox"
          checked={consentAccepted}
          onChange={(e) => onConsentChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-[#D9C8B3] accent-[#36251D]"
        />
        <span className="text-xs text-[#36251D] leading-relaxed">
          I confirm that I am 18 years of age or older, I understand that face-shape recommendations are
          estimates, and I consent to on-device face scanning and (if I request a virtual try-on) sending my
          photograph to the AI try-on provider under the disclosure above.
        </span>
      </label>

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          disabled={!consentAccepted}
          onClick={onStartScan}
          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold bg-[#36251D] hover:bg-[#241710] disabled:opacity-40 disabled:cursor-not-allowed text-[#F2E7D5] transition-all cursor-pointer"
        >
          <Camera className="w-4 h-4" />
          <span>Start Face Scan</span>
        </button>
        <button
          type="button"
          disabled={!consentAccepted}
          onClick={onUploadPhoto}
          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold bg-[#E8D8C4] hover:bg-[#D9C8B3] disabled:opacity-40 disabled:cursor-not-allowed text-[#36251D] border border-[#D9C8B3] transition-all cursor-pointer"
        >
          <Upload className="w-4 h-4 text-[#36251D]" />
          <span>Upload Photograph</span>
        </button>
      </div>

      <div className="text-center">
        <button
          type="button"
          onClick={onSkipToBooking}
          className="text-xs text-[#756257] hover:text-[#36251D] underline underline-offset-4 cursor-pointer"
        >
          Continue without AI Style Studio
        </button>
      </div>
    </div>
  );
}
