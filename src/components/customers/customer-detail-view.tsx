"use client";

import React, { useMemo, useState } from "react";
import { useRuvexi, Customer, Invoice, Appointment } from "@/lib/ruvexi-context";
import { formatCurrency, getCustomerAvatarSrc, parseBackendDate } from "@/lib/utils";
import { phoneMatchKey } from "@/lib/phone-utils";
import { LoyaltyCardWidget } from "./loyalty-card-widget";
import { CustomerCouponsTab } from "./customer-coupons-tab";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Crown,
  Gift,
  History,
  Mail,
  MessageSquare,
  Pencil,
  Phone,
  Receipt,
  Scissors,
  ShieldCheck,
  Sparkles,
  Tag,
  User,
  Wallet,
} from "lucide-react";

interface CustomerDetailViewProps {
  customer: Customer;
  invoices: Invoice[];
  appointments: Appointment[];
  feedbacks: any[];
  onBack: () => void;
  onGoToPos?: (customerId: string) => void;
  onGoToBooking?: (customerName: string, customerPhone: string) => void;
  onOpenFormula?: (customer: Customer) => void;
  onEditCustomer?: (customer: Customer) => void;
}

export function CustomerDetailView({
  customer,
  invoices,
  appointments,
  feedbacks,
  onBack,
  onGoToPos,
  onGoToBooking,
  onOpenFormula,
  onEditCustomer,
}: CustomerDetailViewProps) {
  const { salon } = useRuvexi();
  const showCouponsTab = Boolean(salon?.giftWheelEnabled);
  const [activeTab, setActiveTab] = useState<"overview" | "coupons">("overview");
  const custPhoneKey = phoneMatchKey(customer.phone);
  const customerInvoices = useMemo(() => {
    return invoices
      .filter(
        (inv) =>
          (inv.customerId && inv.customerId === customer.id) ||
          (custPhoneKey && phoneMatchKey(inv.customerPhone) === custPhoneKey)
      )
      .sort((a, b) => {
        const ta = parseBackendDate(a.paidAt || a.createdAt || a.date)?.getTime() || 0;
        const tb = parseBackendDate(b.paidAt || b.createdAt || b.date)?.getTime() || 0;
        return tb - ta;
      });
  }, [invoices, customer.id, custPhoneKey]);

  const customerAppointments = useMemo(() => {
    return appointments
      .filter(
        (apt) =>
          (apt.customerId && apt.customerId === customer.id) ||
          (custPhoneKey && phoneMatchKey(apt.customerPhone) === custPhoneKey)
      )
      .sort((a, b) =>
        `${b.date || ""} ${b.startTime || ""}`.localeCompare(
          `${a.date || ""} ${a.startTime || ""}`
        )
      );
  }, [appointments, customer.id, custPhoneKey]);

  const customerFeedbacks = useMemo(() => {
    return feedbacks.filter(
      (fb) =>
        (fb.customerId && fb.customerId === customer.id) ||
        (custPhoneKey && phoneMatchKey(fb.customerPhone) === custPhoneKey)
    );
  }, [feedbacks, customer.id, custPhoneKey]);

  const settledInvoices = customerInvoices.filter((i) =>
    ["paid", "partially_refunded"].includes(String(i.status || "").toLowerCase())
  );
  const settledSpendNet = settledInvoices.reduce(
    (sum, i) =>
      sum +
      Math.max(
        0,
        Number(i.grandTotal ?? i.total ?? i.subtotal ?? 0) - Number((i as any).refundAmount ?? 0)
      ),
    0
  );
  const lifetimeSpend = Number(customer.totalSpent ?? customer.totalSpend ?? settledSpendNet) || settledSpendNet;

  const totalVisits = Number(customer.visitsCount ?? customer.totalVisits ?? settledInvoices.length) || settledInvoices.length;

  const lastVisitDisplay =
    customer.lastVisitDate ||
    customerInvoices[0]?.date ||
    customerAppointments[0]?.date ||
    "—";

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Bar & Customer Profile Header */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-5 shadow-md space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3] text-xs font-bold text-[#36251D] transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Customers
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {onEditCustomer && (
              <button
                type="button"
                onClick={() => onEditCustomer(customer)}
                className="px-3.5 py-2 rounded-xl bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3] text-xs font-bold text-[#36251D] flex items-center gap-1.5 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Details
              </button>
            )}
            {onOpenFormula && (
              <button
                type="button"
                onClick={() => onOpenFormula(customer)}
                className="px-3.5 py-2 rounded-xl bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3] text-xs font-bold text-[#36251D] flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Formula & Notes
              </button>
            )}
            {onGoToBooking && (
              <button
                type="button"
                onClick={() => onGoToBooking(customer.name, customer.phone)}
                className="px-3.5 py-2 rounded-xl bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3] text-xs font-bold text-[#36251D] flex items-center gap-1.5 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                Book Appointment
              </button>
            )}
            {onGoToPos && (
              <button
                type="button"
                onClick={() => onGoToPos(customer.id)}
                className="px-3.5 py-2 rounded-xl bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Receipt className="w-3.5 h-3.5" />
                New POS Bill
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[#D9C8B3]">
          <div className="flex items-center gap-4">
            <img
              src={getCustomerAvatarSrc(customer.gender || customer.name)}
              alt={customer.name}
              className="w-16 h-16 rounded-2xl object-cover border border-[#D9C8B3] shadow-sm"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#36251D]">
                  {customer.name}
                </h2>
                <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3]">
                  <Crown className="w-3 h-3 text-[#A97843]" />
                  {customer.vipTier || "Regular"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[#756257] mt-1.5">
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" /> {customer.phone || "No phone"}
                </span>
                {customer.email && (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" /> {customer.email}
                  </span>
                )}
              </div>
              {Array.isArray(customer.tags) && customer.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {customer.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#E8D8C4] text-[#756257] border border-[#D9C8B3]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 4-Card KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl p-4">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678]">
            Lifetime Spend
          </div>
          <div className="text-xl font-mono font-bold text-[#36251D] mt-1">
            {formatCurrency(lifetimeSpend)}
          </div>
        </div>
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl p-4">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678]">
            Total Visits
          </div>
          <div className="text-xl font-mono font-bold text-[#36251D] mt-1">
            {totalVisits}x
          </div>
        </div>
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl p-4">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678]">
            Loyalty Points
          </div>
          <div className="text-xl font-mono font-bold text-[#526B55] mt-1">
            {customer.loyaltyPoints || 0} pts
          </div>
        </div>
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl p-4">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678]">
            Last Visit
          </div>
          <div className="text-sm font-mono font-bold text-[#36251D] mt-2 truncate">
            {lastVisitDisplay}
          </div>
        </div>
      </div>

      {/* Section Tabs: Overview | Coupons (Coupons shown only when Gift Wheel is enabled) */}
      {showCouponsTab && (
        <div className="flex items-center gap-2 border-b border-[#D9C8B3] pb-3">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === "overview"
                ? "bg-[#36251D] text-[#F2E7D5] shadow-sm"
                : "bg-[#FBF8F2] text-[#756257] border border-[#D9C8B3] hover:bg-[#E8D8C4] hover:text-[#36251D]"
            }`}
          >
            <User className="w-3.5 h-3.5" />
            Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("coupons")}
            className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === "coupons"
                ? "bg-[#36251D] text-[#F2E7D5] shadow-sm"
                : "bg-[#FBF8F2] text-[#756257] border border-[#D9C8B3] hover:bg-[#E8D8C4] hover:text-[#36251D]"
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            Coupons
          </button>
        </div>
      )}

      {showCouponsTab && activeTab === "coupons" ? (
        <CustomerCouponsTab customerId={customer.id} />
      ) : (
        <>
      {/* Digital Loyalty Card & Membership Tier */}
      <LoyaltyCardWidget customer={customer} />

      {/* Main 2-Column Layout: Personal Details (Left) + Previous Services & Appointments (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT COLUMN: Personal Details, Care Profile & Feedback */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-serif font-bold text-[#36251D] flex items-center gap-2">
              <User className="w-4 h-4 text-[#36251D]" />
              Personal Details & Preferences
            </h3>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
                <div className="text-[10px] font-mono uppercase text-[#9A8678]">Gender</div>
                <div className="font-bold text-[#36251D] mt-0.5">
                  {customer.gender || "Not specified"}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
                <div className="text-[10px] font-mono uppercase text-[#9A8678] flex items-center gap-1">
                  <Gift className="w-3 h-3" /> Birthday
                </div>
                <div className="font-bold text-[#36251D] mt-0.5 font-mono">
                  {customer.birthday || "Not recorded"}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
                <div className="text-[10px] font-mono uppercase text-[#9A8678]">
                  Preferred Stylist
                </div>
                <div className="font-bold text-[#36251D] mt-0.5">
                  {customer.preferredStaff || "Any available"}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
                <div className="text-[10px] font-mono uppercase text-[#9A8678]">
                  Last Service
                </div>
                <div className="font-bold text-[#36251D] mt-0.5 truncate">
                  {customer.lastService || "—"}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
                <div className="text-[10px] font-mono uppercase text-[#9A8678]">
                  Rebooking Cadence
                </div>
                <div className="font-bold text-[#36251D] mt-0.5 font-mono">
                  {customer.rebookingCadenceDays
                    ? `Every ${customer.rebookingCadenceDays} days`
                    : "Standard"}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
                <div className="text-[10px] font-mono uppercase text-[#9A8678]">
                  Client Since
                </div>
                <div className="font-bold text-[#36251D] mt-0.5 font-mono">
                  {customer.createdAt ? customer.createdAt.slice(0, 10) : "—"}
                </div>
              </div>
            </div>

            {/* Allergies & Patch Test */}
            <div
              className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                customer.allergies
                  ? "bg-[#A64D42]/10 border-[#A64D42]/30"
                  : "bg-[#FFFDF9] border-[#D9C8B3]"
              }`}
            >
              <div className="flex items-center justify-between font-bold text-[#36251D]">
                <span className="flex items-center gap-1.5">
                  {customer.allergies ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-[#A64D42]" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5 text-[#526B55]" />
                  )}
                  Allergies & Patch Test
                </span>
                <span className="text-[10px] font-mono uppercase text-[#756257]">
                  {customer.patchTestStatus || "Not tested"}
                  {customer.patchTestDate ? ` (${customer.patchTestDate})` : ""}
                </span>
              </div>
              <p className="text-[#756257]">
                {customer.allergies || "No allergies recorded."}
              </p>
            </div>

            {/* Formula & General Notes */}
            <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-xs space-y-2">
              <div className="font-bold text-[#36251D] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#36251D]" />
                Technical Formula & Notes
              </div>
              <p className="text-[#36251D] font-mono text-[11px] whitespace-pre-wrap">
                {customer.formulaNotes || "No chemical or color formula saved yet."}
              </p>
              {customer.notes && (
                <p className="text-[#756257] border-t border-[#D9C8B3] pt-2">
                  {customer.notes}
                </p>
              )}
            </div>
          </div>

          {/* Client Feedback */}
          <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-serif font-bold text-[#36251D] flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#36251D]" />
              Client Feedback ({customerFeedbacks.length})
            </h3>
            {customerFeedbacks.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-xs text-[#756257]">
                No feedback submitted by {customer.name} yet.
              </div>
            ) : (
              <div className="space-y-2">
                {customerFeedbacks.map((fb: any, idx: number) => (
                  <div
                    key={fb.id || idx}
                    className="p-3 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-bold text-[#36251D]">
                      <span>{fb.serviceName || "Visit Review"}</span>
                      <span className="font-mono text-[#A97843]">★ {fb.rating || 5}/5</span>
                    </div>
                    {fb.comment && <p className="text-[#756257]">{fb.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Previous Services, Billing Ledger & Appointments */}
        <div className="lg:col-span-7 space-y-5">
          {/* Previous Services & Invoices */}
          <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-serif font-bold text-[#36251D] flex items-center gap-2">
                <History className="w-4 h-4 text-[#36251D]" />
                Previous Services & Billing History ({customerInvoices.length})
              </h3>
            </div>

            {customerInvoices.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-center text-xs text-[#756257]">
                No past bills recorded for {customer.name} yet.
              </div>
            ) : (
              <div className="space-y-3">
                {customerInvoices.map((inv) => {
                  const items = Array.isArray(inv.items) ? inv.items : [];
                  const amount = Number(inv.grandTotal ?? inv.total ?? inv.subtotal ?? 0);
                  return (
                    <div
                      key={inv.id}
                      className="p-4 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Scissors className="w-3.5 h-3.5 text-[#36251D]" />
                          <span className="text-xs font-bold text-[#36251D]">
                            {inv.date || inv.createdAt?.slice(0, 10) || "Recent Visit"}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#E8D8C4] text-[#756257] border border-[#D9C8B3]">
                            {inv.invoiceNumber}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 font-mono">
                          {(() => {
                            const st = String(inv.status || "paid").toLowerCase();
                            const badgeCls =
                              st === "paid"
                                ? "bg-emerald-500/15 text-emerald-700"
                                : st === "partially_refunded"
                                ? "bg-amber-500/15 text-amber-700"
                                : st === "refunded" || st === "cancelled"
                                ? "bg-rose-500/15 text-rose-700"
                                : "bg-[#E8D8C4] text-[#A97843]";
                            return (
                              <span className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded ${badgeCls}`}>
                                {st.replace("_", " ")}
                              </span>
                            );
                          })()}
                          <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-[#E8D8C4] text-[#36251D]">
                            {inv.paymentMethod}
                          </span>
                          <span className="text-sm font-bold text-[#526B55]">
                            {formatCurrency(amount)}
                          </span>
                        </div>
                      </div>

                      <div className="divide-y divide-[#D9C8B3]/60 text-xs pt-1">
                        {items.map((item, idx) => (
                          <div
                            key={item.id || idx}
                            className="py-1.5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <span className="font-medium text-[#36251D]">
                                {item.name}
                                {item.quantity > 1 ? ` × ${item.quantity}` : ""}
                              </span>
                              {(item.staffName || inv.staffName) && (
                                <span className="text-[11px] text-[#756257] ml-2">
                                  • Stylist: {item.staffName || inv.staffName}
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-[#36251D] shrink-0">
                              {formatCurrency(
                                Number(
                                  item.total ??
                                    Number(item.unitPrice ?? item.price ?? 0) *
                                      Number(item.quantity ?? 1)
                                )
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Appointments History */}
          <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-serif font-bold text-[#36251D] flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#36251D]" />
              Appointments History ({customerAppointments.length})
            </h3>

            {customerAppointments.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-center text-xs text-[#756257]">
                No appointments recorded for {customer.name} yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {customerAppointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#36251D] truncate">
                        {apt.serviceName}
                      </div>
                      <div className="text-[11px] font-mono text-[#756257] mt-0.5">
                        {apt.date} at {apt.time || apt.startTime} • Stylist: {apt.staffName}
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3] shrink-0">
                      {String(apt.status || "scheduled")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
}
