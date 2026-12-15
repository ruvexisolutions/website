"use client";

export type FaceShape = "oval" | "round" | "square" | "heart" | "oblong" | "diamond";

export interface FaceMetrics {
  face_length_to_width: number;
  jaw_to_cheekbone_ratio: number;
  forehead_to_cheekbone_ratio: number;
}

export interface FaceScanAnalysis {
  ok: boolean;
  faceCount: number;
  lightingOk: boolean;
  modelUnavailable?: boolean;
  issue?: string;
  estimatedShape?: FaceShape;
  metrics?: FaceMetrics;
}

export const FACE_SHAPE_OPTIONS: Array<{
  id: FaceShape;
  label: string;
  summary: string;
}> = [
  { id: "oval", label: "Oval", summary: "Balanced length and softly rounded jaw" },
  { id: "round", label: "Round", summary: "Similar width and length with soft cheek curves" },
  { id: "square", label: "Square", summary: "Defined jawline with balanced forehead width" },
  { id: "heart", label: "Heart", summary: "Wider brow tapering toward a narrower chin" },
  { id: "oblong", label: "Oblong", summary: "Noticeably longer vertical facial proportion" },
  { id: "diamond", label: "Diamond", summary: "Prominent cheekbones with narrower brow and jaw" },
];

// Pinned to exact installed @mediapipe/tasks-vision version in website/package.json
const MEDIAPIPE_WASM_BASE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm";
const MEDIAPIPE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

let landmarkerPromise: Promise<any> | null = null;

export function resetLandmarkerCacheForTests() {
  landmarkerPromise = null;
}

async function getLandmarker() {
  if (typeof window === "undefined") return null;
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      try {
        const vision = await import("@mediapipe/tasks-vision");
        const fileset = await vision.FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_BASE);
        return await vision.FaceLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: MEDIAPIPE_MODEL_URL,
          },
          runningMode: "IMAGE",
          numFaces: 2,
          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: false,
        });
      } catch {
        return null;
      }
    })();
  }
  return landmarkerPromise;
}

function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function classifyFaceShapeFromRatios(metrics: FaceMetrics): FaceShape {
  const { face_length_to_width: lw, jaw_to_cheekbone_ratio: jc, forehead_to_cheekbone_ratio: fc } = metrics;
  if (lw >= 1.52) return "oblong";
  if (lw <= 1.15 && jc >= 0.82) return fc < 0.92 ? "round" : "square";
  if (jc >= 0.92 && fc >= 0.9) return "square";
  if (fc >= 0.95 && jc <= 0.78) return "heart";
  if (fc <= 0.85 && jc <= 0.82) return "diamond";
  return "oval";
}

function measureCanvasLighting(canvas: HTMLCanvasElement): { meanLuma: number; ok: boolean; issue?: string } {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { meanLuma: 128, ok: true };
  const sampleW = Math.min(canvas.width, 160);
  const sampleH = Math.min(canvas.height, 160);
  const data = ctx.getImageData(0, 0, sampleW, sampleH).data;
  let total = 0;
  const pixels = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    total += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  }
  const meanLuma = pixels > 0 ? total / pixels : 128;
  if (meanLuma < 42) {
    return { meanLuma, ok: false, issue: "Lighting looks too dim. Move toward a brighter light source." };
  }
  if (meanLuma > 238) {
    return { meanLuma, ok: false, issue: "Image is overexposed. Avoid harsh direct glare." };
  }
  return { meanLuma, ok: true };
}

function hasValidLandmarks(lm: any): boolean {
  if (!Array.isArray(lm) || lm.length < 455) return false;
  const requiredIndices = [10, 152, 234, 454, 172, 397, 103, 332];
  return requiredIndices.every(
    (idx) =>
      lm[idx] &&
      typeof lm[idx].x === "number" &&
      typeof lm[idx].y === "number" &&
      Number.isFinite(lm[idx].x) &&
      Number.isFinite(lm[idx].y)
  );
}

/**
 * Performs purely on-device facial landmark & lighting analysis without uploading any image.
 * Fails closed (no synthetic oval or fabricated ratios) if MediaPipe cannot load.
 */
export async function analyzeFaceOnDevice(
  canvas: HTMLCanvasElement,
  landmarkerOverride?: any
): Promise<FaceScanAnalysis> {
  if (canvas.width < 200 || canvas.height < 200) {
    return {
      ok: false,
      faceCount: 0,
      lightingOk: false,
      issue: "Photo resolution is too low. Please use a clearer portrait photo.",
    };
  }

  const lighting = measureCanvasLighting(canvas);
  if (!lighting.ok) {
    return {
      ok: false,
      faceCount: 0,
      lightingOk: false,
      issue: lighting.issue,
    };
  }

  const landmarker = landmarkerOverride !== undefined ? landmarkerOverride : await getLandmarker();
  if (!landmarker) {
    return {
      ok: false,
      faceCount: 0,
      lightingOk: true,
      modelUnavailable: true,
      issue:
        "Automatic face analysis is unavailable in this browser. Please select your face shape manually below or skip Style Studio.",
    };
  }

  let result: any;
  try {
    result = landmarker.detect(canvas);
  } catch {
    return {
      ok: false,
      faceCount: 0,
      lightingOk: true,
      modelUnavailable: true,
      issue:
        "Automatic face analysis could not complete. Please select your face shape manually below or skip Style Studio.",
    };
  }

  const faces = result?.faceLandmarks || [];
  if (faces.length === 0) {
    return {
      ok: false,
      faceCount: 0,
      lightingOk: true,
      issue: "No face detected. Center one face clearly inside the frame.",
    };
  }
  if (faces.length > 1) {
    return {
      ok: false,
      faceCount: faces.length,
      lightingOk: true,
      issue: "Multiple faces detected. Please scan or upload a photo with only one person.",
    };
  }

  const lm = faces[0];
  if (!hasValidLandmarks(lm)) {
    return {
      ok: false,
      faceCount: 1,
      lightingOk: true,
      issue: "Could not read clear facial landmarks. Please retake in even lighting or choose your face shape manually.",
    };
  }

  const faceHeight = dist(lm[10], lm[152]);
  const cheekWidth = Math.max(dist(lm[234], lm[454]), 0.001);
  const jawWidth = dist(lm[172], lm[397]);
  const foreheadWidth = dist(lm[103], lm[332]);

  if (cheekWidth < 0.14 || faceHeight < 0.18) {
    return {
      ok: false,
      faceCount: 1,
      lightingOk: true,
      issue: "Face is too far from the camera. Move closer so your face fills the oval guide.",
    };
  }

  const metrics: FaceMetrics = {
    face_length_to_width: Number((faceHeight / cheekWidth).toFixed(3)),
    jaw_to_cheekbone_ratio: Number((jawWidth / cheekWidth).toFixed(3)),
    forehead_to_cheekbone_ratio: Number((foreheadWidth / cheekWidth).toFixed(3)),
  };

  return {
    ok: true,
    faceCount: 1,
    lightingOk: true,
    estimatedShape: classifyFaceShapeFromRatios(metrics),
    metrics,
  };
}
