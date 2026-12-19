"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { RuvexiApi } from "@/lib/api-client";
import { useRuvexi, Customer } from "@/lib/ruvexi-context";
import { getRoleConfig } from "@/lib/role-permissions";
import { formatCurrency } from "@/lib/utils";
import {
  Award,
  CheckCircle2,
  Copy,
  Check,
  Crown,
  Gift,
  Plus,
  Minus,
  QrCode,
  RefreshCw,
  Send,
  Sparkles,
  XCircle,
} from "lucide-react";

interface LoyaltyCardWidgetProps {
  customer: Customer;
  onUpdated?: () => void;
}

export function LoyaltyCardWidget({ customer, onUpdated }: LoyaltyCardWidgetProps) {
  const {
    user,
    salon,
    membershipPlans,
    loyaltyConfig,
    showToast,
    refreshWorkspace,
  } = useRuvexi();

  const isManager = getRoleConfig(user?.role).capabilities.canEditSalonSettings;
  const canBill = getRoleConfig(user?.role).capabilities.canCreateBilling;

  const [cardData, setCardData] = useState<any>(null);
  const [qrUrl, setQrUrl] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Enroll modal state
  const [showEnrollModal, setShowEnrollModal] = useState<boolean>(false);
  const [selectedPlanId, setSelectedPlanId] = useState<string>("");
  const [enrollPayMethod, setEnrollPayMethod] = useState<"UPI" | "CASH" | "CARD">("UPI");
  const [isEnrolling, setIsEnrolling] = useState<boolean>(false);

  // Adjust points/stamps modal state
  const [showAdjustModal, setShowAdjustModal] = useState<boolean>(false);
  const [adjPoints, setAdjPoints] = useState<string>("50");
  const [adjStamps, setAdjStamps] = useState<string>("0");
  const [adjReason, setAdjReason] = useState<string>("Manager bonus reward");
  const [isAdjusting, setIsAdjusting] = useState<boolean>(false);

  const loadCard = async () => {
    setLoading(true);
    try {
      const res = await RuvexiApi.getCustomerLoyaltyCard(customer.id);
      setCardData(res);
      if (res?.qrPayload) {
        const dataUrl = await QRCode.toDataURL(res.qrPayload, {
          width: 180,
          margin: 1,
          color: { dark: "#36251D", light: "#FFFDF9" },
        });
        setQrUrl(dataUrl);
      }
    } catch {
      setCardData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await RuvexiApi.getCustomerLoyaltyCard(customer.id);
        if (cancelled) return;
        setCardData(res);
        if (res?.qrPayload) {
          const dataUrl = await QRCode.toDataURL(res.qrPayload, {
            width: 180,
            margin: 1,
            color: { dark: "#36251D", light: "#FFFDF9" },
          });
          if (!cancelled) setQrUrl(dataUrl);
        }
      } catch {
        if (!cancelled) setCardData(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [customer.id]);

  useEffect(() => {
    if (membershipPlans.length > 0 && !selectedPlanId) {
      setSelectedPlanId(membershipPlans[0].id);
    }
  }, [membershipPlans, selectedPlanId]);

  const cardNumber = cardData?.cardNumber || customer.loyaltyCardNumber || "RVX-LOYALTY";
  const points = cardData?.pointsBalance ?? customer.loyaltyPoints ?? 0;
  const stamps = cardData?.stampsCount ?? customer.loyaltyStamps ?? 0;
  const cfg = cardData?.config || loyaltyConfig || {};
  const stampTarget = Math.max(1, Number(cfg.stampTarget || 10));
  const stampsInCycle = stamps % stampTarget;
  const rewardsAvailable = Math.floor(stamps / stampTarget);
  const pointValueInr = Number(cfg.pointValueInr || 1);
  const activeMem = cardData?.activeMembership || null;
  const txns: any[] = Array.isArray(cardData?.transactions) ? cardData.transactions : [];

  const shareUrl =
    typeof window !== "undefined" && salon.slug
      ? `${window.location.origin}/book/${salon.slug}/card?code=${encodeURIComponent(cardNumber)}`
      : "";

  const handleCopyShareLink = () => {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    showToast("Digital Loyalty Card link copied!");
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleWhatsAppCard = () => {
    const cleanPhone = (customer.phone || "").replace(/\D/g, "");
    const phoneParam = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const text = encodeURIComponent(
      `✨ *${salon.name} — Digital Loyalty Card*\n\nHi ${customer.name}!\nCard #: *${cardNumber}*\nTier: *${customer.vipTier || "Standard"}*\nPoints Balance: *${points} pts* (${formatCurrency(points * pointValueInr)} value)\nVisit Stamps: *${stampsInCycle}/${stampTarget}*\n\nView your live card anytime:\n${shareUrl}`
    );
    window.open(
      phoneParam ? `https://wa.me/${phoneParam}?text=${text}` : `https://wa.me/?text=${text}`,
      "_blank"
    );
  };

  const handleRedeemStampReward = async () => {
    try {
      await RuvexiApi.redeemLoyaltyStamp(customer.id, cfg.stampRewardTitle || "Stamp Reward");
      showToast(`Redeemed "${cfg.stampRewardTitle || "Stamp Reward"}"!`);
      await loadCard();
      refreshWorkspace();
      onUpdated?.();
    } catch (err: any) {
      showToast(err?.message || "Could not redeem stamp reward", "error");
    }
  };

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    const plan = membershipPlans.find((p) => p.id === selectedPlanId);
    if (!plan) {
      showToast("Please select a membership plan first.", "error");
      return;
    }
    setIsEnrolling(true);
    try {
      await RuvexiApi.enrollMembership({
        customerId: customer.id,
        planId: plan.id,
        paymentMethod: enrollPayMethod,
        branchId: customer.branchId || undefined,
      });
      showToast(`Enrolled ${customer.name} into ${plan.name}!`);
      setShowEnrollModal(false);
      await loadCard();
      refreshWorkspace();
      onUpdated?.();
    } catch (err: any) {
      showToast(err?.message || "Failed to enroll customer membership", "error");
    } finally {
      setIsEnrolling(false);
    }
  };

  const handleCancelMembership = async () => {
    if (!activeMem?.id) return;
    try {
      await RuvexiApi.cancelMembership(activeMem.id);
      showToast("Membership cancelled.");
      await loadCard();
      refreshWorkspace();
      onUpdated?.();
    } catch (err: any) {
      showToast(err?.message || "Failed to cancel membership", "error");
    }
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAdjusting(true);
    try {
      await RuvexiApi.adjustCustomerLoyalty(customer.id, {
        pointsDelta: Number(adjPoints) || 0,
        stampsDelta: Number(adjStamps) || 0,
        reason: adjReason.trim() || "Manager adjustment",
      });
      showToast("Loyalty points & stamps updated.");
      setShowAdjustModal(false);
      await loadCard();
      refreshWorkspace();
      onUpdated?.();
    } catch (err: any) {
      showToast(err?.message || "Failed to adjust loyalty balance", "error");
    } finally {
      setIsAdjusting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Virtual Cream & Espresso Pass Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#36251D] via-[#2A1B14] to-[#1D120D] text-[#F2E7D5] p-5 shadow-xl border border-[#A97843]/40">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-[#E4CFB7]" />
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#E4CFB7]">
                {cfg.cardTitle || "Privilege Loyalty Card"} • {salon.name}
              </span>
            </div>

            <div>
              <h4 className="text-lg font-serif font-bold text-[#FFFDF9]">{customer.name}</h4>
              <p className="text-xs font-mono tracking-widest text-[#E4CFB7] mt-0.5">{cardNumber}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-[#A97843]/25 text-[#F2E7D5] border border-[#A97843]/50 inline-flex items-center gap-1">
                <Crown className="w-3 h-3 text-[#E4CFB7]" />
                {activeMem ? activeMem.planName : customer.vipTier || "Standard"}
              </span>
              {activeMem && (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                  Auto {activeMem.discountPercent}% Off
                  {activeMem.expiresAt ? ` • Exp ${activeMem.expiresAt.slice(0, 10)}` : ""}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 max-w-sm">
              <div className="bg-[#FFFDF9]/10 rounded-xl p-2.5 border border-[#FFFDF9]/10">
                <div className="text-[10px] font-mono uppercase text-[#E4CFB7]">Points Balance</div>
                <div className="text-lg font-mono font-bold text-[#FFFDF9]">
                  {points} <span className="text-[11px] font-normal text-[#E4CFB7]">pts</span>
                </div>
                <div className="text-[10px] font-mono text-emerald-300">
                  ≈ {formatCurrency(points * pointValueInr)} redeemable
                </div>
              </div>
              <div className="bg-[#FFFDF9]/10 rounded-xl p-2.5 border border-[#FFFDF9]/10">
                <div className="text-[10px] font-mono uppercase text-[#E4CFB7]">Visit Stamps</div>
                <div className="text-lg font-mono font-bold text-[#FFFDF9]">
                  {stampsInCycle}/{stampTarget}
                </div>
                <div className="text-[10px] font-mono text-[#E4CFB7]">
                  {rewardsAvailable > 0
                    ? `${rewardsAvailable} free reward unlocked!`
                    : `${stampTarget - stampsInCycle} visits to reward`}
                </div>
              </div>
            </div>
          </div>

          {/* QR Pass Box */}
          <div className="flex flex-col items-center gap-1.5 bg-[#FFFDF9] p-2.5 rounded-xl border border-[#D9C8B3] shrink-0 self-start">
            {qrUrl ? (
              <img src={qrUrl} alt="Loyalty QR" className="w-24 h-24 rounded" />
            ) : (
              <div className="w-24 h-24 flex items-center justify-center bg-[#E8D8C4] rounded text-[#36251D]">
                {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <QrCode className="w-8 h-8" />}
              </div>
            )}
            <span className="text-[9px] font-mono font-bold text-[#36251D]">{cardNumber}</span>
          </div>
        </div>

        {/* Stamp Punch Grid */}
        <div className="mt-4 pt-3 border-t border-[#FFFDF9]/15 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-mono text-[#E4CFB7] flex items-center gap-1">
              <Gift className="w-3.5 h-3.5" /> Reward at {stampTarget} stamps:{" "}
              <b className="text-[#FFFDF9]">{cfg.stampRewardTitle || "Complimentary Service"}</b>
            </span>
            {rewardsAvailable > 0 && (
              <button
                type="button"
                onClick={handleRedeemStampReward}
                className="px-3 py-1 rounded-lg bg-[#A97843] hover:bg-[#8E6234] text-[#FFFDF9] font-bold text-[11px] cursor-pointer"
              >
                Redeem Reward ({rewardsAvailable} ready)
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: stampTarget }).map((_, idx) => {
              const filled = idx < stampsInCycle || (rewardsAvailable > 0 && stampsInCycle === 0);
              return (
                <div
                  key={idx}
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-mono font-bold border ${
                    filled
                      ? "bg-[#A97843] text-[#FFFDF9] border-[#E4CFB7]"
                      : "bg-[#FFFDF9]/10 text-[#E4CFB7]/60 border-[#FFFDF9]/20"
                  }`}
                >
                  {filled ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleWhatsAppCard}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3 h-3" /> Send Card on WhatsApp
          </button>
          {shareUrl && (
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="px-3 py-1.5 rounded-xl bg-[#FFFDF9]/15 hover:bg-[#FFFDF9]/25 text-[#FFFDF9] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copiedLink ? "Link Copied" : "Copy Card Link"}
            </button>
          )}
          {canBill && (
            <button
              type="button"
              onClick={() => setShowEnrollModal(true)}
              className="px-3 py-1.5 rounded-xl bg-[#E8D8C4] hover:bg-[#FFFDF9] text-[#36251D] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Crown className="w-3 h-3" /> {activeMem ? "Change Membership" : "Enroll Membership"}
            </button>
          )}
          {activeMem && isManager && (
            <button
              type="button"
              onClick={handleCancelMembership}
              className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <XCircle className="w-3 h-3" /> Cancel Plan
            </button>
          )}
          {isManager && (
            <button
              type="button"
              onClick={() => setShowAdjustModal(true)}
              className="px-3 py-1.5 rounded-xl bg-[#FFFDF9]/15 hover:bg-[#FFFDF9]/25 text-[#FFFDF9] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" /> Adjust Pts/Stamps
            </button>
          )}
        </div>
      </div>

      {/* Recent Loyalty Ledger */}
      {txns.length > 0 && (
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl p-4 space-y-2.5">
          <div className="text-[11px] font-mono font-bold uppercase text-[#756257]">
            Loyalty Point &amp; Stamp Ledger ({txns.length})
          </div>
          <div className="space-y-1.5 max-h-44 overflow-y-auto">
            {txns.slice(0, 10).map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[#D9C8B3]/50 last:border-b-0"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#36251D] truncate">
                    {t.description || t.txnType}
                  </div>
                  <div className="text-[10px] font-mono text-[#9A8678]">
                    {t.createdAt ? t.createdAt.slice(0, 10) : ""} • {t.performedByName}
                  </div>
                </div>
                <div className="text-right font-mono font-bold shrink-0">
                  {t.pointsDelta !== 0 && (
                    <span className={t.pointsDelta > 0 ? "text-[#526B55]" : "text-rose-600"}>
                      {t.pointsDelta > 0 ? "+" : ""}
                      {t.pointsDelta} pts
                    </span>
                  )}
                  {t.stampsDelta !== 0 && (
                    <span className="ml-2 text-[#A97843]">
                      {t.stampsDelta > 0 ? "+" : ""}
                      {t.stampsDelta} stamp
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Enroll Membership Modal */}
      {showEnrollModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl shadow-2xl p-5 w-full max-w-md space-y-4">
            <h3 className="font-serif font-bold text-[#36251D] text-base">
              Enroll {customer.name} in Membership
            </h3>
            {membershipPlans.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#E8D8C4] text-xs text-[#36251D]">
                No active membership plans configured yet. Open <b>Memberships &amp; Loyalty Card</b> on
                the Customers page to create your Gold / Platinum / VIP plans first.
              </div>
            ) : (
              <form onSubmit={handleEnroll} className="space-y-3 text-xs">
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">
                    Select Membership Plan
                  </label>
                  <select
                    value={selectedPlanId}
                    onChange={(e) => setSelectedPlanId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-bold text-[#36251D]"
                  >
                    {membershipPlans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {formatCurrency(p.price)} ({p.discountPercent}% off, {p.durationDays}d)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">
                    Payment Method
                  </label>
                  <select
                    value={enrollPayMethod}
                    onChange={(e) => setEnrollPayMethod(e.target.value as any)}
                    className="w-full px-3 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-bold text-[#36251D]"
                  >
                    <option value="UPI">UPI</option>
                    <option value="CASH">Cash</option>
                    <option value="CARD">Card</option>
                  </select>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowEnrollModal(false)}
                    className="flex-1 py-2.5 rounded-xl bg-[#E8D8C4] text-[#36251D] font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isEnrolling}
                    className="flex-1 py-2.5 rounded-xl bg-[#36251D] text-[#F2E7D5] font-bold cursor-pointer disabled:opacity-50"
                  >
                    {isEnrolling ? "Enrolling..." : "Confirm & Activate"}
                  </button>
                </div>
              </form>
            )}
            {membershipPlans.length === 0 && (
              <button
                type="button"
                onClick={() => setShowEnrollModal(false)}
                className="w-full py-2 rounded-xl bg-[#36251D] text-[#F2E7D5] font-bold text-xs cursor-pointer"
              >
                Close
              </button>
            )}
          </div>
        </div>
      )}

      {/* Adjust Points Modal */}
      {showAdjustModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={handleAdjust}
            className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl shadow-2xl p-5 w-full max-w-sm space-y-3 text-xs"
          >
            <h3 className="font-serif font-bold text-[#36251D] text-base">
              Adjust Loyalty Points &amp; Stamps
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="font-mono text-[11px] text-[#756257] block mb-1">
                  Points (+/-)
                </label>
                <input
                  type="number"
                  value={adjPoints}
                  onChange={(e) => setAdjPoints(e.target.value)}
                  className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-mono font-bold text-[#36251D]"
                />
              </div>
              <div>
                <label className="font-mono text-[11px] text-[#756257] block mb-1">
                  Stamps (+/-)
                </label>
                <input
                  type="number"
                  value={adjStamps}
                  onChange={(e) => setAdjStamps(e.target.value)}
                  className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-mono font-bold text-[#36251D]"
                />
              </div>
            </div>
            <div>
              <label className="font-mono text-[11px] text-[#756257] block mb-1">Reason *</label>
              <input
                type="text"
                required
                value={adjReason}
                onChange={(e) => setAdjReason(e.target.value)}
                className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D]"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdjustModal(false)}
                className="flex-1 py-2 rounded-xl bg-[#E8D8C4] text-[#36251D] font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isAdjusting}
                className="flex-1 py-2 rounded-xl bg-[#36251D] text-[#F2E7D5] font-bold cursor-pointer"
              >
                {isAdjusting ? "Saving..." : "Apply"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
