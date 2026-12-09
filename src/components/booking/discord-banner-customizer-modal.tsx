"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  DISCORD_BANNER_PRESETS,
  BRAND_ACCENT_COLORS,
  BannerPreset,
  resolveSalonBannerStyle,
} from "@/lib/banner-presets";
import {
  Sparkles,
  Palette,
  Image as ImageIcon,
  Upload,
  Check,
  X,
  Sliders,
  Paintbrush,
  Crown,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  Building2,
  HelpCircle,
  Eye,
  Zap,
} from "lucide-react";

interface DiscordBannerCustomizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  salon: {
    name: string;
    tagline?: string;
    logo?: string;
    logoUrl?: string;
    bannerPreset?: string;
    bannerUrl?: string;
    bannerGradient?: string;
    accentColor?: string;
    address?: string;
    city?: string;
    rating?: number;
    reviewCount?: number;
  };
  onSave: (updates: {
    name?: string;
    tagline?: string;
    bannerPreset?: string;
    bannerUrl?: string;
    bannerGradient?: string;
    accentColor?: string;
  }) => void;
}

export function DiscordBannerCustomizerModal({
  isOpen,
  onClose,
  salon,
  onSave,
}: DiscordBannerCustomizerModalProps) {
  const [activeTab, setActiveTab] = useState<"presets" | "image" | "brand">("presets");

  // Local draft state for real-time live preview
  const [selectedPreset, setSelectedPreset] = useState<string>(salon.bannerPreset || "marble-showcase");
  const [bannerUrl, setBannerUrl] = useState<string>(salon.bannerUrl || "");
  const [accentColor, setAccentColor] = useState<string>(salon.accentColor || "#FACC15");
  const [brandName, setBrandName] = useState<string>(salon.name || "Ruvexi Premier Atelier");
  const [tagline, setTagline] = useState<string>(
    salon.tagline || "Bespoke Styling, Organic Hair Therapy & Modern Skin Wellness"
  );
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Image upload ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync draft state ONLY when opening the modal (never overwrite draft on parent re-renders)
  useEffect(() => {
    if (isOpen) {
      setSelectedPreset(salon.bannerPreset || "marble-showcase");
      setBannerUrl(salon.bannerUrl || "");
      setAccentColor(salon.accentColor || "#FACC15");
      setBrandName(salon.name || "Ruvexi Premier Atelier");
      setTagline(salon.tagline || "Bespoke Styling, Organic Hair Therapy & Modern Skin Wellness");
      setUploadError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  // Calculate live preview style (photo-only, never plain color/gradient)
  const draftSalon = {
    bannerPreset: selectedPreset,
    bannerUrl,
    bannerGradient: "",
  };
  const liveBannerStyle = resolveSalonBannerStyle(draftSalon);

  const handleApplyPreset = (preset: BannerPreset) => {
    setSelectedPreset(preset.id);
    setBannerUrl("");
    setUploadError(null);
    if (preset.accentColor) {
      setAccentColor(preset.accentColor);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Image must be smaller than 5 MB.");
      return;
    }
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setBannerUrl(dataUrl);
      setSelectedPreset("");
      setActiveTab("image");
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAll = () => {
    onSave({
      name: brandName.trim(),
      tagline: tagline.trim(),
      bannerPreset: selectedPreset,
      bannerUrl: bannerUrl.trim(),
      bannerGradient: "",
      accentColor,
    });
    onClose();
  };

  const handleResetDefault = () => {
    setSelectedPreset("marble-showcase");
    setBannerUrl("");
    setUploadError(null);
    setAccentColor("#FACC15");
    setBrandName(salon.name || "Ruvexi Premier Atelier");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-[#FBF8F2] text-[#36251D] rounded-2xl border border-[#D9C8B3] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#FFFDF9] border-b border-[#D9C8B3] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#5865F2]/20 border border-[#5865F2]/40 text-[#5865F2] flex items-center justify-center shadow-md">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-[#36251D] tracking-tight">
                  Customize Salon Brand &amp; Banner
                </h3>
              </div>
              <p className="text-xs text-[#756257]">
                Choose curated studio photography banners or upload your own salon image from your computer.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#756257] hover:text-[#36251D] hover:bg-[#E8D8C4] transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body - Scrollable */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Real-time Interactive Discord Profile Preview Card */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[#756257]">
              <span className="flex items-center gap-1.5 font-bold text-[#756257]">
                <Eye className="w-3.5 h-3.5 text-[#36251D]" /> Live Booking Page Header Preview
              </span>
              <span className="text-[11px] text-[#756257]">Real-time Client Booking View</span>
            </div>

            <div className="rounded-2xl border border-[#D9C8B3] bg-[#F2E7D5] overflow-hidden shadow-2xl">
              {/* Dynamic Banner Header */}
              <div
                className="h-36 sm:h-44 w-full relative transition-all duration-300 overflow-hidden"
                style={liveBannerStyle}
              >
                {/* Subtle dark gradient overlay at bottom for crystal clarity */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#241710] via-transparent to-black/20" />

                {/* Top Badges */}
                <div className="absolute top-3 right-3 flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-black/60 backdrop-blur-md text-white border border-[#D9C8B3] flex items-center gap-1.5 shadow-lg">
                    <Zap className="w-3 h-3 text-[#36251D] fill-[#FACC15]" /> Boost Level 3
                  </span>
                  <span
                    className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider backdrop-blur-md text-[#36251D] shadow-lg border"
                    style={{
                      backgroundColor: `${accentColor}33`,
                      borderColor: accentColor,
                      color: accentColor,
                    }}
                  >
                    Respected Salon
                  </span>
                </div>
              </div>

              {/* Profile Card Body */}
              <div className="px-5 pb-5 pt-0 relative">
                {/* Overlapping Avatar */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between -mt-12 sm:-mt-14 mb-3 gap-3">
                  <div className="relative">
                    <div
                      className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#FBF8F2] border-4 border-[#F2E7D5] overflow-hidden shadow-2xl flex items-center justify-center relative transition-transform duration-300 hover:scale-105"
                      style={{ boxShadow: `0 0 25px ${accentColor}30` }}
                    >
                      <img
                        src={salon.logo || salon.logoUrl || "/images/ruvexi-logo.png"}
                        alt={brandName}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          // fallback monogram
                          (e.currentTarget as HTMLElement).style.display = "none";
                        }}
                      />
                      <div className="absolute inset-0 flex items-center justify-center font-black text-xl text-[#36251D] bg-slate-900 -z-10">
                        {brandName.substring(0, 2).toUpperCase()}
                      </div>
                    </div>
                    {/* Discord Online status indicator */}
                    <div
                      className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-[#23A55A] border-4 border-[#F2E7D5] flex items-center justify-center"
                      title="Salon Open & Taking Bookings"
                    />
                  </div>

                  {/* Quick Preview Action Button */}
                  <div className="flex items-center gap-2">
                    <div
                      className="px-4 py-2 rounded-xl text-xs font-bold font-mono uppercase tracking-wider text-black shadow-md transition-all flex items-center gap-1.5"
                      style={{ backgroundColor: accentColor }}
                    >
                      <span>Book Treatment</span>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>

                {/* Brand Name & Tagline */}
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xl sm:text-2xl font-serif font-bold text-[#36251D] tracking-tight">
                      {brandName}
                    </h4>
                    <ShieldCheck className="w-5 h-5 text-[#5865F2] shrink-0" />
                  </div>
                  <p className="text-xs text-[#756257] mt-0.5 line-clamp-1 font-sans">
                    {tagline}
                  </p>
                  <p className="text-[11px] text-[#B5BAC1] font-mono mt-1 flex items-center gap-2">
                    <span>📍 {salon.address || salon.city || "Studio Location"}</span>
                    <span>·</span>
                    <span className="text-[#36251D] font-bold">
                      {(salon.reviewCount || 0) > 0 && salon.rating
                        ? `⭐ ${salon.rating} (${salon.reviewCount} reviews)`
                        : "Verified Studio"}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Tabs for Customization */}
          <div className="flex items-center gap-1.5 border-b border-[#D9C8B3] pb-2 text-xs font-mono overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab("presets")}
              className={`px-4 py-2 rounded-xl font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
                activeTab === "presets"
                  ? "bg-[#5865F2] text-[#36251D] shadow-md shadow-[#5865F2]/20"
                  : "bg-[#FFFDF9] text-[#756257] hover:text-[#36251D] hover:bg-[#E8D8C4]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Photo Banners ({DISCORD_BANNER_PRESETS.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("image")}
              className={`px-4 py-2 rounded-xl font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
                activeTab === "image"
                  ? "bg-[#5865F2] text-[#36251D] shadow-md shadow-[#5865F2]/20"
                  : "bg-[#FFFDF9] text-[#756257] hover:text-[#36251D] hover:bg-[#E8D8C4]"
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Your Image</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("brand")}
              className={`px-4 py-2 rounded-xl font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
                activeTab === "brand"
                  ? "bg-[#5865F2] text-[#36251D] shadow-md shadow-[#5865F2]/20"
                  : "bg-[#FFFDF9] text-[#756257] hover:text-[#36251D] hover:bg-[#E8D8C4]"
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Brand Identity &amp; Colors</span>
            </button>
          </div>

          {/* TAB 1: Curated Studio Photo Banners */}
          {activeTab === "presets" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#756257]">
                <span>Select any studio photograph or upload your own salon banner image.</span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-[#E8D8C4] hover:bg-[#D9C8B3] border border-[#5865F2]/40 text-[#36251D] font-mono text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto"
                >
                  <Upload className="w-3.5 h-3.5 text-[#5865F2]" />
                  <span>Upload from Computer</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {DISCORD_BANNER_PRESETS.map((preset) => {
                  const isSelected = selectedPreset === preset.id && !bannerUrl;
                  return (
                    <div
                      key={preset.id}
                      onClick={() => handleApplyPreset(preset)}
                      className={`group relative rounded-xl border p-3 cursor-pointer transition-all flex flex-col justify-between ${
                        isSelected
                          ? "border-[#5865F2] bg-[#E8D8C4] ring-2 ring-[#5865F2]/40 shadow-xl"
                          : "border-[#D9C8B3] bg-[#FFFDF9] hover:border-[#5865F2]/50 hover:bg-[#F2E7D5]"
                      }`}
                    >
                      {/* Preset Banner Mini Swatch */}
                      <div
                        className="h-20 w-full rounded-lg mb-2.5 relative overflow-hidden transition-transform duration-300 group-hover:scale-[1.02] border border-[#D9C8B3]"
                        style={{
                          background: preset.background,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                        }}
                      >
                        {isSelected && (
                          <div className="absolute inset-0 bg-[#5865F2]/30 backdrop-blur-[1px] flex items-center justify-center">
                            <div className="w-7 h-7 rounded-full bg-[#5865F2] text-[#36251D] flex items-center justify-center shadow-lg">
                              <Check className="w-4 h-4 stroke-[3]" />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div>
                        <div className="flex items-center justify-between">
                          <h5 className="font-bold text-[#36251D] text-xs tracking-tight">
                            {preset.name}
                          </h5>
                          <span
                            className="w-3 h-3 rounded-full border border-[#D9C8B3]"
                            style={{ backgroundColor: preset.accentColor }}
                            title={`Accent color: ${preset.accentColor}`}
                          />
                        </div>
                        <p className="text-[11px] text-[#756257] mt-1 line-clamp-2 leading-relaxed">
                          {preset.description}
                        </p>
                      </div>

                      {/* Category tag */}
                      <div className="mt-2.5 pt-2 border-t border-[#D9C8B3] flex items-center justify-between text-[10px] font-mono text-[#B5BAC1]">
                        <span>{preset.category}</span>
                        <span className="text-[#5865F2] font-bold">
                          {isSelected ? "Active" : "Select"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Hidden shared file input so "Upload from Computer" works from both tabs */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />

          {/* TAB 2: Upload / Custom Image */}
          {activeTab === "image" && (
            <div className="space-y-5 bg-[#FFFDF9] p-5 rounded-2xl border border-[#D9C8B3]">
              <div>
                <h4 className="text-sm font-bold text-[#36251D]">Upload Your Salon Banner Photo</h4>
                <p className="text-xs text-[#756257] mt-0.5">
                  Choose any high-resolution photo of your salon interior, styling stations, or storefront directly from your computer.
                </p>
              </div>

              {uploadError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-mono">
                  {uploadError}
                </div>
              )}

              {/* Upload Dropzone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-[#D9C8B3] hover:border-[#5865F2] bg-[#E8D8C4]/50 hover:bg-[#F2E7D5] p-6 rounded-2xl text-center cursor-pointer transition-all space-y-3"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#5865F2]/10 border border-[#5865F2]/20 text-[#5865F2] flex items-center justify-center mx-auto shadow-md">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#36251D]">Click to Choose Image from Your Computer</p>
                  <p className="text-xs text-[#756257] mt-1 font-mono">
                    Supports JPG, PNG, WEBP (Recommended 1920 × 480 px, max 5MB)
                  </p>
                </div>
              </div>

              {bannerUrl && (
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F2E7D5] border border-[#D9C8B3]">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={bannerUrl}
                      alt="Uploaded banner preview"
                      className="w-20 h-12 object-cover rounded-lg border border-[#D9C8B3] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#36251D] truncate">Custom Banner Image Active</p>
                      <p className="text-[11px] font-mono text-[#756257] truncate">
                        {bannerUrl.startsWith("data:") ? "Uploaded from your computer" : bannerUrl}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBannerUrl("");
                      setSelectedPreset("marble-showcase");
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-mono font-bold cursor-pointer shrink-0"
                  >
                    Remove
                  </button>
                </div>
              )}

              {/* Direct URL Input */}
              <div className="space-y-2 pt-2">
                <label className="text-xs font-mono uppercase tracking-wider text-[#756257]">
                  Or Paste External Image URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/photo-..."
                    value={bannerUrl}
                    onChange={(e) => {
                      setBannerUrl(e.target.value);
                      setSelectedPreset("");
                    }}
                    className="flex-1 px-4 py-2.5 bg-[#F2E7D5] border border-[#D9C8B3] rounded-xl text-xs text-[#36251D] placeholder-[#5e646d] focus:border-[#5865F2] focus:outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (bannerUrl.trim()) {
                        setSelectedPreset("");
                      }
                    }}
                    className="px-4 py-2.5 bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] text-xs font-mono font-bold rounded-xl border border-[#D9C8B3] transition-all cursor-pointer"
                  >
                    Load URL
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Brand Identity & Colors */}
          {activeTab === "brand" && (
            <div className="space-y-5 bg-[#FFFDF9] p-5 rounded-2xl border border-[#D9C8B3]">
              <div>
                <h4 className="text-sm font-bold text-[#36251D]">Respected Brand Identity &amp; Accent Tint</h4>
                <p className="text-xs text-[#756257] mt-0.5">
                  Update your salon brand title, tagline, and signature accent color that highlights booking buttons, calendar slots, and badges.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase tracking-wider text-[#756257]">
                    Salon Brand Name
                  </label>
                  <input
                    type="text"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#F2E7D5] border border-[#D9C8B3] rounded-xl text-xs text-[#36251D] font-bold focus:border-[#5865F2] focus:outline-none"
                    placeholder="e.g. Ruvexi Premier Atelier"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase tracking-wider text-[#756257]">
                    Brand Tagline / Bio
                  </label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#F2E7D5] border border-[#D9C8B3] rounded-xl text-xs text-[#36251D] focus:border-[#5865F2] focus:outline-none"
                    placeholder="e.g. Bespoke Styling, Organic Hair Therapy & Modern Skin Wellness"
                  />
                </div>
              </div>

              {/* Accent Color Palette */}
              <div className="space-y-2 pt-2 border-t border-[#D9C8B3]">
                <label className="text-xs font-mono uppercase tracking-wider text-[#756257] flex items-center justify-between">
                  <span>Brand Accent Theme Color</span>
                  <span className="font-bold text-[#36251D]">{accentColor}</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {BRAND_ACCENT_COLORS.map((col) => {
                    const isSelected = accentColor.toLowerCase() === col.hex.toLowerCase();
                    return (
                      <button
                        key={col.name}
                        type="button"
                        onClick={() => setAccentColor(col.hex)}
                        className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition-all cursor-pointer ${
                          isSelected
                            ? "border-white bg-[#E8D8C4] ring-2 ring-white/20"
                            : "border-[#D9C8B3] bg-[#F2E7D5] hover:bg-[#E4CFB7]"
                        }`}
                      >
                        <div
                          className="w-5 h-5 rounded-full shadow-md shrink-0 flex items-center justify-center"
                          style={{ backgroundColor: col.hex }}
                        >
                          {isSelected && <Check className="w-3 h-3 text-black stroke-[3]" />}
                        </div>
                        <span className="text-xs font-mono font-medium text-[#36251D] truncate">
                          {col.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-[#FFFDF9] border-t border-[#D9C8B3] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={handleResetDefault}
            className="text-xs font-mono text-[#756257] hover:text-[#36251D] flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" /> Reset to Default Theme
          </button>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-5 py-2.5 bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] hover:text-[#36251D] font-mono text-xs uppercase tracking-wider font-bold rounded-xl transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              className="flex-1 sm:flex-none px-6 py-2.5 bg-[#5865F2] hover:bg-[#4752C4] text-[#36251D] font-mono text-xs uppercase tracking-wider font-bold rounded-xl shadow-lg shadow-[#5865F2]/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>Apply &amp; Save Brand Banner</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
