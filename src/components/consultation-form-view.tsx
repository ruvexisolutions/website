"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { RuvexiApi } from "@/lib/api-client";
import { resolveSalonBannerStyle } from "@/lib/banner-presets";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  Phone,
  Sparkles,
  User,
} from "lucide-react";

interface ConsultationFormViewProps {
  salonSlug: string;
  backHref: string;
}

const SCALP_CONDITIONS = [
  "Normal",
  "Dandruff",
  "Very flaky dandruff and redness",
  "Very sensitive scalp (client feels unbearable hair pull)",
  "Oily",
  "Alopecia, Scalp Psoriasis / Dermatitis, etc.",
];

const HAIR_TEXTURES = [
  "Virgin and normal",
  "Virgin and naturally frizzy, very dry",
  "Chemically treated and normal",
  "Chemically treated and dry, damaged",
  "Chemically sensitised, extreme conditions of breakage and frizzed out hair",
  "Porous",
  "Elasticity (Breakage)",
];

const CURL_PATTERNS = [
  { id: "Straight", label: "Straight", code: "1A – 1C", path: "M12 6 L12 46 M24 6 L24 46 M36 6 L36 46" },
  {
    id: "Straight to Wavy",
    label: "Straight to Wavy",
    code: "2A – 2B",
    path: "M12 6 Q18 16 12 26 T12 46 M26 6 Q32 16 26 26 T26 46",
  },
  {
    id: "Wavy to Curly",
    label: "Wavy to Curly",
    code: "2C – 3B",
    path: "M16 6 C26 12 6 20 18 26 C28 32 8 40 16 46 M32 6 C42 12 22 20 34 26 C44 32 24 40 32 46",
  },
  {
    id: "Curly to Coily",
    label: "Curly to Coily",
    code: "3C – 4C",
    path: "M14 6 L22 12 L12 18 L22 24 L12 30 L22 36 L12 42 L18 46 M32 6 L40 12 L30 18 L40 24 L30 30 L40 36 L30 42 L36 46",
  },
];

const CHEMICAL_TREATMENTS = [
  "Global Hair Colour",
  "Highlights",
  "Box Colour / Home dyes",
  "Henna",
  "Straightening / Smoothening",
  "Perming",
];

const EXPECTATIONS = [
  "Straight",
  "Blow-dried effect",
  "Maintain natural curls / waves and only want the frizz and dryness to be treated",
];

const AFTERCARE_RANGES = [
  "MARULA RANGE",
  "QOD MAX PRIME RANGE",
  "TEA TREE RANGE",
  "QOD SILVER RANGE",
  "QOD ARGAN RANGE",
];

const TIME_SLOTS = [
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "02:00 PM",
  "03:30 PM",
  "05:00 PM",
  "06:30 PM",
];

export function ConsultationFormView({ salonSlug, backHref }: ConsultationFormViewProps) {
  const [salon, setSalon] = useState<any>(null);
  const [branches, setBranches] = useState<any[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState("");
  const [bookedSlots, setBookedSlots] = useState<any[]>([]);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Form fields matching PDF Consultation Card
  const [clientName, setClientName] = useState("");
  const [contact, setContact] = useState("");
  const [email, setEmail] = useState("");
  const [stylistName, setStylistName] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("11:00 AM");

  const [scalpConditions, setScalpConditions] = useState<string[]>([]);
  const [hairTextures, setHairTextures] = useState<string[]>([]);
  const [curlPattern, setCurlPattern] = useState<string>("");
  const [chemicalTreatments, setChemicalTreatments] = useState<string[]>([]);
  const [lastChemicalDate, setLastChemicalDate] = useState("");
  const [expectations, setExpectations] = useState<string[]>([]);
  const [aftercare, setAftercare] = useState<string[]>([]);
  const [healthNotes, setHealthNotes] = useState("");
  const [acknowledgedConsiderations, setAcknowledgedConsiderations] = useState(false);
  const [clientSignature, setClientSignature] = useState("");
  const [stylistSignature, setStylistSignature] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [consultationCode, setConsultationCode] = useState<string | null>(null);

  useEffect(() => {
    setPreferredDate(new Date().toISOString().split("T")[0]);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    RuvexiApi.getPublicSalon(salonSlug, preferredDate || undefined, selectedBranchId || undefined)
      .then((res) => {
        if (!active) return;
        setSalon(res.salon || null);
        if (Array.isArray(res.branches)) {
          setBranches(res.branches);
          if (!selectedBranchId && res.selectedBranchId) {
            setSelectedBranchId(res.selectedBranchId);
          }
        }
        setBookedSlots(Array.isArray(res.bookedSlots) ? res.bookedSlots : []);
        const st = Array.isArray(res.staff) ? res.staff : [];
        setStaffList(st);
        if (st.length > 0 && !st.some((x: any) => x.name === stylistName)) {
          setStylistName(st[0].name || "");
        }
        setLoading(false);
      })
      .catch((err: any) => {
        if (!active) return;
        setLoadError(err?.message || "Unable to load salon consultation page.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [salonSlug, preferredDate, selectedBranchId]);

  const toggleItem = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, item: string) => {
    setList((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  };

  const heroStyle = useMemo(() => {
    if (!salon) return {};
    return resolveSalonBannerStyle(salon);
  }, [salon]);

  const salonName = salon?.name || "Salon Studio";
  const customLogo = salon?.logoUrl || salon?.logo || "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const digits = contact.replace(/\D/g, "");
    if (!clientName.trim()) {
      setSubmitError("Please enter the Client Name.");
      return;
    }
    if (digits.length < 10) {
      setSubmitError("Please enter a valid 10-digit Contact number.");
      return;
    }
    if (!acknowledgedConsiderations) {
      setSubmitError("Please review and acknowledge the Important Things to Consider section.");
      return;
    }
    if (!clientSignature.trim()) {
      setSubmitError("Please type your Client Signature to submit.");
      return;
    }

    setSubmitting(true);
    try {
      const selectedSt = staffList.find((s) => s.name === stylistName);
      const res = await RuvexiApi.submitPublicConsultation(salonSlug, {
        ...(selectedBranchId ? { branchId: selectedBranchId } : {}),
        clientName: clientName.trim(),
        contact: contact.trim(),
        email: email.trim(),
        stylistId: selectedSt?.id || "",
        stylistName: stylistName.trim() || "Senior Specialist",
        preferredDate,
        preferredTime,
        scalpConditions,
        hairTextures,
        curlPattern,
        chemicalTreatments,
        lastChemicalDate: lastChemicalDate.trim(),
        expectations,
        aftercare,
        healthNotes: healthNotes.trim(),
        clientSignature: clientSignature.trim(),
        stylistSignature: stylistSignature.trim(),
      });
      setConsultationCode(res.consultationCode || "RXC-CONFIRMED");
    } catch (err: any) {
      setSubmitError(err?.message || "Failed to submit consultation card. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-20 text-center space-y-3">
        <div className="w-10 h-10 border-2 border-[#36251D] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-mono text-[#756257]">Loading salon consultation card...</p>
      </div>
    );
  }

  if (loadError || !salon) {
    return (
      <div className="max-w-xl mx-auto bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-8 text-center space-y-4 shadow-xl">
        <AlertTriangle className="w-10 h-10 text-[#36251D] mx-auto" />
        <h2 className="text-lg font-serif font-bold text-[#36251D]">Consultation Page Unavailable</h2>
        <p className="text-xs text-[#756257]">{loadError || "Salon not found."}</p>
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#36251D] text-[#F5ECE0] text-xs font-bold"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Booking Page
        </Link>
      </div>
    );
  }

  if (consultationCode) {
    return (
      <div className="max-w-2xl mx-auto bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-8 text-center space-y-6 shadow-2xl">
        <div className="w-16 h-16 rounded-2xl bg-[#36251D] text-[#F5ECE0] flex items-center justify-center mx-auto shadow-lg">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-[#EFE2D1] border border-[#D9C8B3] text-[11px] font-mono font-bold text-[#36251D]">
            CONSULTATION BOOKED • {consultationCode}
          </span>
          <h2 className="text-2xl font-serif font-bold text-[#36251D]">
            Thank You, {clientName}!
          </h2>
          <p className="text-xs text-[#756257] max-w-md mx-auto">
            Your Consultation Card has been received by <strong>{salonName}</strong> for{" "}
            <strong>{preferredDate}</strong> at <strong>{preferredTime}</strong> with{" "}
            <strong>{stylistName || "Senior Specialist"}</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#36251D] hover:bg-[#4A3329] text-[#F5ECE0] text-xs font-bold transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to {salonName} Booking
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Salon-Branded Hero Header */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl overflow-hidden shadow-2xl">
        <div className="h-36 sm:h-44 w-full relative flex items-end p-6 sm:p-8" style={heroStyle}>
          <div className="absolute inset-0 bg-gradient-to-t from-[#1D130E]/85 via-[#1D130E]/45 to-black/15" />
          <div className="relative z-10 w-full flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#FBF8F2] border-2 border-[#D9C8B3] shadow-xl overflow-hidden flex items-center justify-center shrink-0">
                {customLogo ? (
                  <img src={customLogo} alt={salonName} className="w-full h-full object-cover" />
                ) : (
                  <span className="font-serif font-bold text-2xl text-[#36251D]">
                    {salonName.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider font-bold bg-[#F5ECE0] text-[#36251D]">
                  <BadgeCheck className="w-3 h-3" /> {salonName}
                </span>
                <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#F5ECE0] tracking-tight">
                  CONSULTATION CARD
                </h1>
                <p className="text-xs text-[#E8D8C4] flex flex-wrap items-center gap-3">
                  {salon.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {salon.branch ? `${salon.branch}, ` : ""}{salon.city}
                    </span>
                  )}
                  {salon.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3 h-3" /> {salon.phone}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#F5ECE0] hover:bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3] transition-all self-start sm:self-auto"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Services
            </Link>
          </div>
        </div>
      </div>

      {/* Consultation Form Body */}
      <form onSubmit={handleSubmit} className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-6 sm:p-8 space-y-8 shadow-xl text-[#36251D]">
        {/* 1. Client & Stylist Information */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 border-b border-[#D9C8B3] pb-2">
            <User className="w-4 h-4 text-[#36251D]" />
            <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-[#36251D]">
              Client & Consultation Details
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {branches.length > 1 && (
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#756257]">
                  Studio Branch
                </label>
                <select
                  value={selectedBranchId}
                  onChange={(e) => setSelectedBranchId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5ECE0] border border-[#D9C8B3] text-sm text-[#36251D] focus:outline-none focus:border-[#36251D]"
                >
                  {branches.map((br) => (
                    <option key={br.id} value={br.id}>
                      {br.name} {br.city ? `(${br.city})` : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="space-y-1.5">
              <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#756257]">
                Client Name *
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5ECE0] border border-[#D9C8B3] text-sm text-[#36251D] focus:outline-none focus:border-[#36251D]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#756257]">
                Email ID
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5ECE0] border border-[#D9C8B3] text-sm text-[#36251D] focus:outline-none focus:border-[#36251D]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#756257]">
                Contact *
              </label>
              <input
                type="tel"
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5ECE0] border border-[#D9C8B3] text-sm text-[#36251D] focus:outline-none focus:border-[#36251D]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#756257]">
                Stylist Name
              </label>
              {staffList.length > 0 ? (
                <select
                  value={stylistName}
                  onChange={(e) => setStylistName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5ECE0] border border-[#D9C8B3] text-sm text-[#36251D] focus:outline-none focus:border-[#36251D]"
                >
                  {staffList.map((st) => (
                    <option key={st.id || st.name} value={st.name}>
                      {st.name} {st.role ? `(${st.role})` : ""}
                    </option>
                  ))}
                  <option value="Any Available Specialist">Any Available Specialist</option>
                </select>
              ) : (
                <input
                  type="text"
                  value={stylistName}
                  onChange={(e) => setStylistName(e.target.value)}
                  placeholder="Preferred stylist name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5ECE0] border border-[#D9C8B3] text-sm text-[#36251D] focus:outline-none focus:border-[#36251D]"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#756257] flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Preferred Date
              </label>
              <input
                type="date"
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5ECE0] border border-[#D9C8B3] text-sm text-[#36251D] focus:outline-none focus:border-[#36251D]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#756257] flex items-center gap-1">
                <Clock className="w-3 h-3" /> Preferred Time Slot
              </label>
              <select
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5ECE0] border border-[#D9C8B3] text-sm text-[#36251D] focus:outline-none focus:border-[#36251D]"
              >
                {TIME_SLOTS.map((slot) => {
                  const toMin = (raw: string) => {
                    const m = String(raw || "").trim().toUpperCase().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/);
                    if (!m) return 11 * 60;
                    let hh = parseInt(m[1], 10);
                    const mm = parseInt(m[2], 10);
                    if (m[3] === "PM" && hh < 12) hh += 12;
                    if (m[3] === "AM" && hh === 12) hh = 0;
                    return hh * 60 + mm;
                  };
                  const sStart = toMin(slot);
                  const sEnd = sStart + 30;
                  const overlapping = bookedSlots.filter((b) => {
                    const bStart = toMin(b.startTime || "11:00");
                    const bEnd = toMin(b.endTime || "11:30");
                    return sStart < bEnd && sEnd > bStart;
                  });
                  const chairFull = overlapping.length >= Math.max(1, Number(salon?.chairs) || 6);
                  const stBusy =
                    stylistName !== "Any Available Specialist" &&
                    overlapping.some((b) => b.staffName === stylistName);
                  const disabled = chairFull || stBusy;
                  return (
                    <option key={slot} value={slot} disabled={disabled}>
                      {slot}{disabled ? " (Booked)" : ""}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
        </section>

        {/* 2. Scalp Condition */}
        <section className="space-y-3">
          <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#36251D]">
            Scalp Condition
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SCALP_CONDITIONS.map((item) => {
              const checked = scalpConditions.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleItem(scalpConditions, setScalpConditions, item)}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                    checked
                      ? "bg-[#36251D] text-[#F5ECE0] border-[#36251D]"
                      : "bg-[#F5ECE0] text-[#36251D] border-[#D9C8B3] hover:bg-[#EFE2D1]"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                      checked ? "bg-[#F5ECE0] text-[#36251D] border-[#F5ECE0]" : "border-[#9A8678]"
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                  <span className="font-medium leading-snug">{item}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Texture of the Hair */}
        <section className="space-y-3">
          <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#36251D]">
            Texture of the Hair
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {HAIR_TEXTURES.map((item) => {
              const checked = hairTextures.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleItem(hairTextures, setHairTextures, item)}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                    checked
                      ? "bg-[#36251D] text-[#F5ECE0] border-[#36251D]"
                      : "bg-[#F5ECE0] text-[#36251D] border-[#D9C8B3] hover:bg-[#EFE2D1]"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                      checked ? "bg-[#F5ECE0] text-[#36251D] border-[#F5ECE0]" : "border-[#9A8678]"
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                  <span className="font-medium leading-snug">{item}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Curl Pattern */}
        <section className="space-y-3">
          <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#36251D]">
            Curl Pattern
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {CURL_PATTERNS.map((pat) => {
              const selected = curlPattern === pat.id;
              return (
                <button
                  key={pat.id}
                  type="button"
                  onClick={() => setCurlPattern(pat.id)}
                  className={`p-3.5 rounded-2xl border flex flex-col items-center gap-2 text-center transition-all cursor-pointer ${
                    selected
                      ? "bg-[#36251D] text-[#F5ECE0] border-[#36251D] shadow-md"
                      : "bg-[#F5ECE0] text-[#36251D] border-[#D9C8B3] hover:bg-[#EFE2D1]"
                  }`}
                >
                  <svg width="48" height="52" viewBox="0 0 48 52" fill="none">
                    <path
                      d={pat.path}
                      stroke={selected ? "#F5ECE0" : "#36251D"}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide">{pat.label}</div>
                    <div className={`text-[10px] font-mono ${selected ? "text-[#E8D8C4]" : "text-[#756257]"}`}>
                      {pat.code}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 5. Existing Chemical Treatments */}
        <section className="space-y-3">
          <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#36251D]">
            Existing Chemical Treatments on the Hair
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {CHEMICAL_TREATMENTS.map((item) => {
              const checked = chemicalTreatments.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleItem(chemicalTreatments, setChemicalTreatments, item)}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                    checked
                      ? "bg-[#36251D] text-[#F5ECE0] border-[#36251D]"
                      : "bg-[#F5ECE0] text-[#36251D] border-[#D9C8B3] hover:bg-[#EFE2D1]"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      checked ? "bg-[#F5ECE0] text-[#36251D] border-[#F5ECE0]" : "border-[#9A8678]"
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                  <span className="font-medium">{item}</span>
                </button>
              );
            })}
          </div>
          <div className="space-y-1.5 pt-1">
            <label className="text-xs font-medium text-[#756257]">
              When were any of the above mentioned chemical services last performed?
            </label>
            <input
              type="text"
              value={lastChemicalDate}
              onChange={(e) => setLastChemicalDate(e.target.value)}
              placeholder="e.g. 3 months ago / Never"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5ECE0] border border-[#D9C8B3] text-sm text-[#36251D] focus:outline-none focus:border-[#36251D]"
            />
          </div>
        </section>

        {/* 6. Treatment Expectation */}
        <section className="space-y-3">
          <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#36251D]">
            What is your expectation from the {salonName} Treatment?
          </h3>
          <div className="space-y-2">
            {EXPECTATIONS.map((item) => {
              const checked = expectations.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleItem(expectations, setExpectations, item)}
                  className={`w-full flex items-center gap-2.5 p-3 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                    checked
                      ? "bg-[#36251D] text-[#F5ECE0] border-[#36251D]"
                      : "bg-[#F5ECE0] text-[#36251D] border-[#D9C8B3] hover:bg-[#EFE2D1]"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      checked ? "bg-[#F5ECE0] text-[#36251D] border-[#F5ECE0]" : "border-[#9A8678]"
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                  <span className="font-medium">{item}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 7. Suggested Aftercare */}
        <section className="space-y-3">
          <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#36251D]">
            Suggested Aftercare
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {AFTERCARE_RANGES.map((item) => {
              const checked = aftercare.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleItem(aftercare, setAftercare, item)}
                  className={`flex items-center gap-2 p-3 rounded-xl border text-left text-[11px] font-mono font-bold transition-all cursor-pointer ${
                    checked
                      ? "bg-[#36251D] text-[#F5ECE0] border-[#36251D]"
                      : "bg-[#F5ECE0] text-[#36251D] border-[#D9C8B3] hover:bg-[#EFE2D1]"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      checked ? "bg-[#F5ECE0] text-[#36251D] border-[#F5ECE0]" : "border-[#9A8678]"
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                  <span>{item}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-[#756257] italic">
            For best results and maintenance it is essential to use a sulphate free shampoo and conditioner from the above range.
          </p>
        </section>

        {/* 8. Health & Allergy Disclosure */}
        <section className="p-4 rounded-2xl bg-[#EFE2D1] border border-[#36251D]/30 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#36251D] shrink-0 mt-0.5" />
            <p className="text-xs text-[#36251D] leading-relaxed font-medium">
              Inform the stylist if you are pregnant as it is safest to carry out the service between 4th to 8th month.
              Treatment should also be avoided for 6 months after delivery. It is safe for lactating mothers. Also
              inform about any smoke allergies or breathing conditions like asthma, etc.
            </p>
          </div>
          <input
            type="text"
            value={healthNotes}
            onChange={(e) => setHealthNotes(e.target.value)}
            placeholder="Any pregnancy, allergy, asthma, or herbal oil/pack notes for your stylist (optional)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3] text-xs text-[#36251D] focus:outline-none focus:border-[#36251D]"
          />
        </section>

        {/* 9. Important Things to Consider */}
        <section className="space-y-3 bg-[#F5ECE0] border border-[#D9C8B3] rounded-2xl p-5">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#36251D]" />
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#36251D]">
              Important Things to Consider before you opt for the Treatment at {salonName}
            </h3>
          </div>
          <ul className="space-y-1.5 text-xs text-[#756257] list-disc pl-5">
            <li>The treatment makes the hair up to 90% straighter.</li>
            <li>If the hair is coloured, there will be a possible colour fade.</li>
            <li>In case of box colour or henna, the treatment gives you 100% results.</li>
            <li>Hair coloring can be done pre OR post treatment on the same day.</li>
            <li>If you plan to do a chemical straightening service within 9 months from the time you have done the treatment, it is mandatory to do a strand test to avoid hair damage.</li>
            <li>If you swim or workout regularly, the treatment will last you for a comparatively lesser duration, since there will be frequent (more than twice) hair washes.</li>
            <li>If you have plans to go on a beach vacation or a resort, plan to do your treatment after you return as hard water will wash it out sooner.</li>
            <li>If you use any Ayurvedic or herbal hair packs / oils, inform your stylist about it so they can suggest suitable post-treatment care options and wash out product build-up.</li>
            <li>It is mandatory to use a sulphate free shampoo and conditioner for longest-lasting results as per hair type.</li>
          </ul>
          <label className="flex items-center gap-2.5 pt-2 cursor-pointer text-xs font-semibold text-[#36251D]">
            <input
              type="checkbox"
              checked={acknowledgedConsiderations}
              onChange={(e) => setAcknowledgedConsiderations(e.target.checked)}
              className="w-4 h-4 accent-[#36251D]"
            />
            <span>I have read and understood the above consultation considerations.</span>
          </label>
        </section>

        {/* 10. Signatures */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#756257]">
              Client Signature *
            </label>
            <input
              type="text"
              required
              value={clientSignature}
              onChange={(e) => setClientSignature(e.target.value)}
              placeholder="Type your full name as signature"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5ECE0] border border-[#D9C8B3] text-sm italic text-[#36251D] focus:outline-none focus:border-[#36251D]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#756257]">
              Stylist Signature (Studio Use / Optional)
            </label>
            <input
              type="text"
              value={stylistSignature}
              onChange={(e) => setStylistSignature(e.target.value)}
              placeholder="Completed by stylist at studio"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5ECE0] border border-[#D9C8B3] text-sm italic text-[#36251D] focus:outline-none focus:border-[#36251D]"
            />
          </div>
        </section>

        {submitError && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-700 font-medium">
            {submitError}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 rounded-2xl bg-[#36251D] hover:bg-[#4A3329] disabled:opacity-60 text-[#F5ECE0] text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-lg cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>{submitting ? "Submitting Consultation Card..." : `Book a Consultation at ${salonName}`}</span>
        </button>
      </form>
    </div>
  );
}
