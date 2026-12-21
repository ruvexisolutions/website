"use client";

import React, { useState, useRef } from "react";
import { useRuvexi } from "@/lib/ruvexi-context";
import { getRoleConfig } from "@/lib/role-permissions";
import {
  Settings,
  Building2,
  Clock,
  Printer,
  CheckCircle2,
  Save,
  MessageSquare,
  Smartphone,
  QrCode,
  ImagePlus,
  Lock,
  Upload,
  X,
  Sliders,
  Banknote,
  AlertCircle,
  Copy,
  Check,
  ExternalLink,
  MapPin,
  Navigation,
} from "lucide-react";
import { RuvexiApi } from "@/lib/api-client";
import QRCode from "qrcode";
import { MetaEmbeddedSignupModal } from "./meta-embedded-signup-modal";
import { QRStandeeGeneratorModal } from "@/components/settings/qr-standee-modal";
import { WhatsAppSettingsView } from "./whatsapp-settings-view";
import { DiscordBannerCustomizerModal } from "./booking/discord-banner-customizer-modal";
import { resolveSalonBannerStyle, DISCORD_BANNER_PRESETS } from "@/lib/banner-presets";
import { Sparkles, Palette } from "lucide-react";

interface SettingsViewProps {
  initialSubTab?: "general" | "whatsapp" | "financials";
}

export function SettingsView({ initialSubTab = "general" }: SettingsViewProps) {
  const { salon, updateSalonProfile, resetDemoData, user } = useRuvexi();

  const roleConfig = getRoleConfig(user?.role);
  const canEditBusiness = roleConfig.capabilities.canEditSalonSettings;
  const canEditProfile = roleConfig.capabilities.canEditSalonProfile;

  const [activeTab, setActiveTab] = useState<"general" | "whatsapp" | "financials">(initialSubTab);

  const [name, setName] = useState(salon.name);
  const [tagline, setTagline] = useState(salon.tagline);
  const [branch, setBranch] = useState(salon.branch);
  const [address, setAddress] = useState(salon.address);
  const [phone, setPhone] = useState(salon.phone);
  const [email, setEmail] = useState(salon.email);
  const [upiId, setUpiId] = useState(salon.upiId || "");
  const [cashEnabled, setCashEnabled] = useState<boolean>(salon.paymentSettings?.cashEnabled ?? (salon as any).cashEnabled ?? true);
  const [upiEnabled, setUpiEnabled] = useState<boolean>(salon.paymentSettings?.upiEnabled ?? (salon as any).upiEnabled ?? false);
  const [upiPayeeName, setUpiPayeeName] = useState(salon.paymentSettings?.upiPayeeName || salon.name);
  const [paymentInstructions, setPaymentInstructions] = useState(salon.paymentSettings?.paymentInstructions || "");
  const [billingMode, setBillingMode] = useState<"receptionist" | "staff_self_billing">(
    (salon as any).billingMode === "staff_self_billing" ? "staff_self_billing" : "receptionist"
  );
  const [geofenceEnabled, setGeofenceEnabled] = useState<boolean>(
    (salon as any).geofenceEnabled !== false
  );
  const [geofenceRadiusMeters, setGeofenceRadiusMeters] = useState<string>(
    String((salon as any).geofenceRadiusMeters || 100)
  );
  const [salonLat, setSalonLat] = useState<string>(
    (salon as any).latitude != null ? String((salon as any).latitude) : ""
  );
  const [salonLng, setSalonLng] = useState<string>(
    (salon as any).longitude != null ? String((salon as any).longitude) : ""
  );
  const [locStatus, setLocStatus] = useState<string>("");
  const [capturingGps, setCapturingGps] = useState<boolean>(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [previewQrUrl, setPreviewQrUrl] = useState<string>("");
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showStandeeModal, setShowStandeeModal] = useState(false);

  // Per-branch UPI & Billing Mode override state
  const [branches, setBranches] = useState<any[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>("");
  const [branchUpiId, setBranchUpiId] = useState<string>("");
  const [branchUpiPayeeName, setBranchUpiPayeeName] = useState<string>("");
  const [branchBillingMode, setBranchBillingMode] = useState<string>("");
  const [branchLat, setBranchLat] = useState<string>("");
  const [branchLng, setBranchLng] = useState<string>("");
  const [branchRadius, setBranchRadius] = useState<string>("");
  const [savingBranchUpi, setSavingBranchUpi] = useState<boolean>(false);
  const [branchUpiMessage, setBranchUpiMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  React.useEffect(() => {
    if (!canEditBusiness) return;
    RuvexiApi.getBranches()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setBranches(list);
          setSelectedBranchId((prev) => prev || list[0].id);
        }
      })
      .catch(() => {});
  }, [canEditBusiness]);

  React.useEffect(() => {
    const b = branches.find((br) => br.id === selectedBranchId);
    if (b) {
      setBranchUpiId(b.upiId || "");
      setBranchUpiPayeeName(b.upiPayeeName || "");
      setBranchBillingMode(b.billingMode || "");
      setBranchLat(b.latitude != null ? String(b.latitude) : "");
      setBranchLng(b.longitude != null ? String(b.longitude) : "");
      setBranchRadius(b.geofenceRadiusMeters != null ? String(b.geofenceRadiusMeters) : "");
      setBranchUpiMessage(null);
    }
  }, [selectedBranchId, branches]);

  const handleSaveBranchUpi = async () => {
    if (!selectedBranchId) return;
    setBranchUpiMessage(null);
    const trimmedUpi = branchUpiId.trim();
    if (trimmedUpi && !trimmedUpi.includes("@")) {
      setBranchUpiMessage({ type: "err", text: "Invalid UPI ID format. Must follow username@bank (e.g., branch@okhdfcbank)." });
      return;
    }
    setSavingBranchUpi(true);
    try {
      const parsedBrLat = branchLat.trim() === "" ? null : Number(branchLat.trim());
      const parsedBrLng = branchLng.trim() === "" ? null : Number(branchLng.trim());
      const parsedBrRad = branchRadius.trim() === "" ? null : Number(branchRadius.trim());
      const updated = await RuvexiApi.updateBranch(selectedBranchId, {
        upiId: trimmedUpi,
        upiPayeeName: branchUpiPayeeName.trim(),
        billingMode: branchBillingMode || null,
        latitude: parsedBrLat !== null && Number.isFinite(parsedBrLat) ? parsedBrLat : null,
        longitude: parsedBrLng !== null && Number.isFinite(parsedBrLng) ? parsedBrLng : null,
        geofenceRadiusMeters: parsedBrRad !== null && Number.isFinite(parsedBrRad) ? parsedBrRad : null,
      });
      setBranches((prev) => prev.map((b) => (b.id === selectedBranchId ? { ...b, ...updated } : b)));
      setBranchUpiMessage({
        type: "ok",
        text: trimmedUpi
          ? `Saved branch overrides (${trimmedUpi}, billing mode: ${branchBillingMode || "salon default"}).`
          : `Saved branch overrides (billing mode: ${branchBillingMode || "salon default"}, fallback to Salon UPI).`,
      });
    } catch (err: any) {
      setBranchUpiMessage({ type: "err", text: err?.message || "Failed to update branch UPI." });
    } finally {
      setSavingBranchUpi(false);
    }
  };

  // Sync local form state when salon hydrates from backend or onboarding
  React.useEffect(() => {
    setName(salon.name || "");
    setTagline(salon.tagline || "");
    setBranch(salon.branch || "");
    setAddress(salon.address || "");
    setPhone(salon.phone || "");
    setEmail(salon.email || "");
    setUpiId(salon.upiId || "");
    setCashEnabled(salon.paymentSettings?.cashEnabled ?? (salon as any).cashEnabled ?? true);
    setUpiEnabled(salon.paymentSettings?.upiEnabled ?? (salon as any).upiEnabled ?? false);
    setUpiPayeeName(salon.paymentSettings?.upiPayeeName || salon.name || "");
    setPaymentInstructions(salon.paymentSettings?.paymentInstructions || "");
    setBillingMode((salon as any).billingMode === "staff_self_billing" ? "staff_self_billing" : "receptionist");
    setGeofenceEnabled((salon as any).geofenceEnabled !== false);
    setGeofenceRadiusMeters(String((salon as any).geofenceRadiusMeters || 100));
    setSalonLat((salon as any).latitude != null ? String((salon as any).latitude) : "");
    setSalonLng((salon as any).longitude != null ? String((salon as any).longitude) : "");
    setLogoPreview((salon as any).logoUrl || null);
    setBannerPreset(salon.bannerPreset || "marble-showcase");
    setBannerUrl(salon.bannerUrl || "");
    setBannerGradient(salon.bannerGradient || "");
    setAccentColor(salon.accentColor || "#FACC15");
  }, [
    salon.id,
    salon.name,
    salon.branch,
    salon.address,
    salon.phone,
    salon.email,
    salon.upiId,
    salon.logoUrl,
    salon.bannerPreset,
    salon.bannerUrl,
    salon.bannerGradient,
    salon.accentColor,
  ]);

  // Live UPI QR code generator for test verification
  React.useEffect(() => {
    if (upiId && upiId.includes("@")) {
      const testIntent = `upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(upiPayeeName || salon.name)}&cu=INR&tn=${encodeURIComponent("Ruvexi Test QR")}`;
      QRCode.toDataURL(testIntent, { width: 200, margin: 1 })
        .then(setPreviewQrUrl)
        .catch(() => setPreviewQrUrl(""));
    } else {
      setPreviewQrUrl("");
    }
  }, [upiId, upiPayeeName, salon.name]);

  const [logoPreview, setLogoPreview] = useState<string | null>((salon as any).logoUrl || null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [openTime, setOpenTime] = useState("09:30 AM");
  const [closeTime, setCloseTime] = useState("08:30 PM");
  const [autoSendWhatsApp, setAutoSendWhatsApp] = useState(true);
  const [isMetaSignupOpen, setIsMetaSignupOpen] = useState(false);
  const [metaWabaStatus, setMetaWabaStatus] = useState<any>(
    salon.whatsapp || {
      status: "not_connected",
      isConnected: false,
      displayNumber: salon.phone || "",
      verifiedName: salon.name,
      qualityRating: "GREEN",
      phoneNumberId: "",
    }
  );

  // Discord Banner & Brand Appearance State
  const [bannerPreset, setBannerPreset] = useState(salon.bannerPreset || "marble-showcase");
  const [bannerUrl, setBannerUrl] = useState(salon.bannerUrl || "");
  const [bannerGradient, setBannerGradient] = useState(salon.bannerGradient || "");
  const [accentColor, setAccentColor] = useState(salon.accentColor || "#FACC15");
  const [isBannerModalOpen, setIsBannerModalOpen] = useState(false);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      const msg = "Invalid logo format. Please upload a PNG, JPG, or WebP image.";
      setPaymentError(msg);
      if (logoInputRef.current) logoInputRef.current.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      const msg = "Logo file size exceeds the 2MB limit. Please choose a smaller image.";
      setPaymentError(msg);
      if (logoInputRef.current) logoInputRef.current.value = "";
      return;
    }
    setPaymentError(null);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setLogoPreview(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogoPreview(null);
    if (logoInputRef.current) logoInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError(null);

    if (!name.trim()) {
      setPaymentError("Salon Brand Name cannot be empty.");
      return;
    }
    if (!branch.trim()) {
      setPaymentError("Branch / Location cannot be empty.");
      return;
    }

    setIsSaving(true);

    try {
      if (canEditBusiness) {
        if (upiEnabled && (!upiId || !upiId.includes("@"))) {
          setPaymentError("A valid UPI ID (e.g., yoursalon@okhdfcbank) is required when UPI is enabled.");
          setIsSaving(false);
          return;
        }

        // Call backend payment settings endpoint
        await RuvexiApi.updatePaymentSettings({
          cashEnabled,
          upiEnabled,
          upiId: upiId.trim(),
          upiPayeeName: upiPayeeName.trim() || name.trim(),
          paymentInstructions: paymentInstructions.trim(),
        });
      }

      const result = await updateSalonProfile({
        name: name.trim(),
        tagline,
        branch: branch.trim(),
        address: address.trim(),
        phone: phone.trim(),
        email: email.trim(),
        ...(canEditBusiness && {
          billingMode,
          geofenceEnabled,
          geofenceRadiusMeters: Number(geofenceRadiusMeters) || 100,
          latitude: salonLat.trim() === "" ? null : Number(salonLat.trim()),
          longitude: salonLng.trim() === "" ? null : Number(salonLng.trim()),
          upiId: upiId.trim(),
          cashEnabled,
          upiEnabled,
          upiPayeeName: upiPayeeName.trim() || name.trim(),
          paymentInstructions: paymentInstructions.trim(),
          paymentSettings: {
            cashEnabled,
            upiEnabled: Boolean(upiEnabled && upiId.trim()),
            isUpiConfigured: Boolean(upiId.trim()),
            upiId: upiId.trim(),
            upiPayeeName: upiPayeeName.trim() || name.trim(),
            paymentInstructions: paymentInstructions.trim(),
          },
        }),
        logoUrl: logoPreview || "/logo.png",
        bannerPreset,
        bannerUrl,
        bannerGradient,
        accentColor,
      } as any);

      if (result && !result.success && result.error) {
        setPaymentError(result.error);
        return;
      }

      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      setPaymentError(err.message || "Failed to update salon settings.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-5 sm:p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#36251D]/10 border border-[#36251D]/30 flex items-center justify-center text-[#36251D] shadow-lg shadow-[#FACC15]/5 shrink-0">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl font-serif font-bold text-[#36251D] tracking-tight">
                Salon Settings
              </h1>
              {!canEditBusiness && (
                <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded-full bg-[#E8D8C4] text-[#60A5FA] border border-[#60A5FA]/30">
                  Brand &amp; Profile Access
                </span>
              )}
              {canEditBusiness && (
                <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded-full bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3]">
                  Full Admin Access
                </span>
              )}
            </div>
            <p className="text-xs text-[#9A8678] mt-0.5">
              {canEditBusiness
                ? "Brand profile \u00b7 Direct UPI settlement \u00b7 WhatsApp Cloud API credentials"
                : "Update your salon logo, name, tagline, address, and contact info."}
            </p>
          </div>
        </div>

        {savedSuccess && (
          <div className="px-4 py-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl text-xs font-bold flex items-center gap-1.5 font-mono">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Settings Saved!
          </div>
        )}
      </div>

      {/* Settings Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-[#D9C8B3] pb-3 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab("general")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${activeTab === "general"
              ? "bg-[#36251D] text-[#F2E7D5] shadow-md shadow-[#FACC15]/10"
              : "bg-[#E8D8C4] text-[#756257] hover:text-[#36251D] border border-[#D9C8B3]"
            }`}
        >
          <Building2 className="w-4 h-4" />
          General &amp; Brand
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("whatsapp")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${activeTab === "whatsapp"
              ? "bg-[#36251D] text-[#F2E7D5] shadow-md shadow-[#FACC15]/10"
              : "bg-[#E8D8C4] text-[#756257] hover:text-[#36251D] border border-[#D9C8B3]"
            }`}
        >
          <MessageSquare className="w-4 h-4 text-emerald-400" />
          WhatsApp Integration
          {canEditBusiness ? (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              Manager
            </span>
          ) : (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#E4CFB7] text-[#9A8678]">
              Restricted
            </span>
          )}
        </button>
      </div>

      {activeTab === "whatsapp" ? (
        <WhatsAppSettingsView />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT COLUMN: Brand Identity (2 cols) */}
          <div className="lg:col-span-2 space-y-6">

            {/* Logo Upload */}
            <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-6 rounded-2xl space-y-4 shadow-xl">
              <h3 className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider flex items-center gap-2 pb-3 border-b border-[#D9C8B3]">
                <ImagePlus className="w-4 h-4 text-[#36251D]" />
                Salon Logo
              </h3>
              <div className="flex items-center gap-5">
                <div className="shrink-0">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Salon logo preview"
                      className="w-20 h-20 rounded-2xl object-cover border border-[#D9C8B3] shadow-md"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-2xl bg-[#1A1A0E] border border-[#36251D]/20 flex items-center justify-center">
                      <span className="text-[#36251D] font-black text-2xl leading-none select-none">
                        {(name || "S")
                          .split(" ")
                          .map((w) => w[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <p className="text-xs text-[#756257] leading-relaxed">
                    Your salon logo appears on the Front Desk terminal, printed receipts, and WhatsApp messages.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] hover:border-[#36251D]/50 rounded-xl text-xs font-medium text-[#36251D] flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#36251D]" />
                      {logoPreview ? "Change Logo" : "Upload Logo"}
                    </button>
                    {logoPreview && (
                      <button
                        type="button"
                        onClick={handleRemoveLogo}
                        className="px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] hover:border-rose-500/50 rounded-xl text-xs font-medium text-[#9A8678] hover:text-rose-400 flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#4B4B52] font-mono">PNG, JPG, or WebP &middot; Max 2MB &middot; Square recommended</p>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={handleLogoChange}
                  />
                </div>
              </div>
            </div>

            {/* Salon Banner & Brand Appearance */}
            <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-6 rounded-2xl space-y-4 shadow-xl">
              <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3] flex-wrap gap-2">
                <h3 className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[#36251D]" />
                  Salon Brand Banner &amp; Concierge Theme
                </h3>
                <a
                  href={salon?.slug ? `/book/${salon.slug}` : "/book"}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-mono text-[#36251D] hover:underline flex items-center gap-1 font-bold"
                >
                  <span>Preview Client Booking Page ↗</span>
                </a>
              </div>

              {/* Banner Preview Card */}
              <div className="space-y-3">
                <div
                  className="h-32 sm:h-36 w-full rounded-xl relative overflow-hidden border border-[#D9C8B3] shadow-lg flex flex-col justify-end p-4 transition-all"
                  style={resolveSalonBannerStyle({ bannerPreset, bannerUrl, bannerGradient })}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
                  <div className="relative z-10 flex items-center justify-between gap-3 text-[#36251D]">
                    <div>
                      <h4 className="font-serif font-bold text-lg text-[#36251D]">{name}</h4>
                      <p className="text-xs text-[#756257] font-sans line-clamp-1">{tagline}</p>
                    </div>
                    <div
                      className="w-4 h-4 rounded-full border border-white/40 shadow-md shrink-0"
                      style={{ backgroundColor: accentColor }}
                      title={`Brand accent: ${accentColor}`}
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <p className="text-xs text-[#756257] leading-relaxed">
                    Customize your booking header banner with curated studio photography or upload your own salon banner image.
                  </p>

                  <button
                    type="button"
                    onClick={() => setIsBannerModalOpen(true)}
                    className="px-4 py-2.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] text-xs font-mono font-bold uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer shrink-0"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>Customize Brand Banner</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Salon Identity */}
            <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-6 rounded-2xl space-y-4 shadow-xl">
              <h3 className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider flex items-center gap-2 pb-3 border-b border-[#D9C8B3]">
                <Building2 className="w-4 h-4 text-[#36251D]" />
                Salon Identity &amp; Contact Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Salon Brand Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-bold"
                  />
                </div>
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Branch / Location</label>
                  <input
                    type="text"
                    required
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-bold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Marketing Tagline</label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Physical Address</label>
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D]"
                  />
                </div>
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Front-Desk Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono"
                  />
                </div>
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Support Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D]"
                  />
                </div>
              </div>
            </div>

            {/* Operating Hours */}
            <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-6 rounded-2xl space-y-4 shadow-xl">
              <h3 className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider flex items-center gap-2 pb-3 border-b border-[#D9C8B3]">
                <Clock className="w-4 h-4 text-[#36251D]" />
                Operating Hours
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Salon Opens</label>
                  <input
                    type="text"
                    value={openTime}
                    onChange={(e) => setOpenTime(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono"
                  />
                </div>
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Last Chair Closes</label>
                  <input
                    type="text"
                    value={closeTime}
                    onChange={(e) => setCloseTime(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Business / Financial — Owner only */}
            {canEditBusiness ? (
              <>
                {/* Dynamic Cash & Direct Salon UPI Payment Settings */}
                <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-6 rounded-2xl space-y-5 shadow-xl">
                  <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
                    <div>
                      <h3 className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider flex items-center gap-2">
                        <QrCode className="w-4 h-4 text-[#36251D]" />
                        Salon Customer Payment Methods
                      </h3>
                      <p className="text-[11px] text-[#9A8678] mt-0.5">
                        Configure front-desk Cash counter and Direct-to-Salon UPI QR settlements.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowStandeeModal(true)}
                        className="px-3 py-1.5 bg-[#36251D]/10 hover:bg-[#36251D]/20 text-[#36251D] border border-[#36251D]/30 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print Acrylic Standee</span>
                      </button>
                      <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        Direct-to-Salon (Zero Gateway Fees)
                      </span>
                    </div>
                  </div>

                  {paymentError && (
                    <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-400 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{paymentError}</span>
                    </div>
                  )}

                  {/* Billing Workflow Mode: Receptionist vs Staff Self-Billing */}
                  <div className="p-4 bg-[#E8D8C4]/45 border border-[#D9C8B3] rounded-xl space-y-3">
                    <div>
                      <p className="text-xs font-bold text-[#36251D]">Billing Workflow Mode</p>
                      <p className="text-[11px] text-[#756257] mt-0.5">
                        Choose whether a dedicated Front Desk Receptionist bills customers, or stylists bill their own clients directly.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setBillingMode("receptionist")}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          billingMode === "receptionist"
                            ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D] shadow-sm"
                            : "bg-[#FBF8F2] text-[#36251D] border-[#D9C8B3] hover:border-[#36251D]/50"
                        }`}
                      >
                        <p className="text-xs font-bold">Receptionist Front Desk</p>
                        <p className={`text-[10px] mt-0.5 ${billingMode === "receptionist" ? "text-[#E4CFB7]" : "text-[#756257]"}`}>
                          Front desk bills all clients across stylists. Staff self-billing is locked.
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setBillingMode("staff_self_billing")}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          billingMode === "staff_self_billing"
                            ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D] shadow-sm"
                            : "bg-[#FBF8F2] text-[#36251D] border-[#D9C8B3] hover:border-[#36251D]/50"
                        }`}
                      >
                        <p className="text-xs font-bold">Staff Self-Billing</p>
                        <p className={`text-[10px] mt-0.5 ${billingMode === "staff_self_billing" ? "text-[#E4CFB7]" : "text-[#756257]"}`}>
                          Salons without front desk — stylists bill strictly their own clients &amp; CRM.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Geofence & Staff Attendance Location Pin */}
                  <div className="p-4 bg-[#E8D8C4]/45 border border-[#D9C8B3] rounded-xl space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#36251D] flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#A97843]" /> Staff Attendance Geofence (100m default)
                        </p>
                        <p className="text-[11px] text-[#756257] mt-0.5">
                          Stylists must check in and stay inside this radius to bill. Leaving marks them offline with the exact exit time.
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-[#36251D] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={geofenceEnabled}
                          onChange={(e) => setGeofenceEnabled(e.target.checked)}
                          className="w-4 h-4 accent-[#36251D] rounded"
                        />
                        Enabled
                      </label>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="font-mono text-[10px] text-[#756257] block">Latitude</label>
                        <input
                          type="text"
                          value={salonLat}
                          onChange={(e) => setSalonLat(e.target.value)}
                          placeholder="e.g. 12.9716"
                          className="w-full px-3 py-2 bg-[#FBF8F2] border border-[#D9C8B3] rounded-lg text-xs font-mono text-[#36251D]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-mono text-[10px] text-[#756257] block">Longitude</label>
                        <input
                          type="text"
                          value={salonLng}
                          onChange={(e) => setSalonLng(e.target.value)}
                          placeholder="e.g. 77.5946"
                          className="w-full px-3 py-2 bg-[#FBF8F2] border border-[#D9C8B3] rounded-lg text-xs font-mono text-[#36251D]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-mono text-[10px] text-[#756257] block">Allowed Radius (meters)</label>
                        <input
                          type="number"
                          min={25}
                          max={2000}
                          value={geofenceRadiusMeters}
                          onChange={(e) => setGeofenceRadiusMeters(e.target.value)}
                          className="w-full px-3 py-2 bg-[#FBF8F2] border border-[#D9C8B3] rounded-lg text-xs font-mono text-[#36251D]"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={capturingGps}
                        onClick={() => {
                          if (!navigator.geolocation) {
                            setLocStatus("Browser GPS is unavailable. Enter latitude/longitude manually.");
                            return;
                          }
                          setCapturingGps(true);
                          setLocStatus("Fetching current salon GPS coordinates...");
                          navigator.geolocation.getCurrentPosition(
                            (pos) => {
                              setSalonLat(pos.coords.latitude.toFixed(6));
                              setSalonLng(pos.coords.longitude.toFixed(6));
                              setLocStatus(`Pinned (±${Math.round(pos.coords.accuracy)}m accuracy). Click Save Settings to apply.`);
                              setCapturingGps(false);
                            },
                            (err) => {
                              setLocStatus(err.message || "Unable to fetch GPS location.");
                              setCapturingGps(false);
                            },
                            { enableHighAccuracy: true, timeout: 12000 }
                          );
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#36251D] text-[#F2E7D5] text-xs font-bold hover:bg-[#241710] disabled:opacity-50 cursor-pointer"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        {capturingGps ? "Pinning GPS..." : "Use My Current Location"}
                      </button>
                      {locStatus && <span className="text-[11px] font-mono text-[#526B55]">{locStatus}</span>}
                    </div>
                  </div>

                  {/* Method Toggles */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Cash Method Toggle */}
                    <div
                      onClick={() => setCashEnabled(!cashEnabled)}
                      className={`p-4 rounded-xl border cursor-pointer transition-all ${cashEnabled
                          ? "bg-[#FBF8F2] border-emerald-500/40 shadow-sm"
                          : "bg-[#FBF8F2] border-[#D9C8B3] opacity-60"
                        }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                            <Banknote className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-[#36251D]">Cash at Front Desk</p>
                            <p className="text-[11px] text-[#9A8678]">Counter collection & change return</p>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={cashEnabled}
                          onChange={() => { }}
                          className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
                        />
                      </div>
                    </div>

                    {/* UPI Method Toggle */}
                    <div
                      onClick={() => setUpiEnabled(!upiEnabled)}
                      className={`p-4 rounded-xl border cursor-pointer transition-all ${upiEnabled
                          ? "bg-[#FBF8F2] border-[#36251D]/40 shadow-sm"
                          : "bg-[#FBF8F2] border-[#D9C8B3] opacity-60"
                        }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-[#36251D]/10 border border-[#36251D]/30 flex items-center justify-center text-[#36251D]">
                            <QrCode className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-[#36251D]">Direct UPI QR Code</p>
                            <p className="text-[11px] text-[#9A8678]">Customer scans counter QR directly</p>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={upiEnabled}
                          onChange={() => { }}
                          className="w-4 h-4 accent-[#FACC15] rounded cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>

                  {/* UPI Configuration Fields */}
                  <div className="p-4 bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#36251D] flex items-center gap-1.5">
                        <QrCode className="w-4 h-4 text-[#36251D]" /> Salon UPI Destination (NPCI VPA)
                      </span>
                      <span className="text-[10px] font-mono font-bold text-[#9A8678]">
                        Format: username@psp
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="space-y-1">
                        <label className="font-mono text-[11px] text-[#756257] block">
                          Salon UPI ID / VPA <span className="text-[#36251D]">*</span>
                        </label>
                        <input
                          type="text"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="e.g. yoursalon@okhdfcbank or 9845011223@paytm"
                          className="w-full px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl focus:outline-none focus:border-[#36251D] font-mono font-bold text-[#36251D]"
                        />
                        <p className="text-[10px] text-[#9A8678]">
                          Payments go straight to your salon account. Ruvexi never touches customer funds.
                        </p>
                      </div>

                      <div className="space-y-1">
                        <label className="font-mono text-[11px] text-[#756257] block">
                          Payee Display Name <span className="text-[#756257]">(Shown on UPI apps)</span>
                        </label>
                        <input
                          type="text"
                          value={upiPayeeName}
                          onChange={(e) => setUpiPayeeName(e.target.value)}
                          placeholder="e.g. Velvet Crown Atelier"
                          className="w-full px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl focus:outline-none focus:border-[#36251D] font-bold text-[#36251D]"
                        />
                      </div>

                      <div className="md:col-span-2 space-y-1">
                        <label className="font-mono text-[11px] text-[#756257] block">
                          Counter Payment Instructions for Staff
                        </label>
                        <input
                          type="text"
                          value={paymentInstructions}
                          onChange={(e) => setPaymentInstructions(e.target.value)}
                          placeholder="e.g. Scan with any UPI app. Front desk verifies counter notification before confirming."
                          className="w-full px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl focus:outline-none focus:border-[#36251D] text-[#36251D]"
                        />
                      </div>
                    </div>

                    {/* Live UPI QR Preview for Manager Verification */}
                    {previewQrUrl && (
                      <div className="p-3 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl flex items-center gap-4">
                        <img src={previewQrUrl} alt="UPI QR Preview" className="w-20 h-20 bg-white p-1 rounded-lg shrink-0" />
                        <div className="space-y-1 text-xs">
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                            Live QR Preview Validated
                          </span>
                          <p className="font-bold text-[#36251D]">{upiPayeeName || salon.name}</p>
                          <p className="font-mono text-[11px] text-[#36251D]">{upiId}</p>
                          <p className="text-[10px] text-[#9A8678]">
                            Test scan this QR code with your UPI app to verify that your account receives payments correctly.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Per-Branch UPI Overrides */}
                  {branches.length > 0 && (
                    <div className="p-4 bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold text-[#36251D] flex items-center gap-1.5">
                            <Building2 className="w-4 h-4 text-[#36251D]" /> Per-Branch UPI Overrides (Optional)
                          </span>
                          <p className="text-[10px] text-[#9A8678] mt-0.5">
                            Assign a dedicated UPI ID to each branch. Leave blank to fall back to your Salon UPI ID above.
                          </p>
                        </div>
                        <select
                          value={selectedBranchId}
                          onChange={(e) => setSelectedBranchId(e.target.value)}
                          className="px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-xs font-bold text-[#36251D] focus:outline-none focus:border-[#36251D]"
                        >
                          {branches.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name} {b.upiId ? `(${b.upiId})` : "(Using Salon Default)"}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                        <div className="space-y-1">
                          <label className="font-mono text-[11px] text-[#756257] block">
                            Branch UPI ID / VPA
                          </label>
                          <input
                            type="text"
                            value={branchUpiId}
                            onChange={(e) => setBranchUpiId(e.target.value)}
                            placeholder={upiId ? `Leave blank to use ${upiId}` : "e.g. branch@okhdfcbank"}
                            className="w-full px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl focus:outline-none focus:border-[#36251D] font-mono font-bold text-[#36251D]"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="font-mono text-[11px] text-[#756257] block">
                            Branch Payee Display Name
                          </label>
                          <input
                            type="text"
                            value={branchUpiPayeeName}
                            onChange={(e) => setBranchUpiPayeeName(e.target.value)}
                            placeholder={upiPayeeName || salon.name}
                            className="w-full px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl focus:outline-none focus:border-[#36251D] font-bold text-[#36251D]"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="font-mono text-[11px] text-[#756257] block">
                            Branch Billing Mode Override
                          </label>
                          <select
                            value={branchBillingMode}
                            onChange={(e) => setBranchBillingMode(e.target.value)}
                            className="w-full px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl focus:outline-none focus:border-[#36251D] font-bold text-[#36251D]"
                          >
                            <option value="">Use Salon Default ({billingMode === "staff_self_billing" ? "Staff Self-Billing" : "Receptionist"})</option>
                            <option value="receptionist">Receptionist Front Desk</option>
                            <option value="staff_self_billing">Staff Self-Billing</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="font-mono text-[11px] text-[#756257] block">
                            Branch GPS Override (Lat, Lng)
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={branchLat}
                              onChange={(e) => setBranchLat(e.target.value)}
                              placeholder="Lat (optional)"
                              className="w-full px-2.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-xs font-mono text-[#36251D]"
                            />
                            <input
                              type="text"
                              value={branchLng}
                              onChange={(e) => setBranchLng(e.target.value)}
                              placeholder="Lng (optional)"
                              className="w-full px-2.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-xs font-mono text-[#36251D]"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="font-mono text-[11px] text-[#756257] block">
                            Branch Geofence Radius (m)
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="number"
                              min={25}
                              max={2000}
                              value={branchRadius}
                              onChange={(e) => setBranchRadius(e.target.value)}
                              placeholder={`Default (${geofenceRadiusMeters || 100}m)`}
                              className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-xs font-mono text-[#36251D]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!navigator.geolocation) return;
                                navigator.geolocation.getCurrentPosition(
                                  (pos) => {
                                    setBranchLat(pos.coords.latitude.toFixed(6));
                                    setBranchLng(pos.coords.longitude.toFixed(6));
                                  },
                                  () => {},
                                  { enableHighAccuracy: true, timeout: 10000 }
                                );
                              }}
                              className="px-2.5 py-2 rounded-xl border border-[#36251D]/30 bg-[#FBF8F2] text-[#36251D] text-[10px] font-bold shrink-0 cursor-pointer"
                              title="Pin current GPS for this branch"
                            >
                              GPS
                            </button>
                          </div>
                        </div>
                      </div>

                      {branchUpiMessage && (
                        <div
                          className={`px-3 py-2 rounded-xl text-xs border ${
                            branchUpiMessage.type === "ok"
                              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                              : "bg-red-500/10 border-red-500/30 text-red-400"
                          }`}
                        >
                          {branchUpiMessage.text}
                        </div>
                      )}

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleSaveBranchUpi}
                          disabled={savingBranchUpi || !selectedBranchId}
                          className="px-4 py-2 rounded-xl bg-[#36251D] hover:bg-[#241710] text-black text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {savingBranchUpi ? "Saving Branch UPI..." : "Save Branch UPI"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-5 rounded-2xl flex items-start gap-4 shadow-xl">
                <div className="w-10 h-10 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] flex items-center justify-center shrink-0 mt-0.5">
                  <Lock className="w-5 h-5 text-[#4B4B52]" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#756257]">Business &amp; Financial Settings</p>
                  <p className="text-xs text-[#4B4B52] leading-relaxed mt-1">
                    UPI merchant destination and front-desk billing settings are restricted to the Salon Manager. Contact your manager to update these.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: WhatsApp, Hardware, Save */}
          <div className="space-y-6">
            {/* WhatsApp Cloud API */}
            <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-6 rounded-2xl space-y-4 shadow-xl">
              <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
                <h3 className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-emerald-400" /> WhatsApp Cloud API
                </h3>
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                    metaWabaStatus?.isConnected || metaWabaStatus?.status === "connected"
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                      : "bg-[#E8D8C4] text-[#756257] border-[#D9C8B3]"
                  }`}
                >
                  {metaWabaStatus?.isConnected || metaWabaStatus?.status === "connected"
                    ? "Connected"
                    : "Not Connected"}
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-[#D9C8B3]">
                  <span className="text-[#9A8678]">Verified Name:</span>
                  <span className="font-bold text-[#36251D]">{metaWabaStatus.verifiedName || salon.name}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#D9C8B3]">
                  <span className="text-[#9A8678]">Sender Phone:</span>
                  <span className="font-mono text-[#36251D] font-bold">
                    {metaWabaStatus.displayNumber || salon.phone || "Not configured"}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#D9C8B3]">
                  <span className="text-[#9A8678]">Status:</span>
                  <span className="font-bold text-[#36251D] font-mono">
                    {metaWabaStatus?.isConnected || metaWabaStatus?.status === "connected"
                      ? `Active (${metaWabaStatus.qualityRating || "GREEN"})`
                      : "Manual wa.me Ready"}
                  </span>
                </div>
              </div>
              {canEditBusiness && (
                <button
                  type="button"
                  onClick={() => setActiveTab("whatsapp")}
                  className="w-full py-2.5 px-3 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Configure WhatsApp Platform</span>
                </button>
              )}
              <label className="flex items-center gap-2 cursor-pointer font-bold text-xs text-[#36251D] pt-1">
                <input
                  type="checkbox"
                  checked={autoSendWhatsApp}
                  onChange={(e) => setAutoSendWhatsApp(e.target.checked)}
                  className="rounded text-[#36251D] focus:ring-[#36251D]"
                />
                <span>Auto-dispatch receipts &amp; reminders</span>
              </label>
            </div>

            {/* Save / Reset */}
            <div className="space-y-2">
              {paymentError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                  <span>{paymentError}</span>
                </div>
              )}
              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-3.5 px-4 bg-[#36251D] hover:bg-[#241710] disabled:opacity-60 text-[#F2E7D5] font-bold text-xs rounded-xl shadow-lg shadow-[#FACC15]/10 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Save className="w-4 h-4" /> {isSaving ? "Saving Settings..." : "Save Settings"}
              </button>

              {canEditBusiness && (
                <button
                  type="button"
                  onClick={resetDemoData}
                  className="w-full py-2.5 px-4 bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3] text-[#9A8678] hover:text-rose-400 font-mono text-xs rounded-xl transition-all cursor-pointer"
                >
                  Reset to Factory Baseline
                </button>
              )}
            </div>
          </div>
        </form>
      )}

      {canEditBusiness && (
        <MetaEmbeddedSignupModal
          isOpen={isMetaSignupOpen}
          onClose={() => setIsMetaSignupOpen(false)}
          salonName={salon.name}
          salonPhone={salon.phone}
          onSuccess={(updatedSalon) => {
            if (updatedSalon?.whatsapp) {
              setMetaWabaStatus(updatedSalon.whatsapp);
            }
            setIsMetaSignupOpen(false);
          }}
        />
      )}

      {/* QR Standee Generator Modal */}
      {showStandeeModal && (
        <QRStandeeGeneratorModal
          salon={{
            name,
            slug: salon.slug,
            upiId,
            upiPayeeName,
            city: salon.city || "Bengaluru",
          }}
          onClose={() => setShowStandeeModal(false)}
        />
      )}
      <DiscordBannerCustomizerModal
        isOpen={isBannerModalOpen}
        onClose={() => setIsBannerModalOpen(false)}
        salon={{
          name,
          tagline,
          logo: logoPreview || undefined,
          bannerPreset,
          bannerUrl,
          bannerGradient,
          accentColor,
          address,
        }}
        onSave={(updates) => {
          if (updates.name) setName(updates.name);
          if (updates.tagline) setTagline(updates.tagline);
          if (updates.bannerPreset !== undefined) setBannerPreset(updates.bannerPreset);
          if (updates.bannerUrl !== undefined) setBannerUrl(updates.bannerUrl);
          if (updates.bannerGradient !== undefined) setBannerGradient(updates.bannerGradient);
          if (updates.accentColor !== undefined) setAccentColor(updates.accentColor);

          updateSalonProfile({
            ...(updates.name && { name: updates.name }),
            ...(updates.tagline && { tagline: updates.tagline }),
            bannerPreset: updates.bannerPreset,
            bannerUrl: updates.bannerUrl,
            bannerGradient: updates.bannerGradient,
            accentColor: updates.accentColor,
          });
        }}
      />
    </div>
  );
}
