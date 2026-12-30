"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Bookmark,
  Columns2,
  RefreshCw,
  Scissors,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  ConsultantApi,
  CustomisationState,
  GeneratedPreview,
  RecommendedHairstyle,
} from "@/lib/consultant-api";

interface VirtualTryOnStepProps {
  analysisId: string;
  selectedStyle: RecommendedHairstyle;
  allStyles: RecommendedHairstyle[];
  existingPreviews: GeneratedPreview[];
  tryonConfigured: boolean;
  onSelectStyle: (style: RecommendedHairstyle) => void;
  onPreviewUpdated: (preview: GeneratedPreview) => void;
  onSavePreview: (style: RecommendedHairstyle, preview: GeneratedPreview | null) => void;
  onOpenComparison: () => void;
  onCreateReport: (style: RecommendedHairstyle, preview: GeneratedPreview | null) => void;
}

const DEFAULT_CUSTOM: CustomisationState = {
  fadeType: "default",
  hairLength: "recommended",
  frontVolume: "medium",
  hairTexture: "natural",
  fringe: "none",
  sidePart: "none",
  hairDirection: "natural",
  beardCompatibility: "keep_current",
  hairColor: "keep_natural",
};

export function VirtualTryOnStep({
  analysisId,
  selectedStyle,
  allStyles,
  existingPreviews,
  tryonConfigured,
  onSelectStyle,
  onPreviewUpdated,
  onSavePreview,
  onOpenComparison,
  onCreateReport,
}: VirtualTryOnStepProps) {
  const [custom, setCustom] = useState<CustomisationState>(DEFAULT_CUSTOM);
  const [viewAngle, setViewAngle] = useState<"front" | "left" | "right">("front");
  const [activePreview, setActivePreview] = useState<GeneratedPreview | null>(
    existingPreviews.find((p) => p.hairstyleId === selectedStyle.hairstyleId && p.status === "completed") || null
  );
  const [sliderPos, setSliderPos] = useState(50);
  const [compareMode, setCompareMode] = useState<"slider" | "side-by-side">("slider");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const latest = existingPreviews.find(
      (p) => p.hairstyleId === selectedStyle.hairstyleId && p.viewAngle === viewAngle && p.status !== "deleted"
    );
    if (latest) setActivePreview(latest);
  }, [selectedStyle.hairstyleId, viewAngle, existingPreviews]);

  // Poll queued/processing preview job
  useEffect(() => {
    if (!activePreview || (activePreview.status !== "queued" && activePreview.status !== "processing")) {
      return;
    }
    const timer = setInterval(async () => {
      try {
        const res = await ConsultantApi.getPreview(activePreview.id);
        setActivePreview(res.preview);
        onPreviewUpdated(res.preview);
      } catch (e: any) {
        setError(e?.message || "Failed while polling preview status.");
      }
    }, 2500);
    return () => clearInterval(timer);
  }, [activePreview, onPreviewUpdated]);

  const runGenerate = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await ConsultantApi.generatePreview({
        facialAnalysisId: analysisId,
        hairstyleId: selectedStyle.hairstyleId,
        viewAngle,
        customisation: custom,
      });
      setActivePreview(res.preview);
      onPreviewUpdated(res.preview);
    } catch (e: any) {
      setError(e?.message || "Could not start virtual hairstyle preview.");
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy = submitting || activePreview?.status === "queued" || activePreview?.status === "processing";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Try-On Viewer */}
      <div className="lg:col-span-7 bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#A97843] font-bold">
              Step 7 · AI Virtual Hairstyle Try-On
            </span>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#241710]">
              {selectedStyle.name}
            </h2>
          </div>
          <div className="flex items-center gap-1.5 bg-[#E8D8C4] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setCompareMode("slider")}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                compareMode === "slider" ? "bg-[#36251D] text-[#F2E7D5]" : "text-[#756257]"
              }`}
            >
              Slider
            </button>
            <button
              type="button"
              onClick={() => setCompareMode("side-by-side")}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                compareMode === "side-by-side" ? "bg-[#36251D] text-[#F2E7D5]" : "text-[#756257]"
              }`}
            >
              Side-by-Side
            </button>
          </div>
        </div>

        {/* Style quick switcher */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {allStyles.map((st) => (
            <button
              key={st.hairstyleId}
              type="button"
              onClick={() => onSelectStyle(st)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap border cursor-pointer ${
                st.hairstyleId === selectedStyle.hairstyleId
                  ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D]"
                  : "bg-[#FFFDF9] text-[#756257] border-[#D9C8B3]"
              }`}
            >
              {st.name}
            </button>
          ))}
        </div>

        {!tryonConfigured && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Virtual try-on image provider is not configured on the backend yet. Set <code>GEMINI_API_KEY</code> (or <code>TRYITON_API_KEY</code>) and Supabase Storage credentials to enable live previews.
            </span>
          </div>
        )}

        {(error || activePreview?.status === "failed") && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-[#9E3F35] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error || activePreview?.errorMessage || "Generation failed. Please retry."}</span>
          </div>
        )}

        {/* Preview Stage */}
        <div className="rounded-2xl overflow-hidden bg-[#241710]/5 border border-[#D9C8B3] min-h-[340px] flex items-center justify-center relative">
          {isBusy ? (
            <div className="p-10 text-center space-y-2 text-[#36251D]">
              <RefreshCw className="w-7 h-7 animate-spin mx-auto text-[#A97843]" />
              <p className="text-sm font-serif font-bold">Generating identity-preserving preview...</p>
              <p className="text-xs text-[#756257]">Status: {activePreview?.status || "submitting"}</p>
            </div>
          ) : activePreview?.status === "completed" && activePreview.previewImageUrl && activePreview.originalImageUrl ? (
            compareMode === "slider" ? (
              <div className="w-full p-2 sm:p-3 flex justify-center bg-[#241710]/5">
                <div className="relative inline-block max-w-full select-none overflow-hidden rounded-xl bg-[#241710] shadow-sm">
                  <img
                    src={activePreview.previewImageUrl}
                    alt="Generated hairstyle preview"
                    className="block max-w-full max-h-[72vh] w-auto h-auto object-contain"
                  />
                  <div
                    className="absolute inset-0 overflow-hidden bg-[#241710]"
                    style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                  >
                    <img
                      src={activePreview.originalImageUrl}
                      alt="Original photo"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-[#FFFDF9] shadow pointer-events-none"
                    style={{ left: `${sliderPos}%` }}
                  />
                  <span className="absolute top-3 left-3 px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#241710]/80 text-[#F2E7D5]">
                    ORIGINAL
                  </span>
                  <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#A97843] text-[#FFFDF9]">
                    TRY-ON
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sliderPos}
                    onChange={(e) => setSliderPos(Number(e.target.value))}
                    aria-label="Before and after comparison slider"
                    className="absolute bottom-4 left-4 right-4 accent-[#F2E7D5] cursor-pointer"
                  />
                </div>
              </div>
            ) : (
              <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 p-3">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono uppercase text-[#756257] block text-center">Original</span>
                  <div className="rounded-xl overflow-hidden bg-[#241710]/5 border border-[#D9C8B3] flex items-center justify-center">
                    <img src={activePreview.originalImageUrl} alt="Original" className="w-full max-h-[65vh] object-contain" />
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-mono uppercase text-[#A97843] block text-center font-bold">Generated Preview</span>
                  <div className="rounded-xl overflow-hidden bg-[#241710]/5 border border-[#D9C8B3] flex items-center justify-center">
                    <img src={activePreview.previewImageUrl} alt="Preview" className="w-full max-h-[65vh] object-contain" />
                  </div>
                </div>
              </div>
            )
          ) : (
            <div className="p-10 text-center space-y-2 max-w-sm">
              <Sparkles className="w-8 h-8 text-[#A97843] mx-auto" />
              <p className="text-sm font-serif font-bold text-[#241710]">Ready to generate your preview</p>
              <p className="text-xs text-[#756257]">
                Choose customisations on the right, then tap <strong>Generate Preview</strong> to transform only your hair while preserving your exact identity.
              </p>
            </div>
          )}
        </div>

        <p className="text-[11px] text-[#9A8678] leading-relaxed">
          {activePreview?.identityDisclaimer ||
            "AI-generated preview is illustrative only and clearly distinct from an actual haircut outcome. Regenerate if identity does not feel sufficiently preserved."}
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={isBusy || !tryonConfigured}
            onClick={runGenerate}
            className="flex-1 min-w-[160px] py-3 px-4 rounded-xl bg-[#36251D] hover:bg-[#241710] disabled:opacity-40 text-[#F2E7D5] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isBusy ? "animate-spin" : ""}`} />
            {activePreview?.status === "completed" ? "Regenerate Preview" : "Generate Preview"}
          </button>
          <button
            type="button"
            onClick={() => onSavePreview(selectedStyle, activePreview)}
            className="py-3 px-4 rounded-xl bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Bookmark className="w-4 h-4" /> Save
          </button>
          <button
            type="button"
            onClick={onOpenComparison}
            className="py-3 px-4 rounded-xl bg-[#FFFDF9] text-[#36251D] border border-[#D9C8B3] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Columns2 className="w-4 h-4" /> Compare
          </button>
          <button
            type="button"
            onClick={() => onCreateReport(selectedStyle, activePreview)}
            className="py-3 px-4 rounded-xl bg-[#FFFDF9] text-[#36251D] border border-[#D9C8B3] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Scissors className="w-4 h-4" /> Barber Report
          </button>
        </div>
      </div>

      {/* Right: Step 8 Hairstyle Customisation Controls */}
      <div className="lg:col-span-5 bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#A97843]" />
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#A97843] font-bold block">
              Step 8 · Customise Look
            </span>
            <h3 className="font-serif font-bold text-lg text-[#241710]">Refine Every Detail</h3>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="text-[10px] font-mono uppercase text-[#756257] block mb-1">Photo Angle</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(["front", "left", "right"] as const).map((ang) => (
                <button
                  key={ang}
                  type="button"
                  onClick={() => setViewAngle(ang)}
                  className={`py-2 rounded-lg border font-bold capitalize cursor-pointer ${
                    viewAngle === ang ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D]" : "bg-[#FFFDF9] text-[#756257] border-[#D9C8B3]"
                  }`}
                >
                  {ang}
                </button>
              ))}
            </div>
          </div>

          {[
            ["fadeType", "Fade Type", [["default", "Recommended"], ["low", "Low Fade"], ["mid", "Mid Fade"], ["high", "High Fade"], ["taper", "Taper Fade"], ["no_fade", "No Fade"]]],
            ["hairLength", "Hair Length", [["recommended", "Recommended"], ["shorter", "Shorter"], ["slightly_longer", "Longer"]]],
            ["frontVolume", "Front Volume", [["low", "Low"], ["medium", "Medium"], ["high", "High"]]],
            ["hairTexture", "Hair Texture", [["natural", "Natural"], ["matte_textured", "Matte Textured"], ["smooth", "Smooth"], ["wavy", "Wavy"], ["defined_curls", "Defined Curls"]]],
            ["fringe", "Fringe", [["none", "None"], ["textured_forward", "Textured Forward"], ["side_swept", "Side-Swept"], ["curtain", "Curtain"]]],
            ["sidePart", "Side Part", [["none", "None"], ["left", "Left Part"], ["right", "Right Part"], ["center", "Center Part"]]],
            ["hairDirection", "Hair Direction", [["natural", "Natural"], ["forward", "Forward"], ["swept_back", "Swept Back"], ["side_swept", "Side-Swept"], ["upward_lift", "Upward Lift"]]],
            ["beardCompatibility", "Beard Compatibility", [["keep_current", "Keep Current"], ["clean_shaven", "Clean Shaven"], ["light_stubble", "Light Stubble"], ["short_boxed_beard", "Short Boxed Beard"], ["full_groomed_beard", "Full Groomed Beard"]]],
            ["hairColor", "Hair Colour", [["keep_natural", "Keep Natural"], ["espresso_brown", "Espresso Brown"], ["dark_ash_brown", "Dark Ash Brown"], ["jet_black", "Jet Black"], ["warm_chestnut", "Warm Chestnut"]]],
          ].map(([key, label, opts]) => (
            <div key={String(key)}>
              <label className="text-[10px] font-mono uppercase text-[#756257] block mb-1">{label}</label>
              <select
                value={custom[key as keyof CustomisationState]}
                onChange={(e) =>
                  setCustom((prev) => ({ ...prev, [key as keyof CustomisationState]: e.target.value }))
                }
                className="w-full rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] px-3 py-2 text-xs text-[#241710] focus:outline-none focus:border-[#36251D]"
              >
                {(opts as Array<[string, string]>).map(([val, text]) => (
                  <option key={val} value={val}>
                    {text}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-[#756257]">
          Every change generates a fresh preview using your original photo to keep identity consistent across variations.
        </p>
      </div>
    </div>
  );
}
