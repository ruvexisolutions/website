"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, RefreshCw, Trash2, Upload, AlertCircle, SwitchCamera } from "lucide-react";
import { analyzeFaceOnDevice, FaceScanAnalysis } from "@/lib/face-landmarker";

interface FaceScanCameraProps {
  mode: "camera" | "upload";
  photoDataUrl: string | null;
  onPhotoCaptured: (dataUrl: string, analysis: FaceScanAnalysis) => void;
  onRemovePhoto: () => void;
}

export function FaceScanCamera({
  mode,
  photoDataUrl,
  onPhotoCaptured,
  onRemovePhoto,
}: FaceScanCameraProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanIssue, setScanIssue] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (mode !== "camera" || photoDataUrl) {
      stopCamera();
      return;
    }
    let cancelled = false;
    setCameraError(null);

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access is not supported in this browser. Please upload a portrait photograph instead.");
      return;
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode, width: { ideal: 720 }, height: { ideal: 720 } }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCameraError("Camera permission was denied or unavailable. You can upload a photograph instead.");
        }
      });

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [mode, facingMode, photoDataUrl]);

  const processCanvas = async (canvas: HTMLCanvasElement) => {
    setIsAnalyzing(true);
    setScanIssue(null);
    try {
      const analysis = await analyzeFaceOnDevice(canvas);
      if (!analysis.ok) {
        setScanIssue(analysis.issue || "Could not detect a single clear face. Please retake or upload another photo.");
        if (analysis.modelUnavailable) {
          const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
          onPhotoCaptured(dataUrl, analysis);
        }
        return;
      }
      const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
      onPhotoCaptured(dataUrl, analysis);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCaptureFrame = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const w = video.videoWidth || 640;
    const h = video.videoHeight || 480;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);
    await processCanvas(canvas);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/jpg", "image/png"].includes(file.type.toLowerCase())) {
      setScanIssue("Please select a PNG or JPEG photograph.");
      return;
    }
    const objUrl = URL.createObjectURL(file);
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Invalid image"));
        img.src = objUrl;
      });
      const canvas = canvasRef.current;
      if (!canvas) return;
      const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      await processCanvas(canvas);
    } catch {
      setScanIssue("Could not read that image file. Please try another portrait photo.");
    } finally {
      URL.revokeObjectURL(objUrl);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-4">
      <canvas ref={canvasRef} className="hidden" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg"
        onChange={handleFileChange}
        className="hidden"
      />

      {photoDataUrl ? (
        <div className="space-y-3">
          <div className="relative mx-auto max-w-xs aspect-square rounded-2xl overflow-hidden border border-[#D9C8B3] bg-[#E8D8C4]">
            <img src={photoDataUrl} alt="Captured portrait" className="w-full h-full object-cover" />
          </div>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={onRemovePhoto}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] border border-[#D9C8B3] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#36251D]" />
              <span>Retake / Replace</span>
            </button>
            <button
              type="button"
              onClick={onRemovePhoto}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 border border-rose-500/30 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove Photo</span>
            </button>
          </div>
        </div>
      ) : mode === "camera" && !cameraError ? (
        <div className="space-y-3">
          <div className="relative mx-auto max-w-sm aspect-[3/4] rounded-2xl overflow-hidden border border-[#D9C8B3] bg-[#241710]">
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-52 h-68 rounded-full border-2 border-dashed border-[#F5ECE0]/85 shadow-[0_0_0_9999px_rgba(36,23,16,0.45)]" />
            </div>
            <div className="absolute bottom-3 inset-x-0 text-center px-3">
              <span className="inline-block px-3 py-1 rounded-full bg-[#36251D]/85 text-[11px] text-[#F5ECE0]">
                Center one face inside the oval in even lighting
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={handleCaptureFrame}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] disabled:opacity-50 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>{isAnalyzing ? "Analyzing on-device..." : "Capture & Analyze"}</span>
            </button>
            <button
              type="button"
              onClick={() => setFacingMode((m) => (m === "user" ? "environment" : "user"))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] border border-[#D9C8B3] cursor-pointer"
            >
              <SwitchCamera className="w-4 h-4 text-[#36251D]" />
              <span>Switch Camera</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] border border-[#D9C8B3] cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Instead</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#D9C8B3] bg-[#F5ECE0] p-8 text-center space-y-3">
          {cameraError && (
            <p className="text-xs text-amber-900 flex items-center justify-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-700" />
              <span>{cameraError}</span>
            </p>
          )}
          <p className="text-xs text-[#756257]">
            Upload a clear, front-facing PNG or JPEG portrait with good lighting.
          </p>
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] disabled:opacity-50 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{isAnalyzing ? "Analyzing on-device..." : "Choose Portrait Photo"}</span>
          </button>
        </div>
      )}

      {scanIssue && (
        <div className="rounded-xl border border-amber-700/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-900 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <span>{scanIssue}</span>
        </div>
      )}
    </div>
  );
}
