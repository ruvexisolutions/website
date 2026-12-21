"use client";

import React, { useEffect, useMemo, useState } from "react";
import { RuvexiApi } from "@/lib/api-client";
import {
  ArrowRight,
  Bookmark,
  Check,
  Clock,
  Copy,
  Gift,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

export type WheelAudience = "men" | "women";

export const COUPON_EXPIRY_DAYS = 15;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface GiftWheelSlot {
  id: string;
  label: string;
  sublabel: string;
  title: string;
  codePrefix: string;
  conditionText: string;
  minSpend?: number;
  minServices?: number;
  discountPercent?: number;
  flatDiscount?: number;
  fill: string;
  textColor: string;
  accentText: string;
}

export interface ClaimedGiftOffer {
  slotId: string;
  audience?: WheelAudience;
  code: string;
  title: string;
  conditionText: string;
  claimedAt: string;
  expiresAt?: string;
  status?: "active" | "expired" | "redeemed";
  redeemedAt?: string | null;
  savedToCrm?: boolean;
}

export const MEN_GIFT_SLOTS: GiftWheelSlot[] = [
  {
    id: "men-pct-15",
    label: "15% OFF",
    sublabel: "INSTANT GIFT",
    title: "15% Off Your Booking",
    codePrefix: "MGIFT15",
    conditionText: "Applies on today's grooming bill at the studio.",
    discountPercent: 15,
    fill: "#241710",
    textColor: "#F2E7D5",
    accentText: "#E4CFB7",
  },
  {
    id: "men-free-beard",
    label: "FREE BEARD",
    sublabel: "BONUS GIFT",
    title: "Free Beard Trim & Styling",
    codePrefix: "BEARD0",
    conditionText: "Complimentary with any Haircut booking.",
    minServices: 1,
    fill: "#E8D8C4",
    textColor: "#241710",
    accentText: "#756257",
  },
  {
    id: "men-flat-200",
    label: "₹200 OFF",
    sublabel: "FLAT SAVING",
    title: "Flat ₹200 Off",
    codePrefix: "MFLAT200",
    conditionText: "Unlocked on bookings of ₹999 or more.",
    minSpend: 999,
    flatDiscount: 200,
    fill: "#A97843",
    textColor: "#FFFDF9",
    accentText: "#F2E7D5",
  },
  {
    id: "men-free-wash",
    label: "FREE WASH",
    sublabel: "BONUS GIFT",
    title: "Free Scalp Massage & Wash",
    codePrefix: "MSCALP",
    conditionText: "Complimentary with any Haircut or grooming service.",
    minServices: 1,
    fill: "#FBF8F2",
    textColor: "#241710",
    accentText: "#A97843",
  },
  {
    id: "men-combo-20",
    label: "20% OFF",
    sublabel: "COMBO GIFT",
    title: "20% Off Combo (2+ Services)",
    codePrefix: "MCOMBO20",
    conditionText: "Add 2 or more services together to unlock 20% off.",
    minServices: 2,
    discountPercent: 20,
    fill: "#36251D",
    textColor: "#F2E7D5",
    accentText: "#E4CFB7",
  },
];

export const WOMEN_GIFT_SLOTS: GiftWheelSlot[] = [
  {
    id: "women-pct-15",
    label: "15% OFF",
    sublabel: "INSTANT GIFT",
    title: "15% Off Your Booking",
    codePrefix: "WGIFT15",
    conditionText: "Applies on today's salon bill at the studio.",
    discountPercent: 15,
    fill: "#241710",
    textColor: "#F2E7D5",
    accentText: "#E4CFB7",
  },
  {
    id: "women-free-spa",
    label: "FREE SPA",
    sublabel: "BONUS GIFT",
    title: "Free Express Hair Spa",
    codePrefix: "WSPA",
    conditionText: "Unlocked on bookings of ₹1,199 or more.",
    minSpend: 1199,
    fill: "#E8D8C4",
    textColor: "#241710",
    accentText: "#756257",
  },
  {
    id: "women-flat-300",
    label: "₹300 OFF",
    sublabel: "FLAT SAVING",
    title: "Flat ₹300 Off",
    codePrefix: "WFLAT300",
    conditionText: "Unlocked on bookings of ₹1,500 or more.",
    minSpend: 1500,
    flatDiscount: 300,
    fill: "#A97843",
    textColor: "#FFFDF9",
    accentText: "#F2E7D5",
  },
  {
    id: "women-free-blow",
    label: "FREE BLOW",
    sublabel: "BONUS GIFT",
    title: "Free Blowdry & Styling",
    codePrefix: "WBLOW",
    conditionText: "Complimentary with any Haircut or Hair Colour.",
    minServices: 1,
    fill: "#FBF8F2",
    textColor: "#241710",
    accentText: "#A97843",
  },
  {
    id: "women-combo-20",
    label: "20% OFF",
    sublabel: "COMBO GIFT",
    title: "20% Off Combo (2+ Services)",
    codePrefix: "WCOMBO20",
    conditionText: "Add 2 or more services together to unlock 20% off.",
    minServices: 2,
    discountPercent: 20,
    fill: "#36251D",
    textColor: "#F2E7D5",
    accentText: "#E4CFB7",
  },
];

export const ALL_GIFT_SLOTS: GiftWheelSlot[] = [
  ...MEN_GIFT_SLOTS,
  ...WOMEN_GIFT_SLOTS,
];

export function resolveCouponExpiryMs(offer: ClaimedGiftOffer): number {
  if (offer.expiresAt) {
    const parsed = Date.parse(offer.expiresAt);
    if (!Number.isNaN(parsed)) return parsed;
  }
  const claimed = Date.parse(offer.claimedAt);
  if (!Number.isNaN(claimed)) return claimed + COUPON_EXPIRY_DAYS * DAY_MS;
  return Date.now() + COUPON_EXPIRY_DAYS * DAY_MS;
}

export function isCouponExpired(offer: ClaimedGiftOffer | null, nowMs = Date.now()): boolean {
  if (!offer) return false;
  if (offer.status === "expired") return true;
  return nowMs >= resolveCouponExpiryMs(offer);
}

function isCouponUsable(offer: ClaimedGiftOffer | null, nowMs = Date.now()): boolean {
  if (!offer) return false;
  if (offer.status === "redeemed") return false;
  return !isCouponExpired(offer, nowMs);
}

export function couponDaysLeft(offer: ClaimedGiftOffer, nowMs = Date.now()): number {
  const diff = resolveCouponExpiryMs(offer) - nowMs;
  if (diff <= 0) return 0;
  return Math.max(1, Math.ceil(diff / DAY_MS));
}

export function formatCouponExpiryDate(offer: ClaimedGiftOffer): string {
  return new Date(resolveCouponExpiryMs(offer)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function evaluateGiftOffer(
  offer: ClaimedGiftOffer | null,
  subtotal: number,
  serviceCount: number,
  nowMs = Date.now()
): {
  qualified: boolean;
  expired: boolean;
  discountAmount: number;
  hint: string;
  slot: GiftWheelSlot | null;
} {
  if (!offer) {
    return { qualified: false, expired: false, discountAmount: 0, hint: "", slot: null };
  }
  const slot = ALL_GIFT_SLOTS.find((s) => s.id === offer.slotId) || null;
  if (!slot) {
    return { qualified: false, expired: false, discountAmount: 0, hint: "", slot: null };
  }
  if (isCouponExpired(offer, nowMs)) {
    return {
      qualified: false,
      expired: true,
      discountAmount: 0,
      hint: `Coupon expired on ${formatCouponExpiryDate(offer)}. Spin again for a fresh reward.`,
      slot,
    };
  }

  const expiryLabel = formatCouponExpiryDate(offer);
  if (slot.minServices && serviceCount < slot.minServices) {
    const needed = slot.minServices - serviceCount;
    return {
      qualified: false,
      expired: false,
      discountAmount: 0,
      hint: `Add ${needed} more service${needed === 1 ? "" : "s"} to unlock ${slot.title} (valid till ${expiryLabel}).`,
      slot,
    };
  }
  if (slot.minSpend && subtotal < slot.minSpend) {
    const diff = Math.ceil(slot.minSpend - subtotal);
    return {
      qualified: false,
      expired: false,
      discountAmount: 0,
      hint: `Add ₹${diff} more in services to unlock ${slot.title} (valid till ${expiryLabel}).`,
      slot,
    };
  }

  let discountAmount = 0;
  if (slot.discountPercent && subtotal > 0) {
    discountAmount = Math.round((subtotal * slot.discountPercent) / 100);
  } else if (slot.flatDiscount && subtotal > 0) {
    discountAmount = Math.min(subtotal, slot.flatDiscount);
  }

  return {
    qualified: true,
    expired: false,
    discountAmount,
    hint:
      discountAmount > 0
        ? `Offer unlocked — saving ₹${discountAmount} on estimate (valid till ${expiryLabel}).`
        : `Offer unlocked — show code ${offer.code} at studio (valid till ${expiryLabel}).`,
    slot,
  };
}

export function formatGiftOfferNote(
  offer: ClaimedGiftOffer | null,
  qualified: boolean
): string {
  if (!offer || isCouponExpired(offer)) return "";
  const status = qualified ? "ELIGIBLE" : offer.conditionText;
  const aud = offer.audience === "women" ? "Women" : offer.audience === "men" ? "Men" : "";
  const label = aud ? `Gift Wheel Offer (${aud})` : "Gift Wheel Offer";
  return `[${label}: ${offer.code} — ${offer.title} (${status}) · Valid till ${formatCouponExpiryDate(offer)}]`;
}

export function loadSavedCoupons(salonSlug: string): ClaimedGiftOffer[] {
  if (typeof window === "undefined" || !salonSlug) return [];
  const walletKey = `ruvexi_gift_coupons_${salonSlug}`;
  const legacyKey = `ruvexi_gift_wheel_${salonSlug}`;
  try {
    const rawWallet = localStorage.getItem(walletKey);
    if (rawWallet) {
      const parsed = JSON.parse(rawWallet);
      if (Array.isArray(parsed)) {
        return parsed.filter((c) => c && c.slotId && c.code);
      }
    }
    const rawLegacy = localStorage.getItem(legacyKey);
    if (rawLegacy) {
      const parsed = JSON.parse(rawLegacy);
      if (parsed && parsed.slotId && parsed.code) {
        const migrated: ClaimedGiftOffer = {
          ...parsed,
          expiresAt:
            parsed.expiresAt ||
            new Date(resolveCouponExpiryMs(parsed as ClaimedGiftOffer)).toISOString(),
        };
        localStorage.setItem(walletKey, JSON.stringify([migrated]));
        return [migrated];
      }
    }
  } catch {}
  return [];
}

function persistSavedCoupons(salonSlug: string, list: ClaimedGiftOffer[]): void {
  if (typeof window === "undefined" || !salonSlug) return;
  try {
    localStorage.setItem(`ruvexi_gift_coupons_${salonSlug}`, JSON.stringify(list));
  } catch {}
}

function makeCode(prefix: string): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${suffix}`;
}

function wedgePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const toRad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(toRad(startDeg));
  const y1 = cy + r * Math.sin(toRad(startDeg));
  const x2 = cx + r * Math.cos(toRad(endDeg));
  const y2 = cy + r * Math.sin(toRad(endDeg));
  return `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
}

interface GiftWheelOfferProps {
  salonSlug: string;
  salonName: string;
  subtotal: number;
  serviceCount: number;
  claimedOffer: ClaimedGiftOffer | null;
  onClaimOffer: (offer: ClaimedGiftOffer | null) => void;
}

export function GiftWheelOffer({
  salonSlug,
  salonName,
  subtotal,
  serviceCount,
  claimedOffer,
  onClaimOffer,
}: GiftWheelOfferProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [modalTab, setModalTab] = useState<"wheel" | "coupons">("wheel");
  const [audience, setAudience] = useState<WheelAudience>(claimedOffer?.audience || "women");
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [landedSlot, setLandedSlot] = useState<GiftWheelSlot | null>(null);
  const [latestCoupon, setLatestCoupon] = useState<ClaimedGiftOffer | null>(null);
  const [savedCoupons, setSavedCoupons] = useState<ClaimedGiftOffer[]>([]);
  const [copiedCode, setCopiedCode] = useState<string>("");
  const [claimPhone, setClaimPhone] = useState<string>("");
  const [claimName, setClaimName] = useState<string>("");
  const [claimBusy, setClaimBusy] = useState(false);
  const [claimMsg, setClaimMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [lookupPhone, setLookupPhone] = useState<string>("");
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupMsg, setLookupMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    setSavedCoupons(loadSavedCoupons(salonSlug));
  }, [salonSlug]);

  useEffect(() => {
    if (claimedOffer?.audience) {
      setAudience(claimedOffer.audience);
    }
  }, [claimedOffer?.audience]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSpinning) setIsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, isSpinning]);

  const hasActiveCoupon = savedCoupons.some((c) => isCouponUsable(c));
  const activeAudience: WheelAudience = audience;
  const activeSlots = activeAudience === "men" ? MEN_GIFT_SLOTS : WOMEN_GIFT_SLOTS;

  const evalState = useMemo(
    () => evaluateGiftOffer(claimedOffer, subtotal, serviceCount),
    [claimedOffer, subtotal, serviceCount]
  );

  const activeBannerCoupon =
    claimedOffer && isCouponUsable(claimedOffer)
      ? claimedOffer
      : savedCoupons.find((c) => isCouponUsable(c)) || null;

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(""), 2000);
    } catch {}
  };

  const spinWheel = () => {
    if (isSpinning || hasActiveCoupon) return;
    const targetIdx = Math.floor(Math.random() * activeSlots.length);
    const chosen = activeSlots[targetIdx];
    const extraSpins = 6 * 360;
    const jitter = (Math.random() - 0.5) * 18;
    const targetDeg = extraSpins + (360 - targetIdx * 72) + jitter;

    setLandedSlot(null);
    setLatestCoupon(null);
    setIsSpinning(true);
    setRotation((prev) => prev + targetDeg - (prev % 360));

    setTimeout(() => {
      const now = new Date();
      const expires = new Date(now.getTime() + COUPON_EXPIRY_DAYS * DAY_MS);
      const offer: ClaimedGiftOffer = {
        slotId: chosen.id,
        audience: activeAudience,
        code: makeCode(chosen.codePrefix),
        title: chosen.title,
        conditionText: chosen.conditionText,
        claimedAt: now.toISOString(),
        expiresAt: expires.toISOString(),
      };
      const updated = [offer, ...savedCoupons].slice(0, 10);
      setSavedCoupons(updated);
      persistSavedCoupons(salonSlug, updated);
      try {
        localStorage.setItem(`ruvexi_gift_wheel_${salonSlug}`, JSON.stringify(offer));
      } catch {}
      setIsSpinning(false);
      setLandedSlot(chosen);
      setLatestCoupon(offer);
      onClaimOffer(offer);
    }, 4600);
  };

  const handleApplyCoupon = (coupon: ClaimedGiftOffer) => {
    if (!isCouponUsable(coupon)) return;
    try {
      localStorage.setItem(`ruvexi_gift_wheel_${salonSlug}`, JSON.stringify(coupon));
    } catch {}
    onClaimOffer(coupon);
    setIsOpen(false);
  };

  const handleSaveToCrm = async (coupon: ClaimedGiftOffer) => {
    const digits = claimPhone.replace(/\D/g, "");
    if (digits.length < 10) {
      setClaimMsg({ type: "err", text: "Enter a valid 10-digit mobile number to save to CRM." });
      return;
    }
    setClaimBusy(true);
    setClaimMsg(null);
    try {
      const res = await RuvexiApi.claimPublicCoupon(salonSlug, {
        customerPhone: claimPhone.trim(),
        customerName: claimName.trim() || undefined,
        offer: coupon,
      });
      const srv = res?.coupon;
      const merged: ClaimedGiftOffer = {
        ...coupon,
        code: srv?.code || coupon.code,
        slotId: srv?.slotId || coupon.slotId,
        audience: srv?.audience === "men" ? "men" : srv?.audience === "women" ? "women" : coupon.audience,
        title: srv?.title || coupon.title,
        conditionText: srv?.conditionText || coupon.conditionText,
        claimedAt: srv?.claimedAt || coupon.claimedAt,
        expiresAt: srv?.expiresAt || coupon.expiresAt,
        status: srv?.status || "active",
        redeemedAt: srv?.redeemedAt || null,
        savedToCrm: true,
      };
      const updated = savedCoupons.map((c) => (c.code === coupon.code ? merged : c));
      if (!updated.some((c) => c.code === merged.code)) updated.unshift(merged);
      setSavedCoupons(updated);
      persistSavedCoupons(salonSlug, updated);
      if (latestCoupon?.code === coupon.code) setLatestCoupon(merged);
      if (claimedOffer?.code === coupon.code) onClaimOffer(merged);
      setClaimMsg({
        type: "ok",
        text: `Saved ${merged.code} to your salon account (valid 15 days).`,
      });
    } catch (err: any) {
      setClaimMsg({ type: "err", text: err?.message || "Could not save coupon to CRM." });
    } finally {
      setClaimBusy(false);
    }
  };

  const handleLookupCoupons = async () => {
    const digits = lookupPhone.replace(/\D/g, "");
    if (digits.length < 10) {
      setLookupMsg({ type: "err", text: "Enter a valid 10-digit mobile number." });
      return;
    }
    setLookupBusy(true);
    setLookupMsg(null);
    try {
      const res = await RuvexiApi.lookupPublicCoupons(salonSlug, lookupPhone.trim());
      const rows = Array.isArray(res?.coupons) ? res.coupons : [];
      const fromServer: ClaimedGiftOffer[] = rows.map((srv: any) => ({
        slotId: srv.slotId || "",
        audience: srv.audience === "men" ? "men" : "women",
        code: srv.code,
        title: srv.title || "Salon Gift Coupon",
        conditionText: srv.conditionText || "",
        claimedAt: srv.claimedAt || new Date().toISOString(),
        expiresAt: srv.expiresAt || undefined,
        status: srv.status || "active",
        redeemedAt: srv.redeemedAt || null,
        savedToCrm: true,
      }));
      const byCode = new Map<string, ClaimedGiftOffer>();
      for (const local of savedCoupons) byCode.set(local.code, local);
      for (const srv of fromServer) byCode.set(srv.code, srv);
      const merged = Array.from(byCode.values()).slice(0, 20);
      setSavedCoupons(merged);
      persistSavedCoupons(salonSlug, merged);
      if (claimedOffer) {
        const updatedActive = byCode.get(claimedOffer.code);
        if (updatedActive && !isCouponUsable(updatedActive)) {
          onClaimOffer(merged.find((c) => isCouponUsable(c)) || null);
        }
      }
      setLookupMsg({
        type: "ok",
        text:
          fromServer.length === 0
            ? "No saved coupons found for that number yet."
            : `Loaded ${fromServer.length} coupon${fromServer.length === 1 ? "" : "s"} (${res.activeCoupons?.length || 0} active, ${res.expiredCoupons?.length || 0} expired).`,
      });
    } catch (err: any) {
      setLookupMsg({ type: "err", text: err?.message || "Could not look up coupons." });
    } finally {
      setLookupBusy(false);
    }
  };

  const handleRemoveCoupon = (code: string) => {
    const next = savedCoupons.filter((c) => c.code !== code);
    setSavedCoupons(next);
    persistSavedCoupons(salonSlug, next);
    if (claimedOffer?.code === code) {
      const replacement = next.find((c) => isCouponUsable(c)) || null;
      try {
        if (replacement) {
          localStorage.setItem(`ruvexi_gift_wheel_${salonSlug}`, JSON.stringify(replacement));
        } else {
          localStorage.removeItem(`ruvexi_gift_wheel_${salonSlug}`);
        }
      } catch {}
      onClaimOffer(replacement);
    }
  };

  const displayCoupon = latestCoupon || activeBannerCoupon;
  const displaySlot =
    landedSlot ||
    (displayCoupon ? ALL_GIFT_SLOTS.find((s) => s.id === displayCoupon.slotId) || null : null);

  return (
    <>
      {/* Compact trigger banner */}
      <div className="rounded-2xl border border-[#A97843]/45 bg-gradient-to-r from-[#241710] via-[#36251D] to-[#4A3224] text-[#F2E7D5] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-lg">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#A97843] text-[#FFFDF9] flex items-center justify-center shrink-0 shadow-md">
            <Gift className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-serif font-bold text-base text-[#F2E7D5]">
                {activeBannerCoupon
                  ? `Saved Coupon: ${activeBannerCoupon.title}`
                  : "Spin the 5-Slot Gift Wheel"}
              </h3>
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#A97843]/25 text-[#E4CFB7] border border-[#A97843]/50 font-bold">
                {activeBannerCoupon ? activeBannerCoupon.code : "15-Day Validity"}
              </span>
              {activeBannerCoupon && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#526B55]/35 text-[#E6EEE7] border border-[#526B55]/60 inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {couponDaysLeft(activeBannerCoupon)}d left
                </span>
              )}
            </div>
            <p className="text-xs text-[#E4CFB7] mt-0.5 leading-relaxed">
              {activeBannerCoupon
                ? evalState.hint ||
                  `Keep & redeem code ${activeBannerCoupon.code} till ${formatCouponExpiryDate(activeBannerCoupon)}.`
                : `Pick Men or Women to win a coupon valid for ${COUPON_EXPIRY_DAYS} days at ${salonName}.`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {savedCoupons.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setModalTab("coupons");
                setIsOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#36251D] hover:bg-[#4A3329] text-[#F2E7D5] border border-[#A97843]/50 cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5 text-[#E4CFB7]" />
              <span>My Coupons ({savedCoupons.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setModalTab("wheel");
              setIsOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-[#F2E7D5] hover:bg-[#FFFDF9] text-[#241710] transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#A97843]" />
            <span>{activeBannerCoupon ? "View Offer" : "Spin & Win"}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1D130E]/75 backdrop-blur-sm overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="5-slot salon gift wheel"
          onClick={() => {
            if (!isSpinning) setIsOpen(false);
          }}
        >
          <div
            className="w-full max-w-3xl bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl shadow-2xl overflow-hidden text-[#36251D] my-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-[#241710] text-[#F2E7D5] px-6 py-4 border-b-2 border-[#A97843] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Gift className="w-5 h-5 text-[#E4CFB7]" />
                <div>
                  <h2 className="font-serif font-bold text-lg leading-tight">
                    {salonName} · Gift Wheel &amp; Coupons
                  </h2>
                  <p className="text-[11px] text-[#E4CFB7]">
                    Coupons are saved automatically and expire after {COUPON_EXPIRY_DAYS} days
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSpinning}
                onClick={() => setIsOpen(false)}
                aria-label="Close gift wheel"
                className="p-1.5 rounded-lg text-[#E4CFB7] hover:bg-[#36251D] disabled:opacity-40 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tab Switch */}
            <div className="px-5 sm:px-7 pt-4 flex items-center justify-between flex-wrap gap-3">
              <div className="inline-flex p-1 rounded-2xl bg-[#E8D8C4] border border-[#D9C8B3]">
                <button
                  type="button"
                  disabled={isSpinning}
                  onClick={() => setModalTab("wheel")}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    modalTab === "wheel" ? "bg-[#241710] text-[#F2E7D5]" : "text-[#756257]"
                  }`}
                >
                  Gift Wheel
                </button>
                <button
                  type="button"
                  disabled={isSpinning}
                  onClick={() => setModalTab("coupons")}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
                    modalTab === "coupons" ? "bg-[#241710] text-[#F2E7D5]" : "text-[#756257]"
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>My Coupons ({savedCoupons.length})</span>
                </button>
              </div>

              {modalTab === "wheel" && (
                <div className="inline-flex p-1 rounded-2xl bg-[#E8D8C4] border border-[#D9C8B3]">
                  {(
                    [
                      ["women", "Women's Wheel"],
                      ["men", "Men's Wheel"],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      disabled={isSpinning || hasActiveCoupon}
                      onClick={() => setAudience(val)}
                      className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:cursor-default ${
                        activeAudience === val
                          ? "bg-[#36251D] text-[#F2E7D5] shadow-sm"
                          : "text-[#756257] hover:text-[#241710]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {modalTab === "coupons" ? (
              <div className="p-5 sm:p-7 space-y-3">
                {/* Lookup saved coupons from Customer CRM */}
                <div className="p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#D9C8B3] space-y-2">
                  <div className="text-[11px] font-mono uppercase tracking-wider font-bold text-[#756257]">
                    Find My Saved Coupons
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="tel"
                      value={lookupPhone}
                      onChange={(e) => setLookupPhone(e.target.value)}
                      placeholder="10-digit WhatsApp / mobile number"
                      className="flex-1 px-3 py-2 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3] text-xs text-[#241710] placeholder:text-[#9A8678] focus:outline-none focus:border-[#A97843]"
                    />
                    <button
                      type="button"
                      disabled={lookupBusy}
                      onClick={() => void handleLookupCoupons()}
                      className="px-4 py-2 rounded-xl bg-[#36251D] hover:bg-[#241710] disabled:opacity-50 text-[#F2E7D5] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Search className="w-3.5 h-3.5" />
                      {lookupBusy ? "Checking..." : "Find Coupons"}
                    </button>
                  </div>
                  {lookupMsg && (
                    <div
                      className={`text-[11px] ${
                        lookupMsg.type === "ok" ? "text-[#526B55]" : "text-[#9E3F35]"
                      }`}
                    >
                      {lookupMsg.text}
                    </div>
                  )}
                </div>

                {savedCoupons.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#756257] border border-dashed border-[#D9C8B3] rounded-2xl space-y-2">
                    <Gift className="w-7 h-7 text-[#A97843] mx-auto" />
                    <p>No saved coupons yet. Spin the wheel or look up your mobile number above!</p>
                  </div>
                ) : (
                  savedCoupons.map((c) => {
                    const isRedeemed = c.status === "redeemed";
                    const expired = !isRedeemed && isCouponExpired(c);
                    const usable = !isRedeemed && !expired;
                    const days = couponDaysLeft(c);
                    const isApplied = claimedOffer?.code === c.code && usable;
                    return (
                      <div
                        key={c.code}
                        className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          !usable
                            ? "bg-[#E8D8C4]/40 border-[#D9C8B3] opacity-75"
                            : isApplied
                              ? "bg-[#E6EEE7] border-[#526B55]/50"
                              : "bg-[#FFFDF9] border-[#D9C8B3]"
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-[#241710] text-[#F2E7D5]">
                              {c.code}
                            </span>
                            {c.audience && (
                              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-[#E8D8C4] text-[#36251D] font-bold">
                                {c.audience === "men" ? "Men" : "Women"}
                              </span>
                            )}
                            {c.savedToCrm && (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#E6EEE7] text-[#526B55] border border-[#526B55]/30 font-bold">
                                Saved in CRM
                              </span>
                            )}
                            <span
                              className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-1 ${
                                isRedeemed
                                  ? "bg-[#E8D8C4] text-[#756257]"
                                  : expired
                                    ? "bg-rose-100 text-[#9E3F35]"
                                    : "bg-[#E6EEE7] text-[#526B55]"
                              }`}
                            >
                              <Clock className="w-3 h-3" />
                              {isRedeemed
                                ? "Redeemed"
                                : expired
                                  ? `Expired ${formatCouponExpiryDate(c)}`
                                  : `${days} day${days === 1 ? "" : "s"} left · Till ${formatCouponExpiryDate(c)}`}
                            </span>
                          </div>
                          <div className="font-serif font-bold text-base text-[#241710]">
                            {c.title}
                          </div>
                          <div className="text-[11px] text-[#756257]">{c.conditionText}</div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void copyCode(c.code)}
                            className="px-3 py-2 rounded-xl bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#241710] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedCode === c.code ? <Check className="w-3.5 h-3.5 text-[#526B55]" /> : <Copy className="w-3.5 h-3.5" />}
                            {copiedCode === c.code ? "Copied" : "Copy"}
                          </button>
                          {usable && !isApplied && (
                            <button
                              type="button"
                              onClick={() => handleApplyCoupon(c)}
                              className="px-3.5 py-2 rounded-xl bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] text-[11px] font-bold cursor-pointer"
                            >
                              Apply
                            </button>
                          )}
                          {isApplied && (
                            <span className="px-3 py-2 rounded-xl bg-[#526B55] text-[#FFFDF9] text-[11px] font-bold">
                              Applied
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveCoupon(c.code)}
                            aria-label={`Remove coupon ${c.code}`}
                            className="p-2 rounded-xl text-[#9A8678] hover:text-[#9E3F35] hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                {/* Wheel Column */}
                <div className="md:col-span-7 flex flex-col items-center">
                  <div className="relative w-[290px] h-[290px] sm:w-[320px] sm:h-[320px] flex items-center justify-center">
                    <div
                      className="absolute -top-2 z-20 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[22px] border-l-transparent border-r-transparent border-t-[#A97843] drop-shadow-md"
                      aria-hidden="true"
                    />
                    <div className="w-full h-full rounded-full p-2.5 bg-gradient-to-br from-[#A97843] via-[#E4CFB7] to-[#7D5B3B] shadow-2xl">
                      <div
                        className="w-full h-full rounded-full overflow-hidden relative"
                        style={{
                          transform: `rotate(${rotation}deg)`,
                          transition: isSpinning
                            ? "transform 4.6s cubic-bezier(0.16, 1, 0.3, 1)"
                            : "none",
                        }}
                      >
                        <svg viewBox="0 0 300 300" className="w-full h-full block">
                          {activeSlots.map((slot, i) => {
                            const startDeg = i * 72 - 36;
                            return (
                              <g key={slot.id}>
                                <path
                                  d={wedgePath(150, 150, 149, startDeg, startDeg + 72)}
                                  fill={slot.fill}
                                  stroke="#D9C8B3"
                                  strokeWidth="1.5"
                                />
                                <g transform={`translate(150,150) rotate(${i * 72})`}>
                                  <text
                                    x="0"
                                    y="-96"
                                    textAnchor="middle"
                                    fill={slot.textColor}
                                    fontSize="13.5"
                                    fontWeight="800"
                                    fontFamily="Georgia, serif"
                                  >
                                    {slot.label}
                                  </text>
                                  <text
                                    x="0"
                                    y="-78"
                                    textAnchor="middle"
                                    fill={slot.accentText}
                                    fontSize="7.4"
                                    fontWeight="700"
                                    letterSpacing="0.9"
                                    fontFamily="monospace"
                                  >
                                    {slot.sublabel}
                                  </text>
                                </g>
                              </g>
                            );
                          })}
                          {activeSlots.map((slot, i) => {
                            const angle = ((i * 72 - 36 - 90) * Math.PI) / 180;
                            const px = 150 + 140 * Math.cos(angle);
                            const py = 150 + 140 * Math.sin(angle);
                            return (
                              <circle
                                key={`peg-${slot.id}`}
                                cx={px}
                                cy={py}
                                r="4"
                                fill="#FFFDF9"
                                stroke="#A97843"
                                strokeWidth="1.5"
                              />
                            );
                          })}
                        </svg>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isSpinning || hasActiveCoupon}
                      onClick={spinWheel}
                      className="absolute z-10 w-20 h-20 rounded-full bg-[#241710] hover:bg-[#36251D] disabled:bg-[#36251D] text-[#F2E7D5] border-4 border-[#E4CFB7] shadow-xl flex flex-col items-center justify-center text-[10px] font-mono font-bold uppercase tracking-wider transition-transform active:scale-95 cursor-pointer disabled:cursor-default"
                    >
                      {isSpinning ? (
                        <RefreshCw className="w-5 h-5 animate-spin text-[#E4CFB7]" />
                      ) : hasActiveCoupon ? (
                        <>
                          <Check className="w-5 h-5 text-[#E4CFB7]" />
                          <span>Saved</span>
                        </>
                      ) : (
                        <>
                          <Gift className="w-4 h-4 text-[#A97843] mb-0.5" />
                          <span>Spin</span>
                        </>
                      )}
                    </button>
                  </div>

                  {!hasActiveCoupon && (
                    <button
                      type="button"
                      disabled={isSpinning}
                      onClick={spinWheel}
                      className="mt-5 px-7 py-3 rounded-xl bg-[#36251D] hover:bg-[#241710] disabled:opacity-50 text-[#F2E7D5] text-xs font-bold uppercase tracking-wider shadow-lg inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-[#E4CFB7]" />
                      <span>
                        {isSpinning
                          ? "Spinning..."
                          : `Spin ${activeAudience === "men" ? "Men's" : "Women's"} Wheel`}
                      </span>
                    </button>
                  )}
                </div>

                {/* Right Column */}
                <div className="md:col-span-5 space-y-4">
                  {displayCoupon && displaySlot ? (
                    <div className="space-y-3">
                      <div className="p-5 rounded-2xl bg-[#E6EEE7] border border-[#526B55]/40 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-[#526B55]">
                            Saved to My Coupons
                          </span>
                          <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded bg-[#241710] text-[#F2E7D5]">
                            {displayCoupon.code}
                          </span>
                        </div>
                        <h3 className="font-serif font-bold text-xl text-[#241710]">
                          {displaySlot.title}
                        </h3>
                        <p className="text-xs text-[#36251D]/85 leading-relaxed">
                          {displaySlot.conditionText}
                        </p>
                        <div className="text-[11px] font-mono text-[#526B55] font-bold flex items-center gap-1.5 pt-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            Valid for {couponDaysLeft(displayCoupon)} days (expires{" "}
                            {formatCouponExpiryDate(displayCoupon)})
                          </span>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void copyCode(displayCoupon.code)}
                          className="flex-1 py-2.5 px-3 rounded-xl bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#241710] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {copiedCode === displayCoupon.code ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#526B55]" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" /> Keep Code
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setModalTab("coupons")}
                          className="flex-1 py-2.5 px-3 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-[#241710] text-xs font-bold cursor-pointer"
                        >
                          My Coupons ({savedCoupons.length})
                        </button>
                      </div>

                      {/* Optional: persist directly into Customer CRM */}
                      {displayCoupon.savedToCrm ? (
                        <div className="px-3.5 py-2.5 rounded-xl bg-[#E6EEE7] border border-[#526B55]/35 text-[11px] text-[#526B55] font-semibold flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>Saved to your salon account (CRM) for {COUPON_EXPIRY_DAYS} days.</span>
                        </div>
                      ) : (
                        <div className="p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#D9C8B3] space-y-2">
                          <div className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#756257]">
                            Save Coupon to Your Number (Optional)
                          </div>
                          <input
                            type="text"
                            value={claimName}
                            onChange={(e) => setClaimName(e.target.value)}
                            placeholder="Your name (optional)"
                            className="w-full px-3 py-2 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3] text-xs text-[#241710] placeholder:text-[#9A8678] focus:outline-none focus:border-[#A97843]"
                          />
                          <div className="flex gap-2">
                            <input
                              type="tel"
                              value={claimPhone}
                              onChange={(e) => setClaimPhone(e.target.value)}
                              placeholder="10-digit WhatsApp / mobile"
                              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3] text-xs text-[#241710] placeholder:text-[#9A8678] focus:outline-none focus:border-[#A97843]"
                            />
                            <button
                              type="button"
                              disabled={claimBusy}
                              onClick={() => void handleSaveToCrm(displayCoupon)}
                              className="px-3.5 py-2 rounded-xl bg-[#36251D] hover:bg-[#241710] disabled:opacity-50 text-[#F2E7D5] text-xs font-bold shrink-0 cursor-pointer"
                            >
                              {claimBusy ? "Saving..." : "Save"}
                            </button>
                          </div>
                          {claimMsg && (
                            <div
                              className={`text-[11px] ${
                                claimMsg.type === "ok" ? "text-[#526B55]" : "text-[#9E3F35]"
                              }`}
                            >
                              {claimMsg.text}
                            </div>
                          )}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setIsOpen(false)}
                        className="w-full py-3 rounded-xl bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] text-xs font-bold uppercase tracking-wider cursor-pointer"
                      >
                        Continue Booking with Coupon
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-mono uppercase tracking-wider font-bold text-[#756257]">
                        {activeAudience === "men" ? "Men's 5 Rewards" : "Women's 5 Rewards"}
                      </h4>
                      {activeSlots.map((slot) => (
                        <div
                          key={slot.id}
                          className="p-3 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-[#241710] truncate">
                              {slot.title}
                            </div>
                            <div className="text-[10px] text-[#756257] truncate">
                              {slot.conditionText}
                            </div>
                          </div>
                          <span className="text-[9px] font-mono uppercase font-bold px-2 py-0.5 rounded-full shrink-0 bg-[#241710] text-[#F2E7D5]">
                            {slot.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <p className="text-[10px] text-[#9A8678] leading-relaxed">
                    Save your coupon to your mobile number to keep it in the salon&apos;s Customer CRM (valid {COUPON_EXPIRY_DAYS} days). Booking with an applied coupon also saves it automatically.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
