"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { X, Sparkles, ArrowLeft } from "lucide-react";
import { RuvexiApi } from "@/lib/api-client";
import { FaceScanAnalysis, FaceShape } from "@/lib/face-landmarker";
import { StyleStudioConsent } from "./StyleStudioConsent";
import { FaceScanCamera } from "./FaceScanCamera";
import { FaceShapeResult } from "./FaceShapeResult";
import { StylePreferenceForm, StylePreferencesState } from "./StylePreferenceForm";
import { HairstyleRecommendationGrid, StyleRecommendation } from "./HairstyleRecommendationGrid";
import { TryOnUiStatus, VirtualTryOnPreview } from "./VirtualTryOnPreview";
import { GeneratedPreviewItem, StyleComparison } from "./StyleComparison";
import { SelectedStyleBookingChoice, StyleStudioBookingSummary } from "./StyleStudioBookingSummary";

interface StyleStudioModalProps {
  isOpen: boolean;
  salonSlug: string;
  tryOnAvailable: boolean;
  categories: string[];
  retentionDisclosure: string;
  onClose: () => void;
  onConfirmStyle: (choice: SelectedStyleBookingChoice) => void;
}

type StudioStage = "consent" | "scan" | "preferences" | "recommendations" | "preview" | "summary";

const DEFAULT_PREFS: StylePreferencesState = {
  preferred_length: "no_preference",
  preferred_style: "",
  maintenance: "",
  hair_color: "Keep my natural colour",
};

const DEFAULT_TRYON_DISCLAIMER =
  "AI-generated preview is illustrative only and is not a guarantee of the exact final salon result.";

export const TRYON_POLL_INTERVAL_MS = 2000;
export const TRYON_MAX_POLL_DURATION_MS = 270_000;
export const TRYON_MAX_POLL_ATTEMPTS = Math.floor(TRYON_MAX_POLL_DURATION_MS / TRYON_POLL_INTERVAL_MS);

export function StyleStudioModal({
  isOpen,
  salonSlug,
  tryOnAvailable,
  categories,
  retentionDisclosure,
  onClose,
  onConfirmStyle,
}: StyleStudioModalProps) {
  const pollRunIdRef = useRef<number>(0);
  const isSubmittingTryOnRef = useRef<boolean>(false);
  const hasAttemptedTryOnRef = useRef<boolean>(false);

  const [stage, setStage] = useState<StudioStage>("consent");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [scanMode, setScanMode] = useState<"camera" | "upload">("camera");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<FaceScanAnalysis | null>(null);
  const [faceShape, setFaceShape] = useState<FaceShape | null>(null);

  const [prefs, setPrefs] = useState<StylePreferencesState>(DEFAULT_PREFS);
  const [activeCategory, setActiveCategory] = useState("all");
  const [recommendations, setRecommendations] = useState<StyleRecommendation[]>([]);
  const [recDisclaimer, setRecDisclaimer] = useState("");
  const [isLoadingRecs, setIsLoadingRecs] = useState(false);
  const [recError, setRecError] = useState<string | null>(null);

  const [selectedStyle, setSelectedStyle] = useState<StyleRecommendation | null>(null);
  const [tryOnStatus, setTryOnStatus] = useState<TryOnUiStatus>("idle");
  const [tryOnElapsedSeconds, setTryOnElapsedSeconds] = useState<number>(0);
  const [tryOnError, setTryOnError] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [previousJobId, setPreviousJobId] = useState<string | null>(null);
  const [pendingGenerationConfirmationStyle, setPendingGenerationConfirmationStyle] =
    useState<StyleRecommendation | null>(null);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [tryOnDisclaimer, setTryOnDisclaimer] = useState(DEFAULT_TRYON_DISCLAIMER);
  const [previews, setPreviews] = useState<GeneratedPreviewItem[]>([]);
  const [bookingChoice, setBookingChoice] = useState<SelectedStyleBookingChoice | null>(null);

  const clearPhotoOnly = useCallback(() => {
    pollRunIdRef.current += 1;
    isSubmittingTryOnRef.current = false;
    setPendingGenerationConfirmationStyle(null);
    setPhotoDataUrl(null);
    setAnalysis(null);
    setFaceShape(null);
    setGeneratedImageUrl(null);
    setPreviews([]);
    setTryOnStatus("idle");
    setTryOnElapsedSeconds(0);
    setTryOnError(null);
    setActiveJobId(null);
    setPreviousJobId(null);
  }, []);

  const resetSessionState = useCallback(() => {
    pollRunIdRef.current += 1;
    isSubmittingTryOnRef.current = false;
    hasAttemptedTryOnRef.current = false;
    setPendingGenerationConfirmationStyle(null);
    setStage("consent");
    setConsentAccepted(false);
    setSessionToken(null);
    setScanMode("camera");
    setPhotoDataUrl(null);
    setAnalysis(null);
    setFaceShape(null);
    setPrefs(DEFAULT_PREFS);
    setActiveCategory("all");
    setRecommendations([]);
    setRecDisclaimer("");
    setIsLoadingRecs(false);
    setRecError(null);
    setSelectedStyle(null);
    setTryOnStatus("idle");
    setTryOnElapsedSeconds(0);
    setTryOnError(null);
    setActiveJobId(null);
    setPreviousJobId(null);
    setGeneratedImageUrl(null);
    setTryOnDisclaimer(DEFAULT_TRYON_DISCLAIMER);
    setPreviews([]);
    setBookingChoice(null);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      resetSessionState();
    }
  }, [isOpen, resetSessionState]);

  const ensureServerSession = async (): Promise<string | null> => {
    if (sessionToken) return sessionToken;
    try {
      const res = await RuvexiApi.createStyleStudioSession(salonSlug, {
        consent_accepted: consentAccepted,
      });
      setSessionToken(res.session_token);
      return res.session_token;
    } catch {
      return null;
    }
  };

  const handleStartScanOrUpload = async (mode: "camera" | "upload") => {
    setScanMode(mode);
    setStage("scan");
    if (tryOnAvailable) {
      await ensureServerSession();
    }
  };

  const fetchRecommendations = async (categoryOverride?: string) => {
    if (!faceShape) {
      setRecError("Please select your face shape before loading recommendations.");
      return;
    }
    setIsLoadingRecs(true);
    setRecError(null);
    try {
      const cat = categoryOverride ?? activeCategory;
      const res = await RuvexiApi.getStyleStudioRecommendations(salonSlug, {
        face_shape: faceShape,
        face_metrics: analysis?.ok && analysis?.metrics ? analysis.metrics : undefined,
        preferred_length: prefs.preferred_length,
        preferred_style: prefs.preferred_style || undefined,
        maintenance: prefs.maintenance || undefined,
        hair_color: prefs.hair_color,
        category_filter: cat === "all" ? undefined : cat,
        limit: 6,
      });
      setRecommendations(res.recommendations || []);
      setRecDisclaimer(res.disclaimer || "");
      setStage("recommendations");
    } catch (err: any) {
      setRecError(err?.message || "Unable to load hairstyle recommendations.");
    } finally {
      setIsLoadingRecs(false);
    }
  };

  const pollExistingJob = async (
    jobId: string,
    activeToken: string,
    style: StyleRecommendation,
    runId: number
  ) => {
    let consecutiveRateLimits = 0;
    const startedAt = performance.now();
    const deadlineAt = startedAt + TRYON_MAX_POLL_DURATION_MS;

    while (true) {
      const remainingMs = deadlineAt - performance.now();
      if (remainingMs <= 0) {
        break;
      }

      const rawWaitMs = Math.min(TRYON_POLL_INTERVAL_MS * Math.pow(2, consecutiveRateLimits), 16000);
      const waitMs = Math.min(rawWaitMs, remainingMs);
      await new Promise((r) => setTimeout(r, waitMs));
      if (pollRunIdRef.current !== runId) return;

      const elapsedSec = Math.min(
        Math.round((performance.now() - startedAt) / 1000),
        Math.round(TRYON_MAX_POLL_DURATION_MS / 1000)
      );
      setTryOnElapsedSeconds(elapsedSec);

      const remainingBeforeRequestMs = deadlineAt - performance.now();
      if (remainingBeforeRequestMs <= 0) {
        break;
      }

      const controller = new AbortController();
      let deadlineTimer: ReturnType<typeof setTimeout> | undefined;
      try {
        const st = await Promise.race([
          RuvexiApi.getStyleStudioTryOnStatus(salonSlug, jobId, activeToken, controller.signal),
          new Promise<never>((_resolve, reject) => {
            deadlineTimer = setTimeout(() => {
              controller.abort();
              reject(new DOMException("Polling deadline exceeded", "AbortError"));
            }, remainingBeforeRequestMs);
          }),
        ]);
        if (deadlineTimer !== undefined) clearTimeout(deadlineTimer);
        if (pollRunIdRef.current !== runId) return;
        consecutiveRateLimits = 0;

        if (st.status === "completed" && st.result_image_url) {
          setGeneratedImageUrl(st.result_image_url);
          setTryOnStatus("completed");
          setPreviews((prev) => [
            ...prev,
            {
              styleId: style.id,
              styleName: style.name,
              hairColor: prefs.hair_color,
              imageUrl: st.result_image_url!,
            },
          ]);
          return;
        }
        if (st.status === "failed") {
          setTryOnStatus("failed");
          setTryOnError(st.error_message || "Virtual try-on failed. You can still select this style for booking.");
          return;
        }
        setTryOnStatus(st.status === "processing" ? "processing" : "pending");
      } catch (pollErr: any) {
        if (deadlineTimer !== undefined) clearTimeout(deadlineTimer);
        if (pollRunIdRef.current !== runId) return;
        if (performance.now() >= deadlineAt || pollErr?.name === "AbortError") {
          break;
        }
        const isRateLimited =
          pollErr?.status === 429 || /busy|rate.?limit|429/i.test(String(pollErr?.message || ""));
        if (isRateLimited && consecutiveRateLimits < 3) {
          consecutiveRateLimits += 1;
          continue;
        }
        setTryOnStatus("poll_error");
        setTryOnError(
          pollErr?.message
            ? `${pollErr.message} Your existing job is still active—you can check its status again without using another credit.`
            : "Unable to check preview status right now. Your existing job is still active—you can check its status again without using another credit."
        );
        return;
      }
    }

    if (pollRunIdRef.current === runId) {
      setTryOnStatus("timed_out");
      setTryOnError(
        "Preview is still processing after 4.5 minutes. You can check the status of this existing job without extra cost, or request a new generation."
      );
    }
  };

  const checkExistingTryOnJob = async () => {
    if (!selectedStyle || !activeJobId || !sessionToken || isSubmittingTryOnRef.current) return;
    isSubmittingTryOnRef.current = true;
    const runId = ++pollRunIdRef.current;

    setPendingGenerationConfirmationStyle(null);
    setTryOnStatus("pending");
    setTryOnError(null);
    setTryOnElapsedSeconds(0);

    try {
      await pollExistingJob(activeJobId, sessionToken, selectedStyle, runId);
    } catch (err: any) {
      if (pollRunIdRef.current === runId) {
        setTryOnStatus("poll_error");
        setTryOnError(
          err?.message
            ? `${err.message} Your existing job is still active—you can check its status again without using another credit.`
            : "Unable to check existing preview status. Your existing job is still active."
        );
      }
    } finally {
      if (pollRunIdRef.current === runId) {
        isSubmittingTryOnRef.current = false;
      }
    }
  };

  const executeTryOnGeneration = async (style: StyleRecommendation) => {
    if (!photoDataUrl || isSubmittingTryOnRef.current) return;
    isSubmittingTryOnRef.current = true;
    hasAttemptedTryOnRef.current = true;
    const runId = ++pollRunIdRef.current;

    if (activeJobId) {
      setPreviousJobId(activeJobId);
    }
    setActiveJobId(null);
    setSelectedStyle(style);
    setStage("preview");
    setTryOnStatus("submitting");
    setTryOnError(null);
    setGeneratedImageUrl(null);
    setTryOnElapsedSeconds(0);

    try {
      const activeToken = await ensureServerSession();
      if (!activeToken) {
        throw new Error("Could not establish a verified Style Studio session. You can still select this style for booking.");
      }

      const submitRes = await RuvexiApi.submitStyleStudioTryOn(
        salonSlug,
        {
          haircut_id: style.id,
          face_image_base64: photoDataUrl,
          hair_color:
            prefs.hair_color && prefs.hair_color !== "Keep my natural colour" ? prefs.hair_color : undefined,
          output_format: "png",
          consent_accepted: consentAccepted,
        },
        activeToken
      );

      if (pollRunIdRef.current !== runId) return;
      setActiveJobId(submitRes.job_id);
      setTryOnDisclaimer(submitRes.disclaimer);
      setTryOnStatus("pending");

      await pollExistingJob(submitRes.job_id, activeToken, style, runId);
    } catch (err: any) {
      if (pollRunIdRef.current === runId) {
        setTryOnStatus("failed");
        setTryOnError(err?.message || "Virtual try-on is currently unavailable.");
      }
    } finally {
      if (pollRunIdRef.current === runId) {
        isSubmittingTryOnRef.current = false;
      }
    }
  };

  const requestTryOnGeneration = (style: StyleRecommendation) => {
    if (!photoDataUrl || isSubmittingTryOnRef.current || pendingGenerationConfirmationStyle) return;
    if (!hasAttemptedTryOnRef.current) {
      void executeTryOnGeneration(style);
      return;
    }
    setPendingGenerationConfirmationStyle(style);
  };

  if (!isOpen) return null;

  const currentIdx = selectedStyle ? recommendations.findIndex((r) => r.id === selectedStyle.id) : -1;

  const handleClose = () => {
    resetSessionState();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#241710]/70 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="AI Style Studio"
    >
      <div className="w-full max-w-3xl rounded-3xl border border-[#D9C8B3] bg-[#FBF8F2] text-[#36251D] shadow-2xl overflow-hidden my-auto">
        <div className="px-5 sm:px-6 py-4 bg-[#F5ECE0] border-b border-[#D9C8B3] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {stage !== "consent" && (
              <button
                type="button"
                onClick={() => {
                  setPendingGenerationConfirmationStyle(null);
                  if (stage === "scan") setStage("consent");
                  else if (stage === "preferences") setStage("scan");
                  else if (stage === "recommendations") setStage("preferences");
                  else if (stage === "preview") {
                    pollRunIdRef.current += 1;
                    isSubmittingTryOnRef.current = false;
                    setStage("recommendations");
                  } else if (stage === "summary") setStage("recommendations");
                }}
                aria-label="Back"
                className="p-1.5 rounded-lg bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <Sparkles className="w-4 h-4 text-[#36251D]" />
            <span className="text-sm font-serif font-bold text-[#36251D]">AI Style Studio</span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close AI Style Studio"
            className="p-1.5 rounded-lg bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 max-h-[82vh] overflow-y-auto space-y-5">
          {pendingGenerationConfirmationStyle && (
            <div
              role="alertdialog"
              aria-label="Confirm New Hairstyle Generation"
              className="rounded-2xl border border-amber-700/40 bg-[#F5ECE0] p-4 space-y-3"
            >
              <p className="text-xs font-bold text-[#36251D]">
                Confirm New Preview Generation ({pendingGenerationConfirmationStyle.name})
              </p>
              <p className="text-xs text-[#756257] leading-relaxed">
                Submitting a new hairstyle generation request creates a new job and may consume another provider credit.
              </p>
              {activeJobId && (
                <p className="text-[11px] text-[#756257] font-mono">Current Active Job: {activeJobId}</p>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const styleToRun = pendingGenerationConfirmationStyle;
                    setPendingGenerationConfirmationStyle(null);
                    void executeTryOnGeneration(styleToRun);
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] cursor-pointer"
                >
                  Confirm New Generation
                </button>
                <button
                  type="button"
                  onClick={() => setPendingGenerationConfirmationStyle(null)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] border border-[#D9C8B3] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {stage === "consent" && (
            <StyleStudioConsent
              consentAccepted={consentAccepted}
              onConsentChange={setConsentAccepted}
              retentionDisclosure={retentionDisclosure}
              onStartScan={() => handleStartScanOrUpload("camera")}
              onUploadPhoto={() => handleStartScanOrUpload("upload")}
              onSkipToBooking={handleClose}
            />
          )}

          {stage === "scan" && (
            <div className="space-y-4">
              <FaceScanCamera
                mode={scanMode}
                photoDataUrl={photoDataUrl}
                onPhotoCaptured={(url, res) => {
                  setPhotoDataUrl(url);
                  setAnalysis(res);
                  setFaceShape(res.ok && res.estimatedShape ? res.estimatedShape : null);
                }}
                onRemovePhoto={clearPhotoOnly}
              />

              {photoDataUrl && (
                <>
                  <FaceShapeResult
                    selectedShape={faceShape}
                    isManualOnly={!analysis?.ok}
                    onSelectShape={setFaceShape}
                  />
                  <button
                    type="button"
                    disabled={!faceShape}
                    onClick={() => setStage("preferences")}
                    className="w-full py-3 rounded-xl text-xs font-bold bg-[#36251D] hover:bg-[#241710] disabled:opacity-40 disabled:cursor-not-allowed text-[#F2E7D5] cursor-pointer"
                  >
                    {faceShape ? "Continue to Style Preferences" : "Select a Face Shape to Continue"}
                  </button>
                </>
              )}

              {!photoDataUrl && (
                <div className="pt-2 border-t border-[#D9C8B3] space-y-3">
                  <FaceShapeResult
                    selectedShape={faceShape}
                    isManualOnly={true}
                    onSelectShape={setFaceShape}
                  />
                  {faceShape && (
                    <button
                      type="button"
                      onClick={() => setStage("preferences")}
                      className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] border border-[#D9C8B3] cursor-pointer"
                    >
                      Continue with Manual Face Shape Only
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {stage === "preferences" && (
            <div className="space-y-4">
              {recError && (
                <div className="rounded-xl border border-rose-700/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-800">
                  {recError}
                </div>
              )}
              <StylePreferenceForm
                value={prefs}
                onChange={setPrefs}
                isLoading={isLoadingRecs}
                onSubmit={() => fetchRecommendations("all")}
                onSkip={() => fetchRecommendations("all")}
              />
            </div>
          )}

          {stage === "recommendations" && (
            <div className="space-y-4">
              <HairstyleRecommendationGrid
                recommendations={recommendations}
                categories={categories}
                activeCategory={activeCategory}
                onCategoryChange={(cat) => {
                  setActiveCategory(cat);
                  fetchRecommendations(cat);
                }}
                selectedStyleId={selectedStyle?.id}
                tryOnAvailable={tryOnAvailable}
                hasPhoto={Boolean(photoDataUrl)}
                disclaimer={recDisclaimer}
                onSelectStyle={(style) => {
                  setSelectedStyle(style);
                  setBookingChoice({
                    hairstyleId: style.id,
                    hairstyleName: style.name,
                    hairColor: prefs.hair_color,
                    customerNote: "",
                    shareWithStylist: true,
                  });
                  setStage("summary");
                }}
                onRequestTryOn={requestTryOnGeneration}
              />

              {photoDataUrl && previews.length > 0 && (
                <StyleComparison
                  originalPhotoUrl={photoDataUrl}
                  previews={previews}
                  onSelectStyleId={(id) => {
                    const found = recommendations.find((r) => r.id === id);
                    if (found) {
                      setSelectedStyle(found);
                      setBookingChoice({
                        hairstyleId: found.id,
                        hairstyleName: found.name,
                        hairColor: prefs.hair_color,
                        customerNote: "",
                        shareWithStylist: true,
                      });
                      setStage("summary");
                    }
                  }}
                  onRemovePhoto={() => {
                    clearPhotoOnly();
                    setStage("scan");
                  }}
                  onStartAgain={resetSessionState}
                />
              )}
            </div>
          )}

          {stage === "preview" && selectedStyle && photoDataUrl && (
            <VirtualTryOnPreview
              style={selectedStyle}
              hairColor={prefs.hair_color}
              originalPhotoUrl={photoDataUrl}
              generatedImageUrl={generatedImageUrl}
              status={tryOnStatus}
              elapsedSeconds={tryOnElapsedSeconds}
              errorMessage={tryOnError}
              disclaimer={tryOnDisclaimer}
              activeJobId={activeJobId}
              previousJobId={previousJobId}
              onCheckExistingJob={checkExistingTryOnJob}
              onRequestNewGeneration={() => requestTryOnGeneration(selectedStyle)}
              canPrev={currentIdx > 0}
              canNext={currentIdx >= 0 && currentIdx < recommendations.length - 1}
              onPrevStyle={() => {
                if (currentIdx > 0) requestTryOnGeneration(recommendations[currentIdx - 1]);
              }}
              onNextStyle={() => {
                if (currentIdx >= 0 && currentIdx < recommendations.length - 1) {
                  requestTryOnGeneration(recommendations[currentIdx + 1]);
                }
              }}
              onGenerateAnother={() => {
                setPendingGenerationConfirmationStyle(null);
                setStage("recommendations");
              }}
              onUseThisStyle={() => {
                setBookingChoice({
                  hairstyleId: selectedStyle.id,
                  hairstyleName: selectedStyle.name,
                  hairColor: prefs.hair_color,
                  customerNote: "",
                  shareWithStylist: true,
                });
                setStage("summary");
              }}
            />
          )}

          {stage === "summary" && bookingChoice && (
            <StyleStudioBookingSummary
              selection={bookingChoice}
              onChange={setBookingChoice}
              onContinueToBooking={() => {
                onConfirmStyle(bookingChoice);
                resetSessionState();
                onClose();
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
