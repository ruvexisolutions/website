"use client";

import React from "react";
import { CheckCircle2, ArrowRight } from "lucide-react";

export interface SelectedStyleBookingChoice {
  hairstyleId: string;
  hairstyleName: string;
  hairColor?: string;
  customerNote: string;
  shareWithStylist: boolean;
}

interface StyleStudioBookingSummaryProps {
  selection: SelectedStyleBookingChoice;
  onChange: (next: SelectedStyleBookingChoice) => void;
  onContinueToBooking: () => void;
}

export function StyleStudioBookingSummary({
  selection,
  onChange,
  onContinueToBooking,
}: StyleStudioBookingSummaryProps) {
  return (
    <div className="rounded-2xl border border-[#36251D]/30 bg-[#F5ECE0] p-5 space-y-4">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="w-5 h-5 text-[#36251D] shrink-0 mt-0.5" />
        <div>
          <h4 className="text-sm font-serif font-bold text-[#36251D]">Style Ready: {selection.hairstyleName}</h4>
          {selection.hairColor && selection.hairColor !== "Keep my natural colour" && (
            <p className="text-xs text-[#756257] mt-0.5">Colour preference: {selection.hairColor}</p>
          )}
        </div>
      </div>

      <label className="flex items-start gap-3 p-3.5 rounded-xl border border-[#D9C8B3] bg-[#FBF8F2] cursor-pointer">
        <input
          type="checkbox"
          checked={selection.shareWithStylist}
          onChange={(e) => onChange({ ...selection, shareWithStylist: e.target.checked })}
          className="mt-0.5 h-4 w-4 rounded border-[#D9C8B3] accent-[#36251D]"
        />
        <span className="text-xs text-[#36251D] leading-relaxed">
          <strong>Share my selected style preference with the stylist</strong> (sends text-only style name,
          colour preference, and your note below — your photograph is never attached to the booking).
        </span>
      </label>

      {selection.shareWithStylist && (
        <div>
          <label className="block text-xs font-semibold text-[#36251D] mb-1.5">
            Optional note for your stylist
          </label>
          <textarea
            rows={2}
            maxLength={240}
            value={selection.customerNote}
            onChange={(e) => onChange({ ...selection, customerNote: e.target.value })}
            placeholder="e.g. Keep length around collarbone, prefer natural movement"
            className="w-full px-3.5 py-2 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3] text-xs text-[#36251D] placeholder:text-[#9A8678] focus:outline-none focus:border-[#36251D]"
          />
        </div>
      )}

      <button
        type="button"
        onClick={onContinueToBooking}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] cursor-pointer"
      >
        <span>Choose Salon Service &amp; Continue to Booking</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
