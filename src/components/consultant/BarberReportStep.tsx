"use client";

import React, { useState } from "react";
import { Check, Copy, Download, Info, Scissors } from "lucide-react";
import { BarberReport, ConsultantApi } from "@/lib/consultant-api";
import { API_BASE_URL } from "@/lib/api-client";

interface BarberReportStepProps {
  report: BarberReport;
}

export function BarberReportStep({ report }: BarberReportStepProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const r = report.report;

  const shareUrl = `${API_BASE_URL}/consultant/reports/shared/${encodeURIComponent(report.shareToken)}/pdf`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {}
  };

  const handleDownload = async () => {
    setDownloading(true);
    setErr(null);
    try {
      await ConsultantApi.downloadReportPdf(report.id, `barber-report-${report.hairstyleId}.pdf`);
    } catch (e: any) {
      setErr(e?.message || "Could not download PDF report.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl overflow-hidden shadow-md">
      {/* Prominent SHOW THIS TO YOUR BARBER Banner */}
      <div className="bg-[#241710] text-[#F2E7D5] px-6 py-5 border-b-4 border-[#A97843] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#A97843] text-[#FFFDF9] flex items-center justify-center shrink-0">
            <Scissors className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#E4CFB7] block">
              Step 10 · Haircut Specification
            </span>
            <h2 className="text-xl sm:text-2xl font-serif font-bold tracking-wide">
              SHOW THIS TO YOUR BARBER
            </h2>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownload}
            className="px-4 py-2.5 rounded-xl bg-[#F2E7D5] hover:bg-[#FFFDF9] text-[#241710] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {downloading ? "Preparing PDF..." : "Download PDF"}
          </button>
          <button
            type="button"
            onClick={copyLink}
            className="px-4 py-2.5 rounded-xl bg-[#36251D] hover:bg-[#4A3329] text-[#F2E7D5] border border-[#A97843]/50 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? "Copied Share Link" : "Share PDF Link"}
          </button>
        </div>
      </div>

      <div className="p-6 sm:p-8 space-y-6">
        {err && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-[#9E3F35]">{err}</div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#D9C8B3]">
          <div>
            <h3 className="text-2xl sm:text-3xl font-serif font-bold text-[#241710]">{r.hairstyleName}</h3>
            <p className="text-xs text-[#756257]">
              Prepared {r.generatedAtLabel || "today"}
              {r.suitabilityScore ? ` · Suitability Score: ${r.suitabilityScore}/100` : ""}
            </p>
          </div>
          <div className="text-[11px] font-mono text-[#756257]">
            Front Ref: {r.hasFrontReference ? "Included" : "Not attached"} · Side Ref:{" "}
            {r.hasSideReference ? "Included" : "Not attached"}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {[
            ["Fade Type", r.fadeType],
            ["Recommended Top Length", r.recommendedTopLength],
            ["Recommended Side Length", r.recommendedSideLength],
            ["Texture & Direction", r.textureAndDirection],
            ["Fringe Instructions", r.fringeInstructions],
            ["Beard Compatibility", r.beardCompatibility],
          ].map(([label, val]) => (
            <div key={label} className="p-4 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
              <span className="text-[10px] font-mono uppercase text-[#9A8678] block mb-1">{label}</span>
              <span className="text-xs font-semibold text-[#241710]">{val}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="p-5 rounded-2xl bg-[#FFFDF9] border border-[#D9C8B3] space-y-2">
            <h4 className="font-serif font-bold text-base text-[#241710]">Barber Cutting Instructions</h4>
            <ol className="list-decimal pl-5 space-y-1.5 text-[#36251D]">
              {(r.barberCuttingInstructions || []).map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
          <div className="p-5 rounded-2xl bg-[#FFFDF9] border border-[#D9C8B3] space-y-2">
            <h4 className="font-serif font-bold text-base text-[#241710]">Daily Styling Instructions</h4>
            <ol className="list-decimal pl-5 space-y-1.5 text-[#36251D]">
              {(r.dailyStylingInstructions || []).map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="p-4 rounded-xl bg-[#E8D8C4]/50 border border-[#D9C8B3]">
            <strong className="text-[#241710] block mb-1">Suggested Styling Products</strong>
            <span className="text-[#36251D]">{(r.suggestedProducts || []).join(" · ")}</span>
          </div>
          <div className="p-4 rounded-xl bg-[#E8D8C4]/50 border border-[#D9C8B3]">
            <strong className="text-[#241710] block mb-1">Maintenance Recommendations</strong>
            <span className="text-[#36251D]">{r.maintenanceNotes}</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-[11px] text-[#756257] flex items-start gap-2">
          <Info className="w-4 h-4 text-[#A97843] shrink-0 mt-0.5" />
          <span>{r.measurementsDisclaimer}</span>
        </div>
      </div>
    </div>
  );
}
