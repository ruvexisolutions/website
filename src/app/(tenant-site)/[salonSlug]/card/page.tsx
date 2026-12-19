"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PublicLoyaltyCardView } from "@/components/customers/public-loyalty-card-view";
import { Calendar } from "lucide-react";

function TenantLoyaltyCardInner({ salonSlug }: { salonSlug: string }) {
  const sp = useSearchParams();
  const initialCode = sp.get("code") || "";
  return <PublicLoyaltyCardView salonSlug={salonSlug} initialCode={initialCode} />;
}

export default function TenantLoyaltyCardPage({
  params,
}: {
  params: { salonSlug: string };
}) {
  return (
    <div className="min-h-screen bg-[#F2E7D5] text-[#36251D] py-8 px-4">
      <div className="max-w-lg mx-auto mb-6 flex items-center justify-between">
        <Link
          href={`/book/${params.salonSlug}`}
          className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#36251D] bg-[#FBF8F2] px-4 py-2.5 rounded-xl border border-[#D9C8B3] shadow-sm font-bold"
        >
          <Calendar className="w-3.5 h-3.5" /> Book Appointment
        </Link>
      </div>
      <Suspense fallback={<div className="max-w-lg mx-auto text-center text-xs font-mono text-[#756257] py-10">Loading loyalty pass...</div>}>
        <TenantLoyaltyCardInner salonSlug={params.salonSlug} />
      </Suspense>
    </div>
  );
}
