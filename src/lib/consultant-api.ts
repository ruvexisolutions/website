import { API_BASE_URL } from "@/lib/api-client";

export interface ConsultantStatus {
  analysisConfigured: boolean;
  analysisProvider: string;
  analysisModel: string;
  tryonConfigured: boolean;
  tryonProvider: string;
  tryonModel: string;
  storageConfigured: boolean;
  storageBucket: string;
  signedUrlTtlSeconds: number;
  defaultRetentionDays: number;
  maxPhotoBytes: number;
  minPhotoDimension: number;
  catalogueCount: number;
}

export interface ConsultantProfile {
  id: string;
  userId: string;
  salonId: string;
  photoProcessingConsent: boolean;
  consentVersion: string;
  consentedAt: string | null;
  modelTrainingConsent: boolean;
  retentionDays: number;
  activeAnalysisId: string | null;
}

export interface PhotoValidationReport {
  angle: string;
  valid: boolean;
  width?: number;
  height?: number;
  brightness?: number;
  sharpness?: number;
  issues: string[];
  warnings: string[];
}

export interface FacialAnalysis {
  id: string;
  status: string;
  hasPhotos: boolean;
  frontPhotoUrl?: string | null;
  leftPhotoUrl?: string | null;
  rightPhotoUrl?: string | null;
  photosDeletedAt?: string | null;
  primaryFaceShape: string;
  secondaryCharacteristics: string[];
  isHybrid: boolean;
  proportions: Record<string, string>;
  hairlineShape: string;
  symmetryNotes: string;
  confidenceScore: number;
  confidenceLevel: "high" | "medium" | "low";
  explanation: string;
  uncertaintyNotes: string;
  aiProvider: string;
  aiModel: string;
  createdAt: string;
}

export interface HairAnalysis {
  id: string;
  facialAnalysisId: string;
  hairType: string;
  density: string;
  thickness: string;
  volume: string;
  naturalDirection: string;
  existingLength: string;
  hairlineCharacteristics: string;
  visibleRecessionNotes: string;
  confidenceScore: number;
  confidenceLevel: "high" | "medium" | "low";
  nonMedicalDisclaimer: string;
}

export interface ConsultantPreferences {
  id?: string;
  preferredLength?: string | null;
  appearance?: string | null;
  maintenance?: string | null;
  stylingProducts?: string | null;
  fadePreference?: string | null;
  willingnessToExperiment?: string | null;
  notes?: string;
}

export interface RecommendedHairstyle {
  hairstyleId: string;
  tryonHaircutId: string;
  name: string;
  category: string;
  description: string;
  suitabilityScore: number;
  whyItSuitsFace: string;
  hairTextureCompatibility: string;
  suggestedTopLength: string;
  suggestedSideLength: string;
  fadeRecommendation: string;
  fadeOptions: string[];
  maintenanceDifficulty: string;
  stylingTimeMinutes: number;
  recommendedProducts: string[];
  stylingInstructions: string[];
  barberCuttingNotes: string[];
  fringeNotes: string;
  beardCompatibility: string;
  experimentalLevel: string;
  lessSuitableReason: string;
}

export interface RecommendationSnapshot {
  id: string;
  engineVersion: string;
  topRecommendations: RecommendedHairstyle[];
  experimentalAlternatives: RecommendedHairstyle[];
  lessSuitable: RecommendedHairstyle[];
  createdAt: string;
}

export interface CustomisationState {
  fadeType: string;
  hairLength: string;
  frontVolume: string;
  hairTexture: string;
  fringe: string;
  sidePart: string;
  hairDirection: string;
  beardCompatibility: string;
  hairColor: string;
}

export interface GeneratedPreview {
  id: string;
  facialAnalysisId: string;
  hairstyleId: string;
  hairstyleName: string;
  customisationId: string | null;
  viewAngle: string;
  provider: string;
  model: string;
  status: "queued" | "processing" | "completed" | "failed" | "deleted";
  errorMessage: string | null;
  identityDisclaimer: string;
  hasImage: boolean;
  originalImageUrl: string | null;
  previewImageUrl: string | null;
  createdAt: string;
}

export interface SavedHairstyle {
  id: string;
  facialAnalysisId: string;
  hairstyleId: string;
  hairstyleName: string;
  previewId: string | null;
  customisationId: string | null;
  suitabilityScore: number | null;
  isFinalSelection: boolean;
  notes: string;
  createdAt: string;
}

export interface BarberReport {
  id: string;
  facialAnalysisId: string;
  hairstyleId: string;
  hairstyleName: string;
  previewId: string | null;
  shareToken: string;
  hasPdf: boolean;
  frontPreviewUrl?: string | null;
  report: {
    hairstyleName: string;
    suitabilityScore?: number;
    generatedAtLabel?: string;
    fadeType: string;
    recommendedTopLength: string;
    recommendedSideLength: string;
    textureAndDirection: string;
    fringeInstructions: string;
    beardCompatibility: string;
    barberCuttingInstructions: string[];
    dailyStylingInstructions: string[];
    suggestedProducts: string[];
    maintenanceNotes: string;
    measurementsDisclaimer: string;
    hasFrontReference?: boolean;
    hasSideReference?: boolean;
    hasBackReference?: boolean;
  };
  createdAt: string;
}

export interface ConsultantDashboardData {
  status: ConsultantStatus;
  profile: ConsultantProfile;
  activeAnalysis: FacialAnalysis | null;
  hairAnalysis: HairAnalysis | null;
  preferences: ConsultantPreferences | null;
  recommendations: RecommendationSnapshot | null;
  analyses: FacialAnalysis[];
  previews: GeneratedPreview[];
  savedHairstyles: SavedHairstyle[];
  barberReports: BarberReport[];
  history: Array<{
    id: string;
    eventType: string;
    summary: string;
    createdAt: string;
  }>;
}

export class ConsultantApiError extends Error {
  status: number;
  issues?: string[];
  reports?: Record<string, PhotoValidationReport>;

  constructor(
    message: string,
    status: number,
    issues?: string[],
    reports?: Record<string, PhotoValidationReport>
  ) {
    super(message);
    this.status = status;
    this.issues = issues;
    this.reports = reports;
  }
}

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (typeof window !== "undefined") {
    try {
      const token = localStorage.getItem("Ruvexi_token");
      if (token) headers["Authorization"] = `Bearer ${token}`;
    } catch {}
  }
  return headers;
}

async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE_URL}/consultant${path}`, {
    ...init,
    headers: { ...authHeaders(), ...(init.headers as Record<string, string>) },
  });
  if (!res.ok) {
    let payload: any = null;
    try {
      payload = await res.json();
    } catch {}
    const detail = payload?.detail;
    if (detail && typeof detail === "object") {
      throw new ConsultantApiError(
        detail.message || `Request failed (HTTP ${res.status})`,
        res.status,
        Array.isArray(detail.issues) ? detail.issues : undefined,
        detail.reports
      );
    }
    throw new ConsultantApiError(
      typeof detail === "string" ? detail : `Request failed (HTTP ${res.status})`,
      res.status
    );
  }
  return (await res.json()) as T;
}

export const ConsultantApi = {
  getDashboard: () => req<ConsultantDashboardData>("/dashboard"),
  updateConsent: (body: {
    photoProcessingConsent: boolean;
    modelTrainingConsent: boolean;
    retentionDays: number;
  }) =>
    req<{ profile: ConsultantProfile }>("/profile/consent", {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  validatePhotos: (body: {
    frontPhoto?: string;
    leftPhoto?: string;
    rightPhoto?: string;
  }) =>
    req<{ valid: boolean; reports: Record<string, PhotoValidationReport> }>(
      "/photos/validate",
      { method: "POST", body: JSON.stringify(body) }
    ),
  createAnalysis: (body: {
    frontPhoto: string;
    leftPhoto: string;
    rightPhoto: string;
    consentAccepted: boolean;
    mediapipeMetrics?: Record<string, unknown>;
  }) =>
    req<{ facialAnalysis: FacialAnalysis; hairAnalysis: HairAnalysis }>(
      "/analyses",
      { method: "POST", body: JSON.stringify(body) }
    ),
  getAnalysis: (id: string) =>
    req<{
      facialAnalysis: FacialAnalysis;
      hairAnalysis: HairAnalysis | null;
      preferences: ConsultantPreferences | null;
      recommendations: RecommendationSnapshot | null;
    }>(`/analyses/${encodeURIComponent(id)}`),
  deleteAnalysis: (id: string) =>
    req<{ status: string }>(`/analyses/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  savePreferences: (analysisId: string, prefs: ConsultantPreferences) =>
    req<{ preferences: ConsultantPreferences }>(
      `/analyses/${encodeURIComponent(analysisId)}/preferences`,
      { method: "PUT", body: JSON.stringify(prefs) }
    ),
  generateRecommendations: (analysisId: string) =>
    req<{ recommendations: RecommendationSnapshot }>(
      `/analyses/${encodeURIComponent(analysisId)}/recommendations`,
      { method: "POST" }
    ),
  generatePreview: (body: {
    facialAnalysisId: string;
    hairstyleId: string;
    viewAngle: "front" | "left" | "right";
    customisation: CustomisationState;
  }) =>
    req<{ preview: GeneratedPreview }>("/previews", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getPreview: (id: string) =>
    req<{ preview: GeneratedPreview }>(`/previews/${encodeURIComponent(id)}`),
  deletePreview: (id: string) =>
    req<{ status: string }>(`/previews/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  saveHairstyle: (body: {
    facialAnalysisId: string;
    hairstyleId: string;
    hairstyleName: string;
    previewId?: string | null;
    customisationId?: string | null;
    suitabilityScore?: number | null;
    isFinalSelection?: boolean;
    notes?: string;
  }) =>
    req<{ savedHairstyle: SavedHairstyle }>("/saved", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  patchSaved: (id: string, body: { isFinalSelection?: boolean; notes?: string }) =>
    req<{ savedHairstyle: SavedHairstyle }>(`/saved/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deleteSaved: (id: string) =>
    req<{ status: string }>(`/saved/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  createReport: (body: {
    facialAnalysisId: string;
    hairstyleId: string;
    previewId?: string | null;
    sidePreviewId?: string | null;
    customisationId?: string | null;
  }) =>
    req<{ report: BarberReport }>("/reports", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getSharedReport: (shareToken: string) =>
    req<{ report: BarberReport }>(`/reports/shared/${encodeURIComponent(shareToken)}`),
  downloadReportPdf: async (reportId: string, filename: string) => {
    const res = await fetch(
      `${API_BASE_URL}/consultant/reports/${encodeURIComponent(reportId)}/pdf`,
      { headers: authHeaders() }
    );
    if (!res.ok) throw new Error(`Could not download PDF (HTTP ${res.status})`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  deleteAllPhotos: () =>
    req<{ status: string; deletedObjects: number }>("/privacy/photos", {
      method: "DELETE",
    }),
};
