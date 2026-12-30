"use client";

import React, { useRef, useState } from "react";
import { AlertCircle, ArrowRight, Camera, CheckCircle2, RefreshCw, Upload, X } from "lucide-react";
import { ConsultantApi, PhotoValidationReport } from "@/lib/consultant-api";

type AngleKey = "front" | "left" | "right";

const ANGLE_META: Array<{ key: AngleKey; title: string; guide: string }> = [
  { key: "front", title: "Front-Facing Photo", guide: "Look straight ahead at eye level with forehead & hairline fully visible." },
  { key: "left", title: "Left-Side Profile", guide: "Turn head 90° so your left ear, jawline, and temple hairline are clear." },
  { key: "right", title: "Right-Side Profile", guide: "Turn head 90° so your right ear, jawline, and temple hairline are clear." },
];

interface PhotoCaptureStepProps {
  analyzing: boolean;
  error: string | null;
  errorIssues?: string[];
  onAnalyze: (photos: { front: string; left: string; right: string }) => void;
}

export function PhotoCaptureStep({
  analyzing,
  error,
  errorIssues,
  onAnalyze,
}: PhotoCaptureStepProps) {
  const [photos, setPhotos] = useState<Partial<Record<AngleKey, string>>>({});
  const [reports, setReports] = useState<Partial<Record<AngleKey, PhotoValidationReport>>>({});
  const [validatingAngle, setValidatingAngle] = useState<AngleKey | null>(null);
  const [cameraAngle, setCameraAngle] = useState<AngleKey | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraAngle(null);
  };

  const validateSingle = async (angle: AngleKey, dataUrl: string) => {
    setValidatingAngle(angle);
    try {
      const payload =
        angle === "front"
          ? { frontPhoto: dataUrl }
          : angle === "left"
            ? { leftPhoto: dataUrl }
            : { rightPhoto: dataUrl };
      const res = await ConsultantApi.validatePhotos(payload);
      if (res.reports?.[angle]) {
        setReports((prev) => ({ ...prev, [angle]: res.reports[angle] }));
      }
    } catch (e: any) {
      setReports((prev) => ({
        ...prev,
        [angle]: {
          angle,
          valid: false,
          issues: [e?.message || "Could not validate photograph quality."],
          warnings: [],
        },
      }));
    } finally {
      setValidatingAngle(null);
    }
  };

  const handleFile = (angle: AngleKey, file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      setPhotos((prev) => ({ ...prev, [angle]: result }));
      void validateSingle(angle, result);
    };
    reader.readAsDataURL(file);
  };

  const openCamera = async (angle: AngleKey) => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 1280 } },
      });
      streamRef.current = stream;
      setCameraAngle(angle);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);
    } catch {
      setCameraError("Camera permission denied or unavailable. Please upload a clear JPEG/PNG photo instead.");
    }
  };

  const snapPhoto = () => {
    if (!cameraAngle || !videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 720;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    const angle = cameraAngle;
    stopCamera();
    setPhotos((prev) => ({ ...prev, [angle]: dataUrl }));
    void validateSingle(angle, dataUrl);
  };

  const allUploaded = Boolean(photos.front && photos.left && photos.right);
  const allValid =
    allUploaded &&
    reports.front?.valid !== false &&
    reports.left?.valid !== false &&
    reports.right?.valid !== false;

  return (
    <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
      <div className="space-y-1.5">
        <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#A97843] font-bold">
          Step 2 · Photo Capture &amp; Quality Check
        </span>
        <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#241710]">
          Upload three clear, unfiltered angles
        </h2>
        <p className="text-xs text-[#756257]">
          Even daylight, no sunglasses or hats, hairline visible, no heavy filters. Each photo is checked automatically before analysis.
        </p>
      </div>

      {cameraError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-[#9E3F35] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{cameraError}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-[#9E3F35] space-y-1.5">
          <div className="font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          {errorIssues && errorIssues.length > 0 && (
            <ul className="list-disc pl-5 space-y-0.5">
              {errorIssues.map((iss, i) => (
                <li key={i}>{iss}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {ANGLE_META.map(({ key, title, guide }) => {
          const dataUrl = photos[key];
          const rep = reports[key];
          const checking = validatingAngle === key;
          return (
            <div
              key={key}
              className="rounded-2xl bg-[#FFFDF9] border border-[#D9C8B3] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif font-bold text-sm text-[#241710]">{title}</h3>
                  {rep && (
                    rep.valid ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-[#526B55] bg-[#E6EEE7] px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3 h-3" /> Passed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-[#9E3F35] bg-rose-100 px-2 py-0.5 rounded-full">
                        Retake
                      </span>
                    )
                  )}
                </div>
                <p className="text-[11px] text-[#756257] leading-relaxed">{guide}</p>

                <div className="aspect-[4/5] rounded-xl overflow-hidden bg-[#241710]/5 border border-dashed border-[#D9C8B3] relative flex items-center justify-center">
                  {dataUrl ? (
                    <img src={dataUrl} alt={title} className="w-full h-full object-contain" />
                  ) : (
                    <Camera className="w-8 h-8 text-[#9A8678]" />
                  )}
                  {checking && (
                    <div className="absolute inset-0 bg-[#241710]/60 text-[#F2E7D5] flex flex-col items-center justify-center gap-2 text-xs font-mono">
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      Validating quality...
                    </div>
                  )}
                </div>

                {rep && !rep.valid && rep.issues.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-[#9E3F35] space-y-1">
                    {rep.issues.map((iss, i) => (
                      <div key={i}>• {iss}</div>
                    ))}
                  </div>
                )}
                {rep && rep.valid && rep.warnings.length > 0 && (
                  <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[10px] text-amber-800 space-y-0.5">
                    {rep.warnings.map((w, i) => (
                      <div key={i}>Note: {w}</div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="py-2 px-2 rounded-xl bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {dataUrl ? "Replace" : "Upload"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => handleFile(key, e.target.files?.[0])}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => openCamera(key)}
                  className="py-2 px-2 rounded-xl bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Camera
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-2">
        <span className="text-[11px] text-[#9A8678]">
          EXIF location metadata is automatically stripped before private storage.
        </span>
        <button
          type="button"
          disabled={!allValid || analyzing || Boolean(validatingAngle)}
          onClick={() =>
            photos.front &&
            photos.left &&
            photos.right &&
            onAnalyze({ front: photos.front, left: photos.left, right: photos.right })
          }
          className="px-6 py-3.5 rounded-xl bg-[#36251D] hover:bg-[#241710] disabled:opacity-40 text-[#F2E7D5] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
        >
          {analyzing ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Analysing Face &amp; Hair...</span>
            </>
          ) : (
            <>
              <span>Run AI Analysis</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>

      {/* Camera Capture Modal */}
      {cameraAngle && (
        <div className="fixed inset-0 z-50 bg-[#1D130E]/80 flex items-center justify-center p-4">
          <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-5 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-bold text-base text-[#241710]">
                Capture {cameraAngle.toUpperCase()} Angle
              </h3>
              <button type="button" onClick={stopCamera} className="p-1.5 rounded-lg hover:bg-[#E8D8C4] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-[4/5] rounded-2xl overflow-hidden bg-black">
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
            </div>
            <button
              type="button"
              onClick={snapPhoto}
              className="w-full py-3 rounded-xl bg-[#36251D] text-[#F2E7D5] text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Take Photo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
