"use client";

import React, { useCallback, useEffect, useState } from "react";
import { RuvexiApi } from "@/lib/api-client";
import { Check, Clock, Copy, Gift, RefreshCw, Trash2 } from "lucide-react";

interface CustomerCouponRecord {
  id: string;
  code: string;
  audience: string;
  title: string;
  conditionText: string;
  status: "active" | "expired" | "redeemed";
  isExpired: boolean;
  daysLeft: number;
  claimedAt: string | null;
  expiresAt: string | null;
  redeemedAt: string | null;
}

interface CustomerCouponsTabProps {
  customerId: string;
}

function fmtDate(raw: string | null): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 10);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function CustomerCouponsTab({ customerId }: CustomerCouponsTabProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<CustomerCouponRecord[]>([]);
  const [expired, setExpired] = useState<CustomerCouponRecord[]>([]);
  const [redeemed, setRedeemed] = useState<CustomerCouponRecord[]>([]);
  const [copiedCode, setCopiedCode] = useState<string>("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await RuvexiApi.getCustomerCoupons(customerId);
      setActive(Array.isArray(res.activeCoupons) ? res.activeCoupons : []);
      setExpired(Array.isArray(res.expiredCoupons) ? res.expiredCoupons : []);
      setRedeemed(Array.isArray(res.redeemedCoupons) ? res.redeemedCoupons : []);
    } catch (e: any) {
      setError(e?.message || "Could not load customer coupons.");
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(""), 1800);
    } catch {}
  };

  const handleRedeem = async (couponId: string) => {
    setBusyId(couponId);
    setError(null);
    try {
      await RuvexiApi.redeemCustomerCoupon(customerId, couponId);
      await load();
    } catch (e: any) {
      setError(e?.message || "Could not redeem coupon.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (couponId: string) => {
    setBusyId(couponId);
    setError(null);
    try {
      await RuvexiApi.deleteCustomerCoupon(customerId, couponId);
      await load();
    } catch (e: any) {
      setError(e?.message || "Could not remove coupon.");
    } finally {
      setBusyId(null);
    }
  };

  const renderRow = (c: CustomerCouponRecord) => {
    const isActive = c.status === "active";
    const isExpired = c.status === "expired";
    return (
      <div
        key={c.id}
        className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isActive
            ? "bg-[#FFFDF9] border-[#526B55]/45"
            : isExpired
              ? "bg-[#E8D8C4]/40 border-[#D9C8B3] opacity-75"
              : "bg-[#FBF8F2] border-[#D9C8B3]"
        }`}
      >
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-[#241710] text-[#F2E7D5]">
              {c.code}
            </span>
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-[#E8D8C4] text-[#36251D] font-bold">
              {c.audience === "men" ? "Men" : "Women"}
            </span>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-1 ${
                isActive
                  ? "bg-[#E6EEE7] text-[#526B55]"
                  : isExpired
                    ? "bg-rose-100 text-[#9E3F35]"
                    : "bg-[#E8D8C4] text-[#756257]"
              }`}
            >
              <Clock className="w-3 h-3" />
              {isActive
                ? `Owned · ${c.daysLeft}d left (till ${fmtDate(c.expiresAt)})`
                : isExpired
                  ? `Expired ${fmtDate(c.expiresAt)}`
                  : `Redeemed ${fmtDate(c.redeemedAt)}`}
            </span>
          </div>
          <div className="font-serif font-bold text-base text-[#36251D]">{c.title}</div>
          <div className="text-xs text-[#756257]">{c.conditionText}</div>
          <div className="text-[10px] font-mono text-[#9A8678]">
            Claimed: {fmtDate(c.claimedAt)} · Expires: {fmtDate(c.expiresAt)}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopy(c.code)}
            className="px-3 py-2 rounded-xl bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            {copiedCode === c.code ? <Check className="w-3.5 h-3.5 text-[#526B55]" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedCode === c.code ? "Copied" : "Copy"}
          </button>
          {isActive && (
            <button
              type="button"
              disabled={busyId === c.id}
              onClick={() => void handleRedeem(c.id)}
              className="px-3.5 py-2 rounded-xl bg-[#36251D] hover:bg-[#241710] disabled:opacity-50 text-[#F2E7D5] text-[11px] font-bold cursor-pointer"
            >
              {busyId === c.id ? "Saving..." : "Mark Redeemed"}
            </button>
          )}
          <button
            type="button"
            disabled={busyId === c.id}
            onClick={() => void handleDelete(c.id)}
            aria-label={`Delete coupon ${c.code}`}
            className="p-2 rounded-xl text-[#9A8678] hover:text-[#9E3F35] hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-10 text-center text-xs font-mono text-[#756257] flex items-center justify-center gap-2">
        <RefreshCw className="w-4 h-4 animate-spin text-[#36251D]" />
        Loading customer coupons...
      </div>
    );
  }

  const total = active.length + expired.length + redeemed.length;

  return (
    <div className="space-y-5">
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-[#9E3F35]">
          {error}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-[#FFFDF9] border border-[#526B55]/35 rounded-xl p-4">
          <div className="text-[10px] font-mono uppercase text-[#526B55]">Owned (Active)</div>
          <div className="text-xl font-mono font-bold text-[#526B55] mt-1">{active.length}</div>
        </div>
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl p-4">
          <div className="text-[10px] font-mono uppercase text-[#756257]">Redeemed</div>
          <div className="text-xl font-mono font-bold text-[#36251D] mt-1">{redeemed.length}</div>
        </div>
        <div className="bg-[#FFFDF9] border border-rose-200 rounded-xl p-4">
          <div className="text-[10px] font-mono uppercase text-[#9E3F35]">Expired</div>
          <div className="text-xl font-mono font-bold text-[#9E3F35] mt-1">{expired.length}</div>
        </div>
      </div>

      {total === 0 ? (
        <div className="bg-[#FBF8F2] border border-dashed border-[#D9C8B3] rounded-2xl p-10 text-center space-y-2">
          <Gift className="w-8 h-8 text-[#9A8678] mx-auto" />
          <h4 className="font-serif font-bold text-base text-[#36251D]">No coupons yet</h4>
          <p className="text-xs text-[#756257]">
            Gift Wheel coupons claimed by this customer on the booking page appear here automatically (15-day validity).
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {active.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-sm font-serif font-bold text-[#36251D]">Owned &amp; Active Coupons</h3>
              <div className="space-y-2.5">{active.map(renderRow)}</div>
            </div>
          )}
          {redeemed.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-sm font-serif font-bold text-[#36251D]">Redeemed Coupons</h3>
              <div className="space-y-2.5">{redeemed.map(renderRow)}</div>
            </div>
          )}
          {expired.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-sm font-serif font-bold text-[#9E3F35]">Expired Coupons</h3>
              <div className="space-y-2.5">{expired.map(renderRow)}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
