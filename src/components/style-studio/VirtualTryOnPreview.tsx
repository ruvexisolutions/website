"use client";

import React from "react";
import { AlertCircle, ChevronLeft, ChevronRight, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { StyleRecommendation } from "./HairstyleRecommendationGrid";

export type TryOnUiStatus =
  | "idle"
  | "submitting"
  | "pending"
  | "processing"
  | "completed"
  | "failed"
  | "timed_out"
  | "poll_error";

interface VirtualTryOnPreviewProps {
  style: StyleRecommendation;
  hairColor?: string;
  originalPhotoUrl: string;
  generatedImageUrl: string | null;
  status: TryOnUiStatus;
  elapsedSeconds?: number;
  errorMessage?: string | null;
  disclaimer: string;
  onPrevStyle: () => void;
  onNextStyle: () => void;
  canPrev: boolean;
  canNext: boolean;
  onGenerateAnother: () => void;
  onUseThisStyle: () => void;
  activeJobId?: string | null;
  previousJobId?: string | null;
  onCheckExistingJob?: () => void;
  onRequestNewGeneration?: () => void;
}

export function VirtualTryOnPreview({
  style,
  hairColor,
  originalPhotoUrl,
  generatedImageUrl,
  status,
  elapsedSeconds = 0,
  errorMessage,
  disclaimer,
  onPrevStyle,
  onNextStyle,
  canPrev,
  canNext,
  onGenerateAnother,
  onUseThisStyle,
  activeJobId,
  previousJobId,
  onCheckExistingJob,
  onRequestNewGeneration,
}: VirtualTryOnPreviewProps) {
  const isBusy = status === "submitting" || status === "pending" || status === "processing";
  const canCheckExisting =
    (status === "timed_out" || status === "poll_error") && Boolean(activeJobId) && Boolean(onCheckExistingJob);
  const canRequestNew =
    (status === "failed" || status === "timed_out" || status === "poll_error") && Boolean(onRequestNewGeneration);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-serif font-bold text-[#36251D]">{style.name}</h4>
          <p className="text-[11px] text-[#756257]">
            {hairColor && hairColor !== "Keep my natural colour" ? `Colour: ${hairColor} • ` : ""}
            {style.maintenance_level} maintenance
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!canPrev || isBusy}
            onClick={onPrevStyle}
            aria-label="Previous style"
            className="p-2 rounded-lg bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] disabled:opacity-35 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!canNext || isBusy}
            onClick={onNextStyle}
            aria-label="Next style"
            className="p-2 rounded-lg bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] disabled:opacity-35 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[#D9C8B3] bg-[#F5ECE0] overflow-hidden">
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#756257] border-b border-[#D9C8B3]">
            Original Photo
          </div>
          <div className="aspect-square bg-[#E8D8C4]">
            <img src={originalPhotoUrl} alt="Original portrait" className="w-full h-full object-cover" />
          </div>
        </div>

        <div className="rounded-2xl border border-[#36251D]/35 bg-[#F5ECE0] overflow-hidden">
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#36251D] border-b border-[#D9C8B3]">
            AI Hairstyle Preview
          </div>
          <div className="aspect-square bg-[#E8D8C4] flex items-center justify-center p-4">
            {isBusy ? (
              <div className="text-center space-y-2">
                <Loader2 className="w-7 h-7 text-[#36251D] animate-spin mx-auto" />
                <p className="text-xs text-[#36251D] font-medium">
                  {status === "submitting"
                    ? "Submitting preview request..."
                    : status === "processing"
                    ? `Generating virtual preview... (${elapsedSeconds}s elapsed)`
                    : `Waiting in provider queue... (${elapsedSeconds}s elapsed)`}
                </p>
                <p className="text-[10px] text-[#756257]">
                  Usually completes in 15–45s; may take up to ~4.5 minutes
                </p>
              </div>
            ) : status === "failed" || status === "timed_out" || status === "poll_error" || errorMessage ? (
              <div className="text-center space-y-3 text-amber-900 max-w-xs">
                <AlertCircle className="w-7 h-7 text-amber-700 mx-auto" />
                <p className="text-xs leading-relaxed">
                  {errorMessage || "Preview generation did not complete."}
                </p>
                {activeJobId && (
                  <p className="text-[10px] text-[#756257] font-mono">Job ID: {activeJobId}</p>
                )}
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {canCheckExisting && (
                    <button
                      type="button"
                      onClick={onCheckExistingJob}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#FBF8F2] hover:bg-[#D9C8B3] text-[#36251D] border border-[#D9C8B3] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#36251D]" />
                      <span>Check Existing Job Status</span>
                    </button>
                  )}
                  {canRequestNew && (
                    <button
                      type="button"
                      onClick={onRequestNewGeneration}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#FBF8F2] hover:bg-[#D9C8B3] text-[#36251D] border border-amber-700/40 cursor-pointer"
                    >
                      <span>Request New Generation</span>
                    </button>
                  )}
                </div>
              </div>
            ) : generatedImageUrl ? (
              <img src={generatedImageUrl} alt={`${style.name} preview`} className="w-full h-full object-cover" />
            ) : (
              <p className="text-xs text-[#756257] text-center">No preview generated yet.</p>
            )}
          </div>
        </div>
      </div>

      {(activeJobId || previousJobId) && (
        <div className="flex flex-wrap gap-3 text-[10px] text-[#756257] font-mono">
          {activeJobId && <span>Active Job: {activeJobId}</span>}
          {previousJobId && <span>Previous Job: {previousJobId}</span>}
        </div>
      )}

      <div className="rounded-xl border border-[#D9C8B3] bg-[#E8D8C4] px-3.5 py-2.5 text-[11px] text-[#756257]">
        {disclaimer}
      </div>

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={onUseThisStyle}
          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>Use This Style</span>
        </button>
        <button
          type="button"
          disabled={isBusy}
          onClick={onGenerateAnother}
          className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] border border-[#D9C8B3] disabled:opacity-40 cursor-pointer"
        >
          Compare / Try Another
        </button>
      </div>
    </div>
  );
}
