"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRuvexi } from "@/lib/ruvexi-context";
import { RuvexiApi } from "@/lib/api-client";
import { formatCurrency } from "@/lib/utils";
import { resolveSalonBannerStyle } from "@/lib/banner-presets";
import { StyleStudioEntry } from "@/components/style-studio/StyleStudioEntry";
import { StyleStudioModal } from "@/components/style-studio/StyleStudioModal";
import type { SelectedStyleBookingChoice } from "@/components/style-studio/StyleStudioBookingSummary";
import { mergeStyleStudioPreferenceNote } from "@/lib/style-studio-notes";
import { BookedSlotEntry, evaluateBookingSlotAvailability, toLocalIsoDate } from "@/lib/booking-slots";
import { BookingLinkShowcasePreview } from "@/components/booking-link-showcase-preview";
import {
  ClaimedGiftOffer,
  GiftWheelOffer,
  evaluateGiftOffer,
  formatCouponExpiryDate,
  formatGiftOfferNote,
  isCouponExpired,
  loadSavedCoupons,
} from "@/components/booking/GiftWheelOffer";
import {
  Sparkles,
  Scissors,
  Calendar,
  Clock,
  Phone,
  CheckCircle2,
  Star,
  MapPin,
  Crown,
  Copy,
  Check,
  Search,
  MessageCircle,
  ExternalLink,
  Navigation,
  BadgeCheck,
  ArrowRight,
  RefreshCw,
  X,
  Plus,
  AlertCircle,
  User,
} from "lucide-react";

interface BookingPreviewViewProps {
  salonSlug?: string;
  isStandalone?: boolean;
  showOwnerShareBar?: boolean;
}

export function BookingPreviewView({
  salonSlug,
  isStandalone = false,
  showOwnerShareBar = false,
}: BookingPreviewViewProps) {
  const {
    salon: ctxSalon,
    services: ctxServices = [],
    staff: ctxStaff = [],
    isAuthenticated,
    refreshWorkspace,
    showToast,
  } = useRuvexi();

  const [publicSalon, setPublicSalon] = useState<any>(null);
  const [publicBranches, setPublicBranches] = useState<any[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>("");
  const [publicServices, setPublicServices] = useState<any[]>([]);
  const [publicStaff, setPublicStaff] = useState<any[]>([]);
  const [bookedSlots, setBookedSlots] = useState<BookedSlotEntry[]>([]);
  const [isLoadingRemote, setIsLoadingRemote] = useState<boolean>(false);
  const [remoteError, setRemoteError] = useState<string | null>(null);

  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<string>("any");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [clientName, setClientName] = useState<string>("");
  const [clientPhone, setClientPhone] = useState<string>("");
  const [clientNotes, setClientNotes] = useState<string>("");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [step, setStep] = useState<"services" | "datetime" | "details" | "confirmation">("services");
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [bookingPassCode, setBookingPassCode] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [styleStudioMeta, setStyleStudioMeta] = useState<{
    enabled: boolean;
    tryOnAvailable: boolean;
    categories: string[];
    providerRetentionDisclosure: string;
  } | null>(null);
  const [isStyleStudioOpen, setIsStyleStudioOpen] = useState<boolean>(false);
  const [selectedStylePreference, setSelectedStylePreference] = useState<SelectedStyleBookingChoice | null>(null);
  const [claimedGiftOffer, setClaimedGiftOffer] = useState<ClaimedGiftOffer | null>(null);

  useEffect(() => {
    setSelectedDate(toLocalIsoDate(new Date()));
  }, []);

  const targetSlug = salonSlug || (!isStandalone ? ctxSalon?.slug || "" : "");

  // Probe AI Style Studio availability (fails closed when STYLE_STUDIO_ENABLED=false)
  useEffect(() => {
    if (!targetSlug) return;
    let active = true;
    RuvexiApi.getStyleStudioCatalog(targetSlug)
      .then((res) => {
        if (!active) return;
        if (res?.enabled) {
          setStyleStudioMeta({
            enabled: true,
            tryOnAvailable: Boolean(res.tryOnAvailable),
            categories: Array.isArray(res.categories) ? res.categories : [],
            providerRetentionDisclosure: res.providerRetentionDisclosure || "",
          });
        } else {
          setStyleStudioMeta(null);
        }
      })
      .catch(() => {
        if (active) setStyleStudioMeta(null);
      });
    return () => {
      active = false;
    };
  }, [targetSlug]);

  // Load public salon details, branches, bookable services, staff, and open slots for selectedDate + selectedBranchId
  useEffect(() => {
    if (!targetSlug) return;
    if (!isStandalone && isAuthenticated && !salonSlug) return;
    let active = true;
    setIsLoadingRemote(true);
    setRemoteError(null);
    RuvexiApi.getPublicSalon(targetSlug, selectedDate || undefined, selectedBranchId || undefined)
      .then((res) => {
        if (!active) return;
        if (res?.salon) setPublicSalon(res.salon);
        if (Array.isArray(res?.branches)) {
          setPublicBranches(res.branches);
          if (!selectedBranchId && res?.selectedBranchId) {
            setSelectedBranchId(res.selectedBranchId);
          }
        }
        if (Array.isArray(res?.services)) setPublicServices(res.services);
        if (Array.isArray(res?.staff)) setPublicStaff(res.staff);
        if (Array.isArray(res?.bookedSlots)) setBookedSlots(res.bookedSlots);
      })
      .catch((err) => {
        if (!active) return;
        setRemoteError(err?.message || "Studio booking page could not be found.");
      })
      .finally(() => {
        if (active) setIsLoadingRemote(false);
      });
    return () => {
      active = false;
    };
  }, [targetSlug, selectedDate, selectedBranchId, isStandalone, isAuthenticated, salonSlug]);

  const salon = publicSalon || ctxSalon;
  const services = publicSalon ? publicServices : ctxServices;
  const staff = publicSalon ? publicStaff : ctxStaff;

  const salonName = salon?.name || "Salon Studio";
  const salonBranch = salon?.branch || "";
  const salonCity = salon?.city || "";
  const salonAddress = salon?.address || "";
  const salonPhone = salon?.phone || "";
  const salonReviews = salon?.reviewCount || 0;
  const salonRating = salonReviews > 0 ? Number(salon?.rating || 0) : 0;
  const salonTiming = salon?.timing || "";
  const salonTagline = salon?.tagline || "";
  const heroStyle = resolveSalonBannerStyle(salon || {});
  const customLogo =
    salon?.logoUrl &&
    salon.logoUrl !== "/logo.png" &&
    salon.logoUrl !== "/images/ruvexi-logo.png"
      ? salon.logoUrl
      : null;

  const cleanPhoneDigits = salonPhone.replace(/\D/g, "");
  const waSalonDigits =
    cleanPhoneDigits.length === 10 ? `91${cleanPhoneDigits}` : cleanPhoneDigits;

  const mapsQueryUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${salonName} ${salonAddress} ${salonCity}`
  )}`;
  const whatsappSalonUrl = waSalonDigits
    ? `https://wa.me/${waSalonDigits}?text=${encodeURIComponent(
        `Hello ${salonName}, I would like to book an appointment.`
      )}`
    : undefined;

  const activeBookingSlug = salon?.slug || targetSlug || "studio";
  const giftWheelEnabled = Boolean(salon?.giftWheelEnabled);

  useEffect(() => {
    if (typeof window === "undefined" || !activeBookingSlug || !giftWheelEnabled) {
      setClaimedGiftOffer(null);
      return;
    }
    const saved = loadSavedCoupons(activeBookingSlug);
    const active = saved.find((c) => !isCouponExpired(c)) || null;
    setClaimedGiftOffer(active);
  }, [activeBookingSlug, giftWheelEnabled]);
  const publicBookingUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/book/${activeBookingSlug}`
      : `https://ruvexisolutions.com/book/${activeBookingSlug}`;

  const copyBookingLink = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(publicBookingUrl);
      setIsCopied(true);
      showToast?.("Booking link copied to clipboard!", "success");
      setTimeout(() => setIsCopied(false), 2500);
    }
  };

  const categories = useMemo(() => {
    const set = new Set<string>();
    services.forEach((s) => {
      if (s.category) set.add(s.category);
    });
    return ["all", ...Array.from(set)];
  }, [services]);

  const filteredServices = useMemo(() => {
    return services.filter((s) => {
      const matchCat =
        activeCategory === "all" || s.category?.toLowerCase() === activeCategory.toLowerCase();
      const matchSearch =
        searchQuery.trim() === "" ||
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.description && s.description.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchCat && matchSearch;
    });
  }, [services, activeCategory, searchQuery]);

  const selectedServiceObjs = useMemo(
    () => services.filter((s) => selectedServices.includes(s.id)),
    [services, selectedServices]
  );

  const totalPrice = useMemo(
    () => selectedServiceObjs.reduce((sum, s) => sum + (Number(s.price) || 0), 0),
    [selectedServiceObjs]
  );

  const giftOfferEval = useMemo(
    () =>
      giftWheelEnabled
        ? evaluateGiftOffer(claimedGiftOffer, totalPrice, selectedServices.length)
        : { qualified: false, expired: false, discountAmount: 0, hint: "", slot: null },
    [giftWheelEnabled, claimedGiftOffer, totalPrice, selectedServices.length]
  );

  const finalEstimateTotal = Math.max(0, totalPrice - giftOfferEval.discountAmount);

  const totalDuration = useMemo(
    () =>
      selectedServiceObjs.reduce(
        (sum, s) => sum + (Number(s.durationMinutes || s.duration || s.durationMin) || 45),
        0
      ),
    [selectedServiceObjs]
  );

  const toggleService = (id: string) => {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const availableDates = useMemo(() => {
    const list = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      list.push({
        iso: toLocalIsoDate(d),
        weekday: i === 0 ? "Today" : d.toLocaleDateString("en-US", { weekday: "short" }),
        dayNum: d.getDate(),
        month: d.toLocaleDateString("en-US", { month: "short" }),
      });
    }
    return list;
  }, []);

  const timeGroups = [
    {
      label: "Morning",
      slots: ["10:00 AM", "10:45 AM", "11:30 AM"],
    },
    {
      label: "Afternoon",
      slots: ["12:30 PM", "01:30 PM", "02:30 PM", "03:30 PM"],
    },
    {
      label: "Evening",
      slots: ["04:45 PM", "06:00 PM", "07:15 PM", "08:00 PM"],
    },
  ];

  const getSlotAvailability = (slotLabel: string) => {
    const now = new Date();
    const todayIso = toLocalIsoDate(now);
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    return evaluateBookingSlotAvailability({
      slotLabel,
      selectedDateIso: selectedDate,
      todayIso,
      nowMinutes,
      durationMinutes: totalDuration || 45,
      bookedSlots,
      chairLimit: Math.max(1, Number(salon?.chairs) || 6),
      selectedStaffId: selectedStaff,
      staff,
      salonTiming,
    });
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!clientName.trim()) {
      setFormError("Please enter your full name to reserve the appointment.");
      return;
    }
    if (!clientPhone.trim() || clientPhone.replace(/\D/g, "").length < 10) {
      setFormError("Please enter a valid 10-digit WhatsApp / mobile number.");
      return;
    }

    setIsSubmitting(true);
    try {
      const slugForBooking = salon?.slug || targetSlug;
      const effectiveGiftOffer = giftWheelEnabled ? claimedGiftOffer : null;
      const giftNote = formatGiftOfferNote(effectiveGiftOffer, giftOfferEval.qualified);
      const combinedNotes = [clientNotes.trim(), giftNote].filter(Boolean).join("\n");
      if (isStandalone || publicSalon) {
        if (!slugForBooking) {
          throw new Error("Please select a salon before confirming your appointment.");
        }
        const res = await RuvexiApi.createPublicBooking(slugForBooking, {
          ...(selectedBranchId ? { branchId: selectedBranchId } : {}),
          customerName: clientName.trim(),
          customerPhone: clientPhone.trim(),
          serviceIds: selectedServices,
          serviceId: selectedServices[0] || "",
          serviceName: selectedServiceObjs.map((s) => s.name).join(" + ") || "Salon Treatment",
          date: selectedDate,
          startTime: selectedTime || "11:00 AM",
          time: selectedTime || "11:00 AM",
          notes: combinedNotes,
          staffId: selectedStaff !== "any" ? selectedStaff : "any",
          staffName:
            selectedStaff !== "any"
              ? staff.find((s) => s.id === selectedStaff)?.name || "Senior Specialist"
              : "Any Available Specialist",
          price: finalEstimateTotal,
          durationMinutes: totalDuration,
          ...(effectiveGiftOffer && !giftOfferEval.expired ? { giftOffer: effectiveGiftOffer } : {}),
        });
        setBookingPassCode(res.bookingCode || `RX-${Math.floor(100000 + Math.random() * 900000)}`);
        if (isAuthenticated && refreshWorkspace) {
          refreshWorkspace();
        }
      } else {
        const created = await RuvexiApi.createAppointment({
          ...(selectedBranchId ? { branchId: selectedBranchId } : {}),
          customerName: clientName.trim(),
          customerPhone: clientPhone.trim(),
          serviceId: selectedServices[0] || "",
          serviceName: selectedServiceObjs.map((s) => s.name).join(" + ") || "Salon Treatment",
          date: selectedDate,
          startTime: selectedTime || "11:00 AM",
          time: selectedTime || "11:00 AM",
          notes: combinedNotes,
          staffId: selectedStaff !== "any" ? selectedStaff : "any",
          staffName:
            selectedStaff !== "any"
              ? staff.find((s) => s.id === selectedStaff)?.name || "Senior Specialist"
              : "Any Available Specialist",
          status: "Confirmed",
          price: finalEstimateTotal,
          durationMinutes: totalDuration,
        });
        setBookingPassCode(`RX-${String(created?.id || "").slice(-6).toUpperCase() || Math.floor(100000 + Math.random() * 900000)}`);
        refreshWorkspace?.();
      }
      setStep("confirmation");
    } catch (err: any) {
      setFormError(err?.message || "Could not complete booking. Please try another time slot or retry.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSelectedServices([]);
    setSelectedStaff("any");
    setSelectedTime("");
    setClientName("");
    setClientPhone("");
    setClientNotes("");
    setSelectedStylePreference(null);
    setFormError(null);
    setStep("services");
    setBookingPassCode("");
  };

  const selectedStylistLabel =
    selectedStaff === "any"
      ? "Any Available Specialist"
      : staff.find((s) => s.id === selectedStaff)?.name || "Specialist";

  return (
    <div className="w-full max-w-6xl mx-auto font-sans text-[#36251D] space-y-6 pb-20 lg:pb-8">
      {/* Top Share Bar when viewed inside Manager Console or by signed-in owner on /book */}
      {(!isStandalone || showOwnerShareBar) && Boolean(targetSlug) && (
        <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#36251D]/10 border border-[#36251D]/30 flex items-center justify-center text-[#36251D] shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-[#36251D] text-sm">Public Client Booking Page</h3>
                <span className="text-[10px] font-mono tracking-wider uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-800 border border-emerald-700/30">
                  Live Online
                </span>
              </div>
              <p className="text-xs text-[#9A8678] mt-0.5">
                Clients see your live theme banner, logo, treatments, and open chair slots here.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto">
            <button
              type="button"
              onClick={copyBookingLink}
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#E8D8C4] hover:bg-[#E4CFB7] text-[#36251D] border border-[#D9C8B3] transition-all cursor-pointer"
            >
              {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-[#756257]" />}
              {isCopied ? "Link Copied!" : "Copy Booking Link"}
            </button>
            <a
              href={`/book/${activeBookingSlug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] transition-all shadow-lg shadow-[#FACC15]/10"
            >
              <ExternalLink className="w-4 h-4" />
              Open Live Page
            </a>
          </div>
        </div>
      )}

      {/* Never list all salons when visiting /book without a specific salon slug */}
      {isStandalone && !targetSlug && <BookingLinkShowcasePreview />}

      {isStandalone && targetSlug && remoteError && !publicSalon && (
        <div className="bg-[#FBF8F2] border border-rose-500/30 rounded-3xl p-8 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
          <h2 className="text-lg font-bold text-[#36251D]">Booking Page Unavailable</h2>
          <p className="text-xs text-[#756257]">{remoteError}</p>
        </div>
      )}

      {!(isStandalone && (!targetSlug || (Boolean(remoteError) && !publicSalon))) && (
        <>
          {/* 1. DYNAMIC STUDIO HERO BANNER CARD */}
          <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl overflow-hidden shadow-2xl">
        {/* Salon Custom Banner Cover */}
        <div
          className="h-44 sm:h-52 w-full relative flex items-end p-6 sm:p-8"
          style={heroStyle}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-[#1D130E]/90 via-[#1D130E]/50 to-black/20" />

          <div className="relative z-10 w-full flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-center gap-4">
              {/* Salon Logo Avatar */}
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#FBF8F2] border-2 border-[#D9C8B3] shadow-2xl overflow-hidden flex items-center justify-center shrink-0">
                {customLogo ? (
                  <img src={customLogo} alt={salonName} className="w-full h-full object-cover" />
                ) : (
                  <span className="font-serif font-bold text-2xl sm:text-3xl text-[#36251D]">
                    {salonName.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider font-bold bg-[#F5ECE0] text-[#36251D] border border-[#D9C8B3]">
                    <BadgeCheck className="w-3 h-3" /> Verified Studio
                  </span>
                  {salonRating > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#36251D]/85 text-[#F5ECE0] border border-[#D9C8B3]/40">
                      <Star className="w-3 h-3 fill-[#FACC15] text-[#FACC15]" />
                      <span>{salonRating}</span>
                      {salonReviews > 0 && <span className="text-[#E8D8C4]">({salonReviews})</span>}
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#F5ECE0] tracking-tight">
                  {salonName}
                </h1>
                <p className="text-xs sm:text-sm text-[#E8D8C4] line-clamp-1">{salonTagline}</p>
              </div>
            </div>

            {/* Direct Concierge Contact Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {targetSlug && (
                <Link
                  href={`/book/${encodeURIComponent(targetSlug)}/consultation`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#36251D] hover:bg-[#4A3329] text-[#F5ECE0] border border-[#D9C8B3]/40 transition-all shadow-md"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Book a Consultation</span>
                </Link>
              )}
              {cleanPhoneDigits && (
                <a
                  href={`tel:${cleanPhoneDigits}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#E8D8C4]/90 hover:bg-[#E4CFB7] text-[#36251D] border border-[#D9C8B3] transition-all"
                >
                  <Phone className="w-3.5 h-3.5 text-[#36251D]" />
                  <span>Call</span>
                </a>
              )}
              {whatsappSalonUrl && (
                <a
                  href={whatsappSalonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#25D366] border border-[#25D366]/30 transition-all"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp Desk</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Studio Quick Metadata Strip */}
        <div className="px-6 sm:px-8 py-4 bg-[#FBF8F2] border-t border-[#D9C8B3] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-[#756257]">
            <MapPin className="w-4 h-4 text-[#36251D] shrink-0" />
            <div className="min-w-0">
              <span className="text-[#36251D] font-medium truncate block">
                {salonAddress}{salonCity ? `, ${salonCity}` : ""}
              </span>
              <a
                href={mapsQueryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-[#36251D] hover:underline inline-flex items-center gap-1"
              >
                <Navigation className="w-2.5 h-2.5" /> Directions
              </a>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-[#756257]">
            <Clock className="w-4 h-4 text-[#36251D] shrink-0" />
            <div>
              <span className="text-[#36251D] font-medium block">{salonTiming}</span>
              <span className="text-[11px] text-emerald-700 font-medium">Accepting online bookings</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-[#756257]">
            <Phone className="w-4 h-4 text-[#36251D] shrink-0" />
            <div>
              <span className="text-[#36251D] font-mono font-semibold block">
                {salonPhone || salonBranch}
              </span>
              <span className="text-[11px] text-[#9A8678]">Zero booking fees • Pay at studio</span>
            </div>
          </div>
        </div>
      </div>

      {/* 5-Slot Gift Wheel (shown exclusively on enabled salon) */}
      {giftWheelEnabled && step !== "confirmation" && (
        <GiftWheelOffer
          salonSlug={activeBookingSlug}
          salonName={salonName}
          subtotal={totalPrice}
          serviceCount={selectedServices.length}
          claimedOffer={claimedGiftOffer}
          onClaimOffer={(offer) => {
            setClaimedGiftOffer(offer);
            if (offer) {
              showToast?.(
                `Saved ${offer.code} (${offer.title}) — valid till ${formatCouponExpiryDate(offer)}`,
                "success"
              );
            }
          }}
        />
      )}

      {/* AI Style Studio Entry (only shown when enabled and salon is entitled) */}
      {step === "services" && styleStudioMeta?.enabled && activeBookingSlug && (
        <StyleStudioEntry
          onOpen={() => setIsStyleStudioOpen(true)}
          selectedStyleName={selectedStylePreference?.hairstyleName || null}
          tryOnAvailable={styleStudioMeta.tryOnAvailable}
          salonSlug={activeBookingSlug}
        />
      )}

      {styleStudioMeta?.enabled && activeBookingSlug && (
        <StyleStudioModal
          isOpen={isStyleStudioOpen}
          salonSlug={activeBookingSlug}
          tryOnAvailable={styleStudioMeta.tryOnAvailable}
          categories={styleStudioMeta.categories}
          retentionDisclosure={styleStudioMeta.providerRetentionDisclosure}
          onClose={() => setIsStyleStudioOpen(false)}
          onConfirmStyle={(choice) => {
            setSelectedStylePreference(choice);
            setClientNotes((prev) => mergeStyleStudioPreferenceNote(prev, choice));
            showToast?.(
              choice.shareWithStylist
                ? `Style preference saved: ${choice.hairstyleName}`
                : `Style selected (${choice.hairstyleName}); stylist sharing disabled`,
              "success"
            );
          }}
        />
      )}

      {/* 2. STEP PROGRESS INDICATOR */}
      {step !== "confirmation" && (
        <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-2 flex items-center justify-between gap-2 overflow-x-auto text-xs">
          {[
            { id: "services", num: 1, label: "Choose Treatments", disabled: false },
            {
              id: "datetime",
              num: 2,
              label: "Stylist, Date & Time",
              disabled: selectedServices.length === 0,
            },
            {
              id: "details",
              num: 3,
              label: "Guest Details",
              disabled: selectedServices.length === 0 || !selectedTime,
            },
          ].map((item) => {
            const isActive = step === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                onClick={() => setStep(item.id as any)}
                className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  isActive
                    ? "bg-[#36251D] text-[#F2E7D5] font-bold shadow-sm"
                    : "text-[#756257] hover:text-[#36251D] hover:bg-[#E8D8C4]"
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold ${
                    isActive ? "bg-[#F2E7D5] text-[#36251D]" : "bg-[#E8D8C4] border border-[#D9C8B3]"
                  }`}
                >
                  {item.num}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* 3. MAIN WORKSPACE: STEP CONTENT + STICKY APPOINTMENT SUMMARY */}
      {step === "confirmation" ? (
        <div className="max-w-xl mx-auto bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-6 sm:p-8 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-600/35 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#36251D] font-bold">
              Reservation Confirmed
            </span>
            <h2 className="text-2xl font-serif font-bold text-[#36251D]">
              We look forward to hosting you, {clientName}
            </h2>
            <p className="text-xs text-[#756257]">
              Your chair at <b className="text-[#36251D]">{salonName}</b> is reserved.
            </p>
          </div>

          {/* Booking Pass Card */}
          <div className="rounded-2xl bg-[#E8D8C4] border border-[#D9C8B3] p-5 text-left space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
              <div>
                <span className="text-[10px] font-mono uppercase text-[#9A8678] block">Salon</span>
                <span className="text-sm font-serif font-bold text-[#36251D]">{salonName}</span>
                <span className="text-[11px] text-[#756257] block">{salonAddress}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-mono uppercase text-[#36251D] block">Pass Code</span>
                <span className="text-sm font-mono font-bold text-[#36251D]">{bookingPassCode}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[10px] font-mono uppercase text-[#9A8678] block">Date &amp; Slot</span>
                <span className="font-semibold text-[#36251D]">{selectedDate} • {selectedTime}</span>
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase text-[#9A8678] block">Specialist</span>
                <span className="font-semibold text-[#36251D]">{selectedStylistLabel}</span>
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase text-[#9A8678] block">Treatments</span>
                <span className="font-semibold text-[#36251D]">
                  {selectedServiceObjs.map((s) => s.name).join(", ")}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase text-[#9A8678] block">Estimated Total</span>
                <span className="font-mono font-bold text-[#36251D]">
                  {formatCurrency(finalEstimateTotal)}
                  {giftWheelEnabled && claimedGiftOffer ? ` (${claimedGiftOffer.code})` : ""}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#D9C8B3] flex items-center justify-between text-xs">
              <a
                href={mapsQueryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#36251D] hover:underline font-medium"
              >
                <Navigation className="w-3.5 h-3.5" /> Directions
              </a>
              {cleanPhoneDigits && (
                <a
                  href={`tel:${cleanPhoneDigits}`}
                  className="inline-flex items-center gap-1.5 text-[#756257] hover:text-[#36251D]"
                >
                  <Phone className="w-3.5 h-3.5 text-[#36251D]" /> {salonPhone}
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            {waSalonDigits && (
              <a
                href={`https://wa.me/${waSalonDigits}?text=${encodeURIComponent(
                  `Hi ${salonName}, I just booked appointment ${bookingPassCode} for ${clientName} (${selectedServiceObjs.map((s) => s.name).join(", ")}) on ${selectedDate} at ${selectedTime}.${giftWheelEnabled && claimedGiftOffer ? ` Gift Wheel Offer: ${claimedGiftOffer.title} (${claimedGiftOffer.code}).` : ""}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-bold bg-[#25D366] hover:bg-[#20ba59] text-[#F2E7D5] transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                Send Confirmation to Salon WhatsApp
              </a>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="flex-1 px-5 py-3 rounded-xl text-xs font-semibold bg-[#E8D8C4] hover:bg-[#E4CFB7] text-[#36251D] border border-[#D9C8B3] transition-all cursor-pointer"
            >
              Book Another Visit
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT 8 COLS: STEP CONTENT */}
          <div className="lg:col-span-8 bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-5 sm:p-7 space-y-6 shadow-xl">
            {step === "services" && (
              <div className="space-y-5">
                {publicBranches.length > 1 && (
                  <div className="p-3.5 rounded-2xl bg-[#E8D8C4] border border-[#D9C8B3] space-y-2">
                    <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#756257] block">
                      Select Studio Branch
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {publicBranches.map((br) => {
                        const activeBr = (selectedBranchId || publicBranches[0]?.id) === br.id;
                        return (
                          <button
                            key={br.id}
                            type="button"
                            onClick={() => {
                              setSelectedBranchId(br.id);
                              setSelectedStaff("any");
                              setSelectedTime("");
                            }}
                            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                              activeBr
                                ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D]"
                                : "bg-[#FBF8F2] text-[#36251D] border-[#D9C8B3] hover:border-[#36251D]"
                            }`}
                          >
                            <div className="text-xs font-bold">{br.name}</div>
                            <div className={`text-[10px] mt-0.5 ${activeBr ? "text-[#E8D8C4]" : "text-[#9A8678]"}`}>
                              {br.city || salonCity} {br.chairs ? `• ${br.chairs} Chairs` : ""}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-serif font-bold text-[#36251D]">Select Services</h2>
                    <p className="text-xs text-[#9A8678]">Tap one or more treatments to add to your session</p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A8678]" />
                    <input
                      type="text"
                      placeholder="Search treatments..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-[#E8D8C4] border border-[#D9C8B3] focus:border-[#36251D] rounded-xl pl-9 pr-4 py-2 text-xs text-[#36251D] placeholder-[#9A8678] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Category Filter Pills */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                        activeCategory === cat
                          ? "bg-[#36251D] text-[#F2E7D5] font-bold"
                          : "bg-[#E8D8C4] text-[#756257] hover:text-[#36251D] border border-[#D9C8B3]"
                      }`}
                    >
                      {cat === "all" ? "All Treatments" : cat}
                    </button>
                  ))}
                </div>

                {/* Treatment Cards */}
                {filteredServices.length === 0 ? (
                  <div className="py-12 text-center bg-[#E8D8C4] border border-dashed border-[#D9C8B3] rounded-2xl space-y-2">
                    <Scissors className="w-8 h-8 text-[#9A8678] mx-auto" />
                    <p className="text-xs text-[#756257]">
                      {services.length === 0
                        ? "No services added to the studio catalog yet."
                        : "No services match your current filter."}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {filteredServices.map((svc) => {
                      const isSelected = selectedServices.includes(svc.id);
                      const dur = Number(svc.durationMinutes || svc.duration || svc.durationMin) || 45;
                      return (
                        <div
                          key={svc.id}
                          onClick={() => toggleService(svc.id)}
                          className={`group cursor-pointer rounded-2xl p-4 border transition-all flex flex-col justify-between gap-3 ${
                            isSelected
                              ? "bg-[#36251D]/10 border-[#36251D] shadow-md"
                              : "bg-[#E8D8C4] hover:bg-[#E4CFB7] border-[#D9C8B3] hover:border-[#36251D]/50"
                          }`}
                        >
                          <div className="space-y-2">
                            {svc.imageUrl && (
                              <div className="h-28 rounded-xl overflow-hidden border border-[#D9C8B3] bg-[#FBF8F2]">
                                <img
                                  src={svc.imageUrl}
                                  alt={svc.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              </div>
                            )}

                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="text-[10px] font-mono uppercase tracking-wider text-[#36251D]">
                                  {svc.category || "Treatment"}
                                </span>
                                <h3 className="text-sm font-bold text-[#36251D] leading-snug">
                                  {svc.name}
                                </h3>
                              </div>
                              <span className="text-sm font-mono font-bold text-[#36251D] shrink-0">
                                {formatCurrency(Number(svc.price) || 0)}
                              </span>
                            </div>

                            {svc.description && (
                              <p className="text-[11px] text-[#9A8678] line-clamp-2 leading-relaxed">
                                {svc.description}
                              </p>
                            )}
                          </div>

                          <div className="pt-2.5 border-t border-[#D9C8B3] flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-1 text-[#756257] font-mono text-[11px]">
                              <Clock className="w-3.5 h-3.5 text-[#36251D]" />
                              {dur} min
                            </span>

                            <span
                              className={`px-3 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 ${
                                isSelected
                                  ? "bg-[#36251D] text-[#F2E7D5]"
                                  : "bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3]"
                              }`}
                            >
                              {isSelected ? (
                                <>
                                  <Check className="w-3 h-3" /> Selected
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3 h-3" /> Add
                                </>
                              )}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {step === "datetime" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-serif font-bold text-[#36251D]">Pick Specialist, Date &amp; Time</h2>
                    <p className="text-xs text-[#9A8678]">Choose your preferred chair time slot</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep("services")}
                    className="text-xs text-[#756257] hover:text-[#36251D] underline cursor-pointer"
                  >
                    Edit Services
                  </button>
                </div>

                {/* Stylists */}
                <div className="space-y-2.5">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-[#756257] block">
                    1. Select Specialist
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedStaff("any")}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        selectedStaff === "any"
                          ? "bg-[#36251D]/10 border-[#36251D]"
                          : "bg-[#E8D8C4] border-[#D9C8B3] hover:border-[#3F3F46]"
                      }`}
                    >
                      <div className="w-8 h-8 rounded-full bg-[#36251D]/15 text-[#36251D] flex items-center justify-center mb-2">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <p className="text-xs font-bold text-[#36251D]">Any Specialist</p>
                      <p className="text-[10px] text-[#9A8678]">Fastest slot</p>
                    </button>

                    {staff.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setSelectedStaff(st.id);
                          setSelectedTime("");
                        }}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          selectedStaff === st.id
                            ? "bg-[#36251D]/10 border-[#36251D]"
                            : "bg-[#E8D8C4] border-[#D9C8B3] hover:border-[#36251D]/50"
                        }`}
                      >
                        <div className="w-8 h-8 rounded-full bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] flex items-center justify-center font-bold text-xs mb-2">
                          {st.name.charAt(0).toUpperCase()}
                        </div>
                        <p className="text-xs font-bold text-[#36251D] truncate">{st.name}</p>
                        <p className="text-[10px] text-[#9A8678] truncate">{st.role || "Stylist"}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dates */}
                <div className="space-y-2.5">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-[#756257] block">
                    2. Select Date
                  </label>
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {availableDates.map((item) => {
                      const isSelected = selectedDate === item.iso;
                      return (
                        <button
                          key={item.iso}
                          type="button"
                          onClick={() => {
                            setSelectedDate(item.iso);
                            setSelectedTime("");
                          }}
                          className={`p-2.5 rounded-xl border text-center transition-all flex flex-col items-center cursor-pointer ${
                            isSelected
                              ? "bg-[#36251D] text-[#F2E7D5] font-bold border-[#36251D]"
                              : "bg-[#E8D8C4] border-[#D9C8B3] hover:border-[#36251D]/50 text-[#756257]"
                          }`}
                        >
                          <span className="text-[10px] uppercase">{item.weekday}</span>
                          <span className="text-base font-bold font-mono">{item.dayNum}</span>
                          <span className="text-[10px]">{item.month}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Grouped Time Slots */}
                <div className="space-y-3">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-[#756257] block">
                    3. Select Time Slot
                  </label>
                  <div className="space-y-3">
                    {timeGroups.map((group) => (
                      <div key={group.label} className="space-y-1.5">
                        <span className="text-[10px] font-mono text-[#9A8678] uppercase">{group.label}</span>
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                          {group.slots.map((slot) => {
                            const isSelected = selectedTime === slot;
                            const slotState = getSlotAvailability(slot);
                            const taken = slotState.disabled;
                            const reasonTitle =
                              slotState.reason === "past"
                                ? "This time slot has already passed today"
                                : slotState.reason === "outside_hours"
                                  ? "Outside configured salon hours"
                                  : slotState.reason === "booked"
                                    ? "All matching chairs/stylists are booked"
                                    : undefined;
                            return (
                              <button
                                key={slot}
                                type="button"
                                disabled={taken}
                                title={reasonTitle}
                                onClick={() => setSelectedTime(slot)}
                                className={`py-2.5 px-2 rounded-xl text-xs font-mono font-semibold border transition-all ${
                                  taken
                                    ? "bg-[#E8D8C4]/50 border-[#D9C8B3] text-[#9A8678] line-through cursor-not-allowed"
                                    : isSelected
                                      ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D] font-bold cursor-pointer"
                                      : "bg-[#E8D8C4] border-[#D9C8B3] text-[#36251D] hover:border-[#36251D]/50 cursor-pointer"
                                }`}
                              >
                                {slot}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === "details" && (
              <form id="booking-guest-form" onSubmit={handleConfirmBooking} noValidate className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-serif font-bold text-[#36251D]">Your Contact Details</h2>
                    <p className="text-xs text-[#9A8678]">Used solely for your booking confirmation &amp; chair reminders</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep("datetime")}
                    className="text-xs text-[#756257] hover:text-[#36251D] underline cursor-pointer"
                  >
                    Change Slot
                  </button>
                </div>

                {formError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-800 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-mono text-[11px] uppercase text-[#756257] mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Priya Sharma"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full bg-[#E8D8C4] border border-[#D9C8B3] focus:border-[#36251D] rounded-xl px-3.5 py-2.5 text-[#36251D] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[11px] uppercase text-[#756257] mb-1">
                      WhatsApp / Mobile Number *
                    </label>
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      className="w-full bg-[#E8D8C4] border border-[#D9C8B3] focus:border-[#36251D] rounded-xl px-3.5 py-2.5 text-[#36251D] font-mono focus:outline-none"
                    />
                  </div>
                </div>

                <div className="text-xs">
                  <label className="block font-mono text-[11px] uppercase text-[#756257] mb-1">
                    Styling Notes or Requests (Optional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Allergies, preferred product brand, or look inspiration..."
                    value={clientNotes}
                    onChange={(e) => setClientNotes(e.target.value)}
                    className="w-full bg-[#E8D8C4] border border-[#D9C8B3] focus:border-[#36251D] rounded-xl px-3.5 py-2.5 text-[#36251D] focus:outline-none resize-none"
                  />
                </div>
              </form>
            )}
          </div>

          {/* RIGHT 4 COLS: STICKY BOOKING SUMMARY CARD */}
          <div className="lg:col-span-4 lg:sticky lg:top-6 bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
              <h3 className="font-serif font-bold text-base text-[#36251D]">Your Booking Summary</h3>
              <span className="text-xs font-mono text-[#36251D]">
                {selectedServices.length} item{selectedServices.length === 1 ? "" : "s"}
              </span>
            </div>

            {selectedServiceObjs.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#9A8678] border border-dashed border-[#D9C8B3] rounded-2xl">
                Select at least one treatment on the left to build your visit.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {selectedServiceObjs.map((svc) => (
                  <div
                    key={svc.id}
                    className="p-3 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#36251D] truncate">{svc.name}</div>
                      <div className="text-[10px] font-mono text-[#9A8678]">
                        {Number(svc.durationMinutes || svc.duration || 45)} min
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono font-bold text-[#36251D]">
                        {formatCurrency(Number(svc.price) || 0)}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleService(svc.id)}
                        className="p-1 text-[#9A8678] hover:text-rose-400 cursor-pointer"
                        title="Remove"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {selectedStylePreference?.shareWithStylist && (
              <div className="p-3 bg-[#E8D8C4] border border-[#36251D]/30 rounded-xl text-xs space-y-1">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider font-bold text-[#36251D]">
                  <Sparkles className="w-3 h-3" /> Style Studio Look Attached
                </span>
                <p className="font-semibold text-[#36251D]">{selectedStylePreference.hairstyleName}</p>
                {selectedStylePreference.hairColor &&
                  selectedStylePreference.hairColor !== "Keep my natural colour" && (
                    <p className="text-[11px] text-[#756257]">Colour: {selectedStylePreference.hairColor}</p>
                  )}
              </div>
            )}

            {/* Selected Slot Summary */}
            {(selectedDate || selectedTime) && selectedServices.length > 0 && (
              <div className="p-3 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-[#756257]">
                  <span className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[#36251D]" /> Stylist
                  </span>
                  <span className="text-[#36251D] font-medium truncate max-w-[150px]">
                    {selectedStylistLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#756257]">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#36251D]" /> Date &amp; Time
                  </span>
                  <span className="text-[#36251D] font-mono text-[11px]">
                    {selectedDate} {selectedTime ? `• ${selectedTime}` : "(Select slot)"}
                  </span>
                </div>
              </div>
            )}

            {/* Gift Wheel Coupon Notice */}
            {giftWheelEnabled && claimedGiftOffer && (
              <div
                className={`p-3 rounded-xl border text-xs space-y-1 ${
                  giftOfferEval.expired
                    ? "bg-rose-50 border-rose-200 text-[#9E3F35]"
                    : giftOfferEval.qualified
                      ? "bg-[#E6EEE7] border-[#526B55]/40 text-[#2E4231]"
                      : "bg-amber-50 border-amber-200 text-amber-900"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[11px]">{claimedGiftOffer.title}</span>
                  <span className="font-mono text-[10px] font-bold">{claimedGiftOffer.code}</span>
                </div>
                <p className="text-[10.5px] leading-snug">{giftOfferEval.hint}</p>
              </div>
            )}

            {/* Total */}
            <div className="pt-3 border-t border-[#D9C8B3] space-y-1.5">
              <div className="flex justify-between text-xs text-[#756257]">
                <span>Estimated Duration</span>
                <span className="font-mono">{totalDuration} mins</span>
              </div>
              {giftOfferEval.discountAmount > 0 && (
                <div className="flex justify-between text-xs text-[#526B55] font-semibold">
                  <span>Gift Wheel Discount</span>
                  <span className="font-mono">-{formatCurrency(giftOfferEval.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline">
                <span className="text-sm font-bold text-[#36251D]">Total Estimate</span>
                <span className="text-xl font-mono font-bold text-[#36251D]">{formatCurrency(finalEstimateTotal)}</span>
              </div>
            </div>

            {/* Primary Step Action */}
            {step === "services" && (
              <button
                type="button"
                disabled={selectedServices.length === 0}
                onClick={() => setStep("datetime")}
                className="w-full py-3.5 px-4 bg-[#36251D] hover:bg-[#241710] disabled:opacity-40 text-[#F2E7D5] font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Choose Date &amp; Time</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {step === "datetime" && (
              <button
                type="button"
                disabled={!selectedDate || !selectedTime}
                onClick={() => setStep("details")}
                className="w-full py-3.5 px-4 bg-[#36251D] hover:bg-[#241710] disabled:opacity-40 text-[#F2E7D5] font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer disabled:cursor-not-allowed"
              >
                <span>{selectedTime ? "Enter Guest Details" : "Select a Time Slot"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {step === "details" && (
              <button
                type="submit"
                form="booking-guest-form"
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 bg-[#36251D] hover:bg-[#241710] disabled:opacity-60 text-[#F2E7D5] font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Reserving Chair...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Confirm Reservation</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
