"use client";

import React from "react";
import Link from "next/link";
import { Building2, Home } from "lucide-react";
import { ConsultationFormView } from "@/components/consultation-form-view";

export default function TenantSalonConsultationPage({
  params,
}: {
  params: { salonSlug: string };
}) {
  const salonSlug = params?.salonSlug;

  return (
    <div className="min-h-screen bg-[#F2E7D5] py-6 sm:py-8 px-3 sm:px-6 lg:px-8 selection:bg-[#36251D] selection:text-[#F2E7D5]">
      <div className="max-w-4xl mx-auto mb-6 flex items-center justify-between gap-3">
        <Link
          href={`/${salonSlug}/book`}
          className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#756257] hover:text-[#36251D] bg-[#FBF8F2] hover:bg-[#E8D8C4] px-3.5 py-2.5 rounded-xl border border-[#D9C8B3] transition-all shadow-lg"
        >
          <Building2 className="w-3.5 h-3.5 text-[#36251D]" /> Salon Booking
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#9A8678] hover:text-[#36251D] bg-[#FBF8F2] hover:bg-[#E8D8C4] px-4 py-2.5 rounded-xl border border-[#D9C8B3] transition-all shadow-lg"
        >
          <Home className="w-3.5 h-3.5 text-[#9A8678]" /> Home
        </Link>
      </div>

      <ConsultationFormView salonSlug={salonSlug} backHref={`/${salonSlug}/book`} />
    </div>
  );
}
