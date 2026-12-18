"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { RuvexiApi } from "@/lib/api-client";
import { formatCurrency } from "@/lib/utils";
import { Award, CheckCircle2, Crown, Gift, QrCode, Search } from "lucide-react";

export function PublicLoyaltyCardView({
  salonSlug,
  initialCode,
}: {
  salonSlug: string;
  initialCode?: string;
}) {
  const [codeInput, setCodeInput] = useState(initialCode || "");
  const [card, setCard] = useState<any>(null);
  const [qrUrl, setQrUrl] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(Boolean(initialCode));
  const [error, setError] = useState<string | null>(null);

  const fetchCard = async (lookup: string) => {
    const clean = lookup.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const res = await RuvexiApi.getPublicLoyaltyCard(salonSlug, clean);
      setCard(res);
      const qr = await QRCode.toDataURL(`RUVEXI:LOYALTY:${salonSlug}:${res.cardNumber}`, {
        width: 220,
        margin: 1,
        color: { dark: "#36251D", light: "#FFFDF9" },
      });
      setQrUrl(qr);
    } catch (err: any) {
      setCard(null);
      setError(err?.message || "No loyalty card found for that code or phone number.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCode) {
      fetchCard(initialCode);
    }
  }, [initialCode, salonSlug]);

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-5 shadow-lg space-y-3">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#756257]">
          <Award className="w-4 h-4 text-[#36251D]" />
          <span>Salon Digital Loyalty Pass Lookup</span>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchCard(codeInput);
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#9A8678]" />
            <input
              type="text"
              placeholder="Card # (RVX-...) or Phone Number"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] text-xs font-mono text-[#36251D]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2.5 rounded-xl bg-[#36251D] text-[#F2E7D5] text-xs font-bold cursor-pointer"
          >
            {loading ? "Checking..." : "View Card"}
          </button>
        </form>
        {error && <p className="text-xs text-rose-700 font-semibold">{error}</p>}
      </div>

      {card && (
        <div className="rounded-3xl bg-gradient-to-br from-[#36251D] via-[#2A1B14] to-[#1A100B] text-[#F2E7D5] p-6 shadow-2xl border border-[#A97843]/40 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#E4CFB7]">
                {card.salonName} • {card.cardTitle}
              </div>
              <h1 className="text-2xl font-serif font-bold text-[#FFFDF9] mt-1">
                {card.customerName}
              </h1>
              <p className="text-xs font-mono tracking-widest text-[#E4CFB7] mt-0.5">
                {card.cardNumber} {card.maskedPhone ? `• ${card.maskedPhone}` : ""}
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <span className="px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-[#A97843]/30 text-[#FFFDF9] border border-[#A97843]/50 inline-flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5" />
                  {card.activeMembership ? card.activeMembership.planName : card.vipTier}
                </span>
                {card.activeMembership && (
                  <span className="px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                    {card.activeMembership.discountPercent}% Member Privilege
                  </span>
                )}
              </div>
            </div>

            <div className="bg-[#FFFDF9] p-2.5 rounded-2xl border border-[#D9C8B3] shrink-0 text-center">
              {qrUrl ? (
                <img src={qrUrl} alt="Loyalty Pass QR" className="w-24 h-24 rounded" />
              ) : (
                <QrCode className="w-24 h-24 text-[#36251D]" />
              )}
              <div className="text-[9px] font-mono font-bold text-[#36251D] mt-1">SCAN AT DESK</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#FFFDF9]/10 rounded-2xl p-3.5 border border-[#FFFDF9]/10">
              <div className="text-[10px] font-mono uppercase text-[#E4CFB7]">Loyalty Points</div>
              <div className="text-2xl font-mono font-extrabold text-[#FFFDF9]">
                {card.pointsBalance}
              </div>
              <div className="text-[11px] font-mono text-emerald-300">
                Worth {formatCurrency(card.pointsValueInr || 0)}
              </div>
            </div>
            <div className="bg-[#FFFDF9]/10 rounded-2xl p-3.5 border border-[#FFFDF9]/10">
              <div className="text-[10px] font-mono uppercase text-[#E4CFB7]">Visit Stamps</div>
              <div className="text-2xl font-mono font-extrabold text-[#FFFDF9]">
                {card.stampsInCurrentCycle}/{card.stampTarget}
              </div>
              <div className="text-[11px] font-mono text-[#E4CFB7]">
                {card.rewardsAvailable > 0
                  ? `${card.rewardsAvailable} reward unlocked!`
                  : `${card.stampTarget - card.stampsInCurrentCycle} away`}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#FFFDF9]/15 space-y-2">
            <div className="text-xs font-mono text-[#E4CFB7] flex items-center gap-1.5">
              <Gift className="w-4 h-4" />
              Milestone Reward: <b className="text-[#FFFDF9]">{card.stampRewardTitle}</b>
            </div>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: Math.max(1, card.stampTarget || 10) }).map((_, idx) => {
                const filled = idx < (card.stampsInCurrentCycle || 0);
                return (
                  <div
                    key={idx}
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono font-bold border ${
                      filled
                        ? "bg-[#A97843] text-[#FFFDF9] border-[#E4CFB7]"
                        : "bg-[#FFFDF9]/10 text-[#E4CFB7]/50 border-[#FFFDF9]/20"
                    }`}
                  >
                    {filled ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
