"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Bookmark,
  Camera,
  FileText,
  History,
  LayoutDashboard,
  Lock,
  RefreshCw,
  Scissors,
  Settings,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import { useRuvexi } from "@/lib/ruvexi-context";
import {
  BarberReport,
  ConsultantApi,
  ConsultantApiError,
  ConsultantDashboardData,
  ConsultantPreferences,
  GeneratedPreview,
  RecommendedHairstyle,
  SavedHairstyle,
} from "@/lib/consultant-api";
import { OnboardingConsentStep } from "@/components/consultant/OnboardingConsentStep";
import { PhotoCaptureStep } from "@/components/consultant/PhotoCaptureStep";
import { AnalysisResultsStep } from "@/components/consultant/AnalysisResultsStep";
import { PreferencesStep } from "@/components/consultant/PreferencesStep";
import { RecommendationsStep } from "@/components/consultant/RecommendationsStep";
import { VirtualTryOnStep } from "@/components/consultant/VirtualTryOnStep";
import { ComparisonStep } from "@/components/consultant/ComparisonStep";
import { BarberReportStep } from "@/components/consultant/BarberReportStep";

type ViewKey =
  | "onboarding"
  | "photos"
  | "analysis"
  | "preferences"
  | "recommendations"
  | "tryon"
  | "compare"
  | "report"
  | "dashboard"
  | "settings";

function ConsultantPageInner() {
  const searchParams = useSearchParams();
  const returnSalonSlug = searchParams.get("salon") || "";
  const { isAuthenticated } = useRuvexi();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ConsultantDashboardData | null>(null);
  const [globalErr, setGlobalErr] = useState<string | null>(null);
  const [view, setView] = useState<ViewKey>("dashboard");

  const [consentSaving, setConsentSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [photoErr, setPhotoErr] = useState<string | null>(null);
  const [photoIssues, setPhotoIssues] = useState<string[] | undefined>(undefined);
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [selectedStyle, setSelectedStyle] = useState<RecommendedHairstyle | null>(null);
  const [activeReport, setActiveReport] = useState<BarberReport | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setGlobalErr(null);
    try {
      const dash = await ConsultantApi.getDashboard();
      setData(dash);
      if (dash.barberReports.length > 0 && !activeReport) {
        setActiveReport(dash.barberReports[0]);
      }
      if (!dash.activeAnalysis) {
        setView(dash.profile.photoProcessingConsent ? "photos" : "onboarding");
      }
    } catch (e: any) {
      setGlobalErr(e?.message || "Could not load Hairstyle Consultant workspace.");
    } finally {
      setLoading(false);
    }
  }, [activeReport]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && isAuthenticated) {
      void loadDashboard();
    } else if (mounted) {
      setLoading(false);
    }
  }, [mounted, isAuthenticated, loadDashboard]);

  const allRecStyles = useMemo(() => {
    if (!data?.recommendations) return [];
    return [
      ...data.recommendations.topRecommendations,
      ...data.recommendations.experimentalAlternatives,
    ];
  }, [data?.recommendations]);

  const savedIds = useMemo(
    () => new Set((data?.savedHairstyles || []).map((s) => s.hairstyleId)),
    [data?.savedHairstyles]
  );

  const handleConsentStart = async (payload: {
    photoProcessingConsent: boolean;
    modelTrainingConsent: boolean;
    retentionDays: number;
  }) => {
    setConsentSaving(true);
    setGlobalErr(null);
    try {
      const res = await ConsultantApi.updateConsent(payload);
      setData((prev) => (prev ? { ...prev, profile: res.profile } : prev));
      setView("photos");
    } catch (e: any) {
      setGlobalErr(e?.message || "Could not save consent preferences.");
    } finally {
      setConsentSaving(false);
    }
  };

  const handleAnalyzePhotos = async (photos: { front: string; left: string; right: string }) => {
    setAnalyzing(true);
    setPhotoErr(null);
    setPhotoIssues(undefined);
    try {
      const res = await ConsultantApi.createAnalysis({
        frontPhoto: photos.front,
        leftPhoto: photos.left,
        rightPhoto: photos.right,
        consentAccepted: true,
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              activeAnalysis: res.facialAnalysis,
              hairAnalysis: res.hairAnalysis,
              analyses: [res.facialAnalysis, ...prev.analyses],
              preferences: null,
              recommendations: null,
            }
          : prev
      );
      setView("analysis");
      notify("Facial & hair analysis completed.");
    } catch (e: any) {
      if (e instanceof ConsultantApiError) {
        setPhotoErr(e.message);
        setPhotoIssues(e.issues);
      } else {
        setPhotoErr(e?.message || "Analysis failed.");
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSavePrefs = async (prefs: ConsultantPreferences) => {
    if (!data?.activeAnalysis) return;
    setPrefsSaving(true);
    setGlobalErr(null);
    try {
      const savedPref = await ConsultantApi.savePreferences(data.activeAnalysis.id, prefs);
      const recRes = await ConsultantApi.generateRecommendations(data.activeAnalysis.id);
      setData((prev) =>
        prev ? { ...prev, preferences: savedPref.preferences, recommendations: recRes.recommendations } : prev
      );
      setView("recommendations");
      notify("Ranked recommendations generated from your analysis.");
    } catch (e: any) {
      setGlobalErr(e?.message || "Could not generate recommendations.");
    } finally {
      setPrefsSaving(false);
    }
  };

  const handleSaveStyle = async (style: RecommendedHairstyle, preview?: GeneratedPreview | null) => {
    if (!data?.activeAnalysis) return;
    try {
      const res = await ConsultantApi.saveHairstyle({
        facialAnalysisId: data.activeAnalysis.id,
        hairstyleId: style.hairstyleId,
        hairstyleName: style.name,
        previewId: preview?.id || null,
        customisationId: preview?.customisationId || null,
        suitabilityScore: style.suitabilityScore,
      });
      setData((prev) =>
        prev ? { ...prev, savedHairstyles: [res.savedHairstyle, ...prev.savedHairstyles] } : prev
      );
      notify(`Saved "${style.name}" to your shortlist.`);
    } catch (e: any) {
      setGlobalErr(e?.message || "Could not save hairstyle.");
    }
  };

  const handleCreateReport = async (hairstyleId: string, previewId?: string | null, customisationId?: string | null) => {
    if (!data?.activeAnalysis) return;
    setGlobalErr(null);
    try {
      const res = await ConsultantApi.createReport({
        facialAnalysisId: data.activeAnalysis.id,
        hairstyleId,
        previewId: previewId || null,
        customisationId: customisationId || null,
      });
      setActiveReport(res.report);
      setData((prev) =>
        prev ? { ...prev, barberReports: [res.report, ...prev.barberReports] } : prev
      );
      setView("report");
      notify("Barber-ready report created.");
    } catch (e: any) {
      setGlobalErr(e?.message || "Could not generate barber report.");
    }
  };

  const handleSelectFinal = async (item: SavedHairstyle) => {
    try {
      await ConsultantApi.patchSaved(item.id, { isFinalSelection: true });
      setData((prev) =>
        prev
          ? {
              ...prev,
              savedHairstyles: prev.savedHairstyles.map((s) => ({
                ...s,
                isFinalSelection: s.id === item.id,
              })),
            }
          : prev
      );
      notify(`Selected "${item.hairstyleName}" as your final choice.`);
    } catch (e: any) {
      setGlobalErr(e?.message || "Could not update final selection.");
    }
  };

  const handleRemoveSaved = async (id: string) => {
    try {
      await ConsultantApi.deleteSaved(id);
      setData((prev) =>
        prev ? { ...prev, savedHairstyles: prev.savedHairstyles.filter((s) => s.id !== id) } : prev
      );
    } catch (e: any) {
      setGlobalErr(e?.message || "Could not remove saved hairstyle.");
    }
  };

  const handleDeleteAllPhotos = async () => {
    try {
      const res = await ConsultantApi.deleteAllPhotos();
      notify(`Deleted ${res.deletedObjects} stored photo/preview files.`);
      await loadDashboard();
    } catch (e: any) {
      setGlobalErr(e?.message || "Failed to delete photos.");
    }
  };

  const handleOpenPastAnalysis = async (id: string) => {
    try {
      const detail = await ConsultantApi.getAnalysis(id);
      setData((prev) =>
        prev
          ? {
              ...prev,
              activeAnalysis: detail.facialAnalysis,
              hairAnalysis: detail.hairAnalysis,
              preferences: detail.preferences,
              recommendations: detail.recommendations,
            }
          : prev
      );
      setView(detail.recommendations ? "recommendations" : "analysis");
    } catch (e: any) {
      setGlobalErr(e?.message || "Could not load analysis.");
    }
  };

  if (!mounted || loading) {
    return (
      <div className="min-h-screen bg-[#F2E7D5] flex items-center justify-center p-8 text-xs font-mono text-[#756257] gap-3">
        <RefreshCw className="w-5 h-5 animate-spin text-[#36251D]" />
        Loading AI Personal Hairstyle Consultant...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F2E7D5] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-8 text-center space-y-5 shadow-lg">
          <div className="w-12 h-12 rounded-2xl bg-[#36251D] text-[#E4CFB7] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-serif font-bold text-[#241710]">
            AI Personal Hairstyle Consultant
          </h1>
          <p className="text-xs text-[#756257] leading-relaxed">
            Sign in to privately upload photographs, run facial and hair analysis, generate identity-preserving try-on previews, and download barber-ready haircut reports.
          </p>
          <div className="flex flex-col gap-2.5">
            <Link
              href="/login"
              className="py-3 px-4 rounded-xl bg-[#36251D] text-[#F2E7D5] text-xs font-bold uppercase tracking-wider"
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className="py-3 px-4 rounded-xl bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3] text-xs font-bold uppercase tracking-wider"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems: Array<{ key: ViewKey; label: string; icon: any; disabled?: boolean }> = [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { key: "onboarding", label: "1. Onboarding", icon: Sparkles },
    { key: "photos", label: "2. Photos", icon: Camera, disabled: !data?.profile.photoProcessingConsent },
    { key: "analysis", label: "3–4. Profile", icon: User, disabled: !data?.activeAnalysis || !data?.hairAnalysis },
    { key: "preferences", label: "5. Preferences", icon: Scissors, disabled: !data?.activeAnalysis },
    { key: "recommendations", label: "6. Matches", icon: Sparkles, disabled: !data?.recommendations },
    { key: "tryon", label: "7–8. Try-On", icon: Camera, disabled: !data?.activeAnalysis || allRecStyles.length === 0 },
    { key: "compare", label: "9. Compare", icon: Bookmark },
    { key: "report", label: "10. Barber Report", icon: FileText, disabled: !activeReport },
    { key: "settings", label: "Privacy", icon: Settings },
  ];

  const integrationIncomplete =
    data?.status && (!data.status.storageConfigured || !data.status.analysisConfigured);

  return (
    <div className="min-h-screen bg-[#F2E7D5] text-[#36251D]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#A97843] font-bold">
              RUVEXI Grooming Intelligence
            </span>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#241710]">
              AI Personal Hairstyle Consultant
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView(data?.profile.photoProcessingConsent ? "photos" : "onboarding")}
              className="px-4 py-2 rounded-xl bg-[#36251D] text-[#F2E7D5] text-xs font-bold cursor-pointer"
            >
              Start New Analysis
            </button>
            <Link
              href={returnSalonSlug ? `/book/${encodeURIComponent(returnSalonSlug)}` : "/dashboard"}
              className="px-4 py-2 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3] text-xs font-semibold text-[#36251D]"
            >
              {returnSalonSlug ? "Back to Booking" : "Salon Console"}
            </Link>
          </div>
        </div>

        {/* Navigation Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              disabled={item.disabled}
              onClick={() => setView(item.key)}
              className={`px-3 py-2 rounded-xl text-[11px] font-bold whitespace-nowrap inline-flex items-center gap-1.5 border transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                view === item.key
                  ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D]"
                  : "bg-[#FBF8F2] text-[#756257] border-[#D9C8B3] hover:text-[#241710]"
              }`}
            >
              <item.icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          ))}
        </div>

        {toast && (
          <div className="p-3 rounded-xl bg-[#E6EEE7] border border-[#526B55]/40 text-xs font-semibold text-[#526B55]">
            {toast}
          </div>
        )}

        {integrationIncomplete && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Integration setup notice:</strong>{" "}
              {!data?.status.storageConfigured && "Private Supabase Storage (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CONSULTANT_STORAGE_BUCKET`) is not configured. "}
              {!data?.status.analysisConfigured && "AI Analysis provider (`GEMINI_API_KEY`) is not configured. "}
              Endpoints fail closed honestly rather than returning mock results.
            </div>
          </div>
        )}

        {globalErr && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-[#9E3F35] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{globalErr}</span>
          </div>
        )}

        {/* Views */}
        {view === "dashboard" && data && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Face Profile", value: data.activeAnalysis?.primaryFaceShape || "Not analysed", action: () => setView(data.activeAnalysis ? "analysis" : "onboarding") },
                { label: "Hair Profile", value: data.hairAnalysis?.hairType || "Not analysed", action: () => setView(data.hairAnalysis ? "analysis" : "onboarding") },
                { label: "Saved Styles", value: `${data.savedHairstyles.length}`, action: () => setView("compare") },
                { label: "Barber Reports", value: `${data.barberReports.length}`, action: () => data.barberReports[0] && (setActiveReport(data.barberReports[0]), setView("report")) },
              ].map((card) => (
                <button
                  key={card.label}
                  type="button"
                  onClick={card.action}
                  className="text-left p-5 rounded-2xl bg-[#FBF8F2] border border-[#D9C8B3] hover:border-[#36251D] transition-colors cursor-pointer"
                >
                  <span className="text-[10px] font-mono uppercase text-[#9A8678] block">{card.label}</span>
                  <span className="text-xl font-serif font-bold text-[#241710] capitalize mt-1 block">{card.value}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-6 space-y-4">
                <h2 className="font-serif font-bold text-lg text-[#241710] inline-flex items-center gap-2">
                  <History className="w-4 h-4 text-[#A97843]" /> Previous Analyses
                </h2>
                {data.analyses.length === 0 ? (
                  <p className="text-xs text-[#756257]">No analyses yet. Start your first consultation to build your face &amp; hair profile.</p>
                ) : (
                  <div className="space-y-2.5">
                    {data.analyses.map((a) => (
                      <div key={a.id} className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] flex items-center justify-between gap-3">
                        <div>
                          <div className="text-xs font-bold text-[#241710] capitalize">
                            {a.primaryFaceShape} {a.isHybrid ? "(Hybrid)" : ""} · {Math.round(a.confidenceScore * 100)}% conf.
                          </div>
                          <div className="text-[10px] font-mono text-[#9A8678]">
                            {a.createdAt ? new Date(a.createdAt).toLocaleString() : ""} · {a.hasPhotos ? "Photos stored privately" : "Photos deleted"}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenPastAnalysis(a.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#E8D8C4] text-[#36251D] text-[11px] font-bold cursor-pointer"
                        >
                          Open
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-6 space-y-4">
                <h2 className="font-serif font-bold text-lg text-[#241710]">Barber Reports &amp; Previews</h2>
                {data.barberReports.length === 0 ? (
                  <p className="text-xs text-[#756257]">No barber reports generated yet. Select a hairstyle to create a printable PDF guide.</p>
                ) : (
                  <div className="space-y-2.5">
                    {data.barberReports.map((rep) => (
                      <div key={rep.id} className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] flex items-center justify-between gap-3">
                        <div>
                          <div className="text-xs font-bold text-[#241710]">{rep.hairstyleName}</div>
                          <div className="text-[10px] font-mono text-[#9A8678]">
                            {rep.createdAt ? new Date(rep.createdAt).toLocaleDateString() : ""}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveReport(rep);
                            setView("report");
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#36251D] text-[#F2E7D5] text-[11px] font-bold cursor-pointer"
                        >
                          Show Barber
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {view === "onboarding" && data && (
          <OnboardingConsentStep
            initialConsent={data.profile.photoProcessingConsent}
            initialTrainingConsent={data.profile.modelTrainingConsent}
            initialRetentionDays={data.profile.retentionDays}
            saving={consentSaving}
            onStart={handleConsentStart}
          />
        )}

        {view === "photos" && (
          <PhotoCaptureStep
            analyzing={analyzing}
            error={photoErr}
            errorIssues={photoIssues}
            onAnalyze={handleAnalyzePhotos}
          />
        )}

        {view === "analysis" && data?.activeAnalysis && data.hairAnalysis && (
          <AnalysisResultsStep
            facial={data.activeAnalysis}
            hair={data.hairAnalysis}
            onContinue={() => setView("preferences")}
          />
        )}

        {view === "preferences" && (
          <PreferencesStep
            initial={data?.preferences}
            submitting={prefsSaving}
            onSubmit={handleSavePrefs}
          />
        )}

        {view === "recommendations" && data?.recommendations && (
          <RecommendationsStep
            snapshot={data.recommendations}
            savedIds={savedIds}
            onSave={(s) => void handleSaveStyle(s)}
            onTryOn={(s) => {
              setSelectedStyle(s);
              setView("tryon");
            }}
            onCreateReport={(s) => void handleCreateReport(s.hairstyleId)}
          />
        )}

        {view === "tryon" && data?.activeAnalysis && (selectedStyle || allRecStyles[0]) && (
          <VirtualTryOnStep
            analysisId={data.activeAnalysis.id}
            selectedStyle={selectedStyle || allRecStyles[0]}
            allStyles={allRecStyles}
            existingPreviews={data.previews}
            tryonConfigured={data.status.tryonConfigured}
            onSelectStyle={(s) => setSelectedStyle(s)}
            onPreviewUpdated={(prv) =>
              setData((prev) => {
                if (!prev) return prev;
                const exists = prev.previews.some((p) => p.id === prv.id);
                return {
                  ...prev,
                  previews: exists
                    ? prev.previews.map((p) => (p.id === prv.id ? prv : p))
                    : [prv, ...prev.previews],
                };
              })
            }
            onSavePreview={(s, prv) => void handleSaveStyle(s, prv)}
            onOpenComparison={() => setView("compare")}
            onCreateReport={(s, prv) => void handleCreateReport(s.hairstyleId, prv?.id, prv?.customisationId)}
          />
        )}

        {view === "compare" && data && (
          <ComparisonStep
            saved={data.savedHairstyles}
            previews={data.previews}
            recommendations={allRecStyles}
            onSelectFinal={handleSelectFinal}
            onRemoveSaved={handleRemoveSaved}
            onGenerateReport={(item) =>
              void handleCreateReport(item.hairstyleId, item.previewId, item.customisationId)
            }
          />
        )}

        {view === "report" && activeReport && <BarberReportStep report={activeReport} />}

        {view === "settings" && data && (
          <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-6 sm:p-8 space-y-5">
            <h2 className="text-2xl font-serif font-bold text-[#241710]">Account Settings &amp; Privacy</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
                <span className="text-[10px] font-mono uppercase text-[#9A8678] block">Storage Bucket</span>
                <span className="font-bold text-[#241710]">
                  {data.status.storageBucket} ({data.status.storageConfigured ? "Connected" : "Unconfigured"})
                </span>
              </div>
              <div className="p-4 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
                <span className="text-[10px] font-mono uppercase text-[#9A8678] block">Retention Policy</span>
                <span className="font-bold text-[#241710]">{data.profile.retentionDays} days (private signed URLs)</span>
              </div>
              <div className="p-4 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
                <span className="text-[10px] font-mono uppercase text-[#9A8678] block">Model Training Consent</span>
                <span className="font-bold text-[#241710]">
                  {data.profile.modelTrainingConsent ? "Opted in" : "Disabled (default)"}
                </span>
              </div>
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void handleDeleteAllPhotos()}
                className="px-5 py-3 rounded-xl bg-[#9E3F35] hover:bg-[#82322A] text-[#FFFDF9] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" /> Delete All Uploaded Photos &amp; Previews
              </button>
              <button
                type="button"
                onClick={() => setView("onboarding")}
                className="px-5 py-3 rounded-xl bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3] text-xs font-bold cursor-pointer"
              >
                Update Consent Settings
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ConsultantPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F2E7D5] flex items-center justify-center p-8 text-xs font-mono text-[#756257]">
          Loading AI Personal Hairstyle Consultant...
        </div>
      }
    >
      <ConsultantPageInner />
    </Suspense>
  );
}
