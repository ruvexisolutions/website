"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { BookingPreviewView } from "@/components/booking-preview-view";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

function BookingContent() {
  const searchParams = useSearchParams();
  const salonSlug = searchParams.get("salon") || undefined;

  return <BookingPreviewView salonSlug={salonSlug} isStandalone={true} />;
}

export default function BookPage() {
  return (
    <div className="min-h-screen bg-[#F2E7D5] text-[#36251D] py-6 sm:py-10 px-3 sm:px-6 lg:px-8 selection:bg-[#36251D] selection:text-[#F2E7D5]">
      {/* Top Client Header */}
      <div className="max-w-6xl mx-auto mb-6 flex items-center justify-between gap-3 px-1">
        <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#36251D]">
          Online Appointment Booking
        </h1>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="text-[11px] font-mono uppercase tracking-wider text-[#9A8678] hover:text-[#36251D] transition-colors"
          >
            Salon Staff Login
          </Link>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="max-w-6xl mx-auto p-16 text-center text-[#9A8678] font-mono text-xs flex flex-col items-center justify-center gap-3">
            <div className="w-6 h-6 border-2 border-[#36251D] border-t-transparent rounded-full animate-spin" />
            Loading luxury salon concierge...
          </div>
        }
      >
        <BookingContent />
      </Suspense>

      {/* Subtle Trust Footer */}
      <div className="max-w-6xl mx-auto mt-10 text-center text-[11px] text-slate-500 font-mono flex items-center justify-center gap-2">
        <ShieldCheck className="w-3.5 h-3.5 text-[#36251D]/80" />
        <span>Direct appointment booking with zero booking fees • Instant WhatsApp confirmation</span>
      </div>
    </div>
  );
}