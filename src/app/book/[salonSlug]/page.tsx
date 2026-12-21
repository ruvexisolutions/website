"use client";

import React from "react";
import { BookingPreviewView } from "@/components/booking-preview-view";
import Link from "next/link";
import { BadgeCheck, Home } from "lucide-react";

export default function RespectedSalonBookPage({
  params,
}: {
  params: { salonSlug: string };
}) {
  const salonSlug = params?.salonSlug;

  return (
    <div className="min-h-screen bg-[#F2E7D5] text-[#36251D] py-6 sm:py-8 px-3 sm:px-6 lg:px-8 selection:bg-[#36251D] selection:text-[#F2E7D5]">
      <div className="max-w-6xl mx-auto mb-6 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#756257] bg-[#FBF8F2] px-3.5 py-2.5 rounded-xl border border-[#D9C8B3] shadow-sm">
          <BadgeCheck className="w-3.5 h-3.5 text-[#36251D]" /> Direct Salon Booking
        </span>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#9A8678] hover:text-[#36251D] bg-[#FBF8F2] hover:bg-[#E8D8C4] px-4 py-2.5 rounded-xl border border-[#D9C8B3] transition-all shadow-lg"
          >
            <Home className="w-3.5 h-3.5 text-[#9A8678]" /> Home
          </Link>
        </div>
      </div>

      <BookingPreviewView salonSlug={salonSlug} isStandalone={true} />
    </div>
  );
}
