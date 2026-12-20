"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRuvexi } from "@/lib/ruvexi-context";
import { RuvexiApi } from "@/lib/api-client";
import { filterByBranch, useBranchScope } from "@/lib/branch-scope";
import { formatCurrency, isSameLocalCalendarDay } from "@/lib/utils";
import {
  formatRunningOutOfStockMessage,
  isInventoryRunningOutOfStock,
} from "@/lib/inventory-alerts";
import { InvoiceModal } from "./invoice-modal";
import {
  Users,
  Receipt,
  Boxes,
  MessageSquare,
  AlertTriangle,
  ArrowUpRight,
  Sparkles,
  Calendar,
  Clock,
  Scissors,
  CheckCircle2,
  DollarSign,
  ChevronRight,
  Crown,
  ShieldCheck,
  CreditCard,
  Building2,
  Plus,
  PlayCircle,
  TrendingUp,
} from "lucide-react";

interface OverviewViewProps {
  onNavigateTab: (tab: string) => void;
  onOpenSwitchLocation?: () => void;
  activeBranch?: string;
}

export function OverviewView({ onNavigateTab, onOpenSwitchLocation, activeBranch }: OverviewViewProps) {
  const {
    salon,
    staff: rawStaff,
    inventory,
    followUps,
    invoices: rawInvoices,
    appointments: rawAppointments,
    updateAppointmentStatus,
    user,
  } = useRuvexi();

  const { branches, effectiveBranchId, isUserLocked } = useBranchScope(user, activeBranch, salon.branch);
  const staff = useMemo(
    () => filterByBranch(rawStaff, effectiveBranchId, branches.length, isUserLocked),
    [rawStaff, effectiveBranchId, branches.length, isUserLocked]
  );
  const invoices = useMemo(
    () => filterByBranch(rawInvoices, effectiveBranchId, branches.length, isUserLocked),
    [rawInvoices, effectiveBranchId, branches.length, isUserLocked]
  );
  const appointments = useMemo(
    () => filterByBranch(rawAppointments, effectiveBranchId, branches.length, isUserLocked),
    [rawAppointments, effectiveBranchId, branches.length, isUserLocked]
  );

  const [productivityRange, setProductivityRange] = useState<"today" | "week" | "month">("today");
  const [rangeReport, setRangeReport] = useState<any>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const invoiceSyncKey = useMemo(
    () => invoices.map((inv) => `${inv.id}:${inv.status}`).join("|"),
    [invoices]
  );

  useEffect(() => {
    let active = true;
    setRangeReport(null);
    RuvexiApi.getReportsSummary(productivityRange, effectiveBranchId)
      .then((res) => {
        if (active && res?.staffPerformance) setRangeReport(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [productivityRange, invoiceSyncKey, effectiveBranchId]);

  const todayIso = new Date().toISOString().split("T")[0];

  // Calculations from authoritative state (paid today in local calendar day)
  const paidTodayInvoices = invoices.filter((inv) => {
    const isPaid = String(inv.status || "").toLowerCase() === "paid";
    if (!isPaid) return false;
    const invDate = inv.paidAt || inv.createdAt || inv.date;
    return !invDate || isSameLocalCalendarDay(invDate);
  });
  const recentBills = useMemo(() => invoices.slice(0, 8), [invoices]);
  const totalTodayRevenue = paidTodayInvoices.reduce((acc, inv) => acc + (inv.total || inv.grandTotal || 0), 0);
  const clockedInStaff = staff.filter((s) =>
    typeof (s as any).isOnline === "boolean"
      ? (s as any).isOnline
      : s.status === "clocked_in" || s.isClockedIn
  );
  const lowStockItems = inventory.filter((i) => isInventoryRunningOutOfStock(i));
  const pendingFollowUps = followUps.filter((f) => String(f.status || "").toLowerCase() === "pending");

  const todayAppointments = appointments.filter((a) => !a.date || a.date === todayIso);

  // Customers served count (unique customers in today's completed/in-service appointments or paid invoices)
  const customersServedSet = new Set<string>();
  paidTodayInvoices.forEach((inv) => {
    if (inv.customerName) customersServedSet.add(inv.customerName);
  });
  todayAppointments.forEach((apt) => {
    const st = String(apt.status || "").toLowerCase();
    if (st === "completed" || st === "in-service" || st === "in_service") {
      customersServedSet.add(apt.customerName);
    }
  });
  const customersServedCount = customersServedSet.size;

  // Pending payments (pending, partially_paid, or draft invoices)
  const pendingInvoices = invoices.filter((i) =>
    ["pending", "partially_paid", "draft"].includes(String(i.status || "").toLowerCase())
  );
  const pendingPaymentsAmount = pendingInvoices.reduce(
    (acc, inv) => acc + (inv.total || inv.grandTotal || 0),
    0
  );

  // Appointments today breakdown
  const inServiceAppointments = todayAppointments.filter(
    (a) => String(a.status || "").toLowerCase().replace("_", "-") === "in-service"
  ).length;
  const completedAppointments = todayAppointments.filter(
    (a) => String(a.status || "").toLowerCase() === "completed"
  ).length;

  const todayDateString = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const currentHour = new Date().getHours();
  const greeting =
    currentHour >= 4 && currentHour < 12
      ? "Good Morning"
      : currentHour >= 12 && currentHour < 17
      ? "Good Afternoon"
      : "Good Evening";

  const rawName = (user?.name || (user?.email ? user.email.split("@")[0] : "")).trim();
  const formattedName = rawName
    ? rawName
        .split(/\s+/)
        .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ""))
        .join(" ")
    : "Partner";
  const firstName = formattedName.split(" ")[0];

  return (
    <div className="space-y-6 text-[#36251D]">
      {/* ============================================================ */}
      {/* PAGE HEADER: Current Salon / Branch, Trial & Quick Actions */}
      {/* ============================================================ */}
      <div className="relative overflow-hidden bg-[#FBF8F2] border border-[#D9C8B3] p-6 sm:p-8 rounded-2xl shadow-xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#36251D]/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-5">
          {/* Top Status & Active Studio Switcher / Trial Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E8D8C4] border border-[#D9C8B3] text-xs">
                <span className="text-[#36251D] font-semibold">{greeting}, {firstName} 👋</span>
                <span className="text-[#36251D]/20">•</span>
                <span className="text-[#756257] font-mono text-[11px]">{todayDateString}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Active Studio & Switch Location */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8D8C4] border border-[#D9C8B3]">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678]">
                  Active Studio:
                </span>
                <span className="text-[11px] font-medium text-[#36251D] flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-[#36251D]" />
                  {salon.city || activeBranch || salon.branch}
                </span>
                {onOpenSwitchLocation && (
                  <button
                    type="button"
                    onClick={onOpenSwitchLocation}
                    className="ml-1 text-[9px] font-mono uppercase text-[#36251D] bg-[#36251D]/10 hover:bg-[#36251D]/20 px-2 py-0.5 rounded-full border border-[#36251D]/25 cursor-pointer transition-colors"
                    title="Switch or Add Studio Locations"
                  >
                    Switch Location
                  </button>
                )}
              </div>


            </div>
          </div>

          {/* Main Salon Title + Action Buttons */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              {(salon.logoUrl || salon.logo) ? (
                <img
                  src={salon.logoUrl || salon.logo}
                  alt={salon.name}
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover border border-[#36251D]/40 shrink-0 bg-[#090909]"
                />
              ) : (
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#36251D]/10 border border-[#36251D]/30 flex items-center justify-center text-[#36251D] font-bold text-lg shrink-0 font-serif">
                  {salon.name ? salon.name.substring(0, 2).toUpperCase() : "RV"}
                </div>
              )}

              <div className="space-y-1">
                <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#36251D] tracking-tight">
                  {salon.name}
                </h1>
                <p className="text-xs sm:text-sm text-[#756257] max-w-2xl leading-relaxed font-light">
                  {salon.branch} • Active center control panel. Monitor live styling chairs, real-time POS collections, and staff yield.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => onNavigateTab("frontdesk")}
                className="px-4 py-2.5 bg-[#E8D8C4] hover:bg-[#E8D8C4] text-[#36251D] font-semibold text-xs rounded-xl border border-[#D9C8B3] hover:border-[#36251D]/50 transition-all flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                <span>Front Desk Counter</span>
              </button>
              <button
                onClick={() => onNavigateTab("pos")}
                className="px-4 py-2.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
              >
                <Receipt className="w-4 h-4" />
                <span>Quick POS Bill</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* OPERATIONAL SHORTCUTS SECTION */}
      {/* ============================================================ */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { id: "frontdesk", label: "Front Desk", icon: CheckCircle2, accent: "text-[#10B981]" },
          { id: "calendar", label: "Appointment Calendar", icon: Calendar, accent: "text-[#60A5FA]" },
          { id: "pos", label: "Live POS", icon: Receipt, accent: "text-[#36251D]" },
          { id: "customers", label: "Customer CRM", icon: Users, accent: "text-purple-400" },
          { id: "services", label: "Services Menu", icon: Scissors, accent: "text-[#F59E0B]" },
          { id: "inventory", label: "Salon Products", icon: Boxes, accent: "text-[#F87171]" },
        ].map((mod) => {
          const Icon = mod.icon;
          return (
            <button
              key={mod.id}
              onClick={() => onNavigateTab(mod.id)}
              className="p-3 rounded-xl border border-[#D9C8B3] bg-[#FBF8F2] hover:bg-[#E8D8C4] hover:border-[#D9C8B3] transition-all flex items-center gap-3 text-xs font-medium text-[#36251D] text-left cursor-pointer group shadow-sm"
            >
              <div className="p-2 rounded-lg bg-[#E8D8C4] border border-[#D9C8B3] group-hover:border-[#36251D]/30 transition-colors">
                <Icon className={`w-4 h-4 ${mod.accent}`} />
              </div>
              <span className="leading-tight font-sans text-xs">{mod.label}</span>
            </button>
          );
        })}
      </div>

      {/* ============================================================ */}
      {/* 6 OPERATIONAL KPI CARDS */}
      {/* ============================================================ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {/* 1. Today's Revenue */}
        <div
          onClick={() => onNavigateTab("pos")}
          className="bg-[#FBF8F2] border border-[#D9C8B3] hover:border-[#36251D]/50 p-4 sm:p-5 rounded-2xl cursor-pointer group transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678]">
              Today's Revenue
            </span>
            <span className="p-1.5 bg-[#E8D8C4] text-[#36251D] rounded-lg border border-[#D9C8B3]">
              <DollarSign className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="font-mono text-xl sm:text-2xl text-[#36251D] font-semibold mt-2.5 tracking-tight tabular-nums">
            {formatCurrency(totalTodayRevenue)}
          </div>
          <div className="flex items-center justify-between text-xs mt-3 pt-2.5 border-t border-[#D9C8B3]/80">
            <span className="text-[#10B981] font-mono text-[10px] flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3" /> Live
            </span>
            <span className="text-[#9A8678] font-mono text-[10px]">{paidTodayInvoices.length} Bills paid</span>
          </div>
        </div>

        {/* 2. Appointments Today */}
        <div
          onClick={() => onNavigateTab("calendar")}
          className="bg-[#FBF8F2] border border-[#D9C8B3] hover:border-[#60A5FA]/50 p-4 sm:p-5 rounded-2xl cursor-pointer group transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678]">
              Appointments Today
            </span>
            <span className="p-1.5 bg-[#E8D8C4] text-[#60A5FA] rounded-lg border border-[#D9C8B3]">
              <Calendar className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="font-mono text-xl sm:text-2xl text-[#36251D] font-semibold mt-2.5 tracking-tight tabular-nums">
            {todayAppointments.length}
          </div>
          <div className="flex items-center justify-between text-xs mt-3 pt-2.5 border-t border-[#D9C8B3]/80">
            <span className="text-[#60A5FA] font-mono text-[10px]">
              {inServiceAppointments} in-chair
            </span>
            <span className="text-[#10B981] font-mono text-[10px]">{completedAppointments} done</span>
          </div>
        </div>

        {/* 3. Customers Served */}
        <div
          onClick={() => onNavigateTab("customers")}
          className="bg-[#FBF8F2] border border-[#D9C8B3] hover:border-purple-500/50 p-4 sm:p-5 rounded-2xl cursor-pointer group transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678]">
              Customers Served
            </span>
            <span className="p-1.5 bg-[#E8D8C4] text-purple-400 rounded-lg border border-[#D9C8B3]">
              <Users className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="font-mono text-xl sm:text-2xl text-[#36251D] font-semibold mt-2.5 tracking-tight tabular-nums">
            {customersServedCount}
          </div>
          <div className="flex items-center justify-between text-xs mt-3 pt-2.5 border-t border-[#D9C8B3]/80">
            <span className="text-[#756257] font-mono text-[10px]">Clients In</span>
            <span className="text-[#9A8678] text-[10px] group-hover:text-[#36251D]">CRM →</span>
          </div>
        </div>

        {/* 4. Pending Payments */}
        <div
          onClick={() => onNavigateTab("pos")}
          className="bg-[#FBF8F2] border border-[#D9C8B3] hover:border-[#F59E0B]/50 p-4 sm:p-5 rounded-2xl cursor-pointer group transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678]">
              Pending Payments
            </span>
            <span className="p-1.5 bg-[#E8D8C4] text-[#F59E0B] rounded-lg border border-[#D9C8B3]">
              <Receipt className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="font-mono text-xl sm:text-2xl text-[#36251D] font-semibold mt-2.5 tracking-tight tabular-nums">
            {pendingInvoices.length > 0 ? (
              <span className="text-[#F59E0B]">{formatCurrency(pendingPaymentsAmount)}</span>
            ) : (
              <span className="text-[#10B981]">₹0</span>
            )}
          </div>
          <div className="flex items-center justify-between text-xs mt-3 pt-2.5 border-t border-[#D9C8B3]/80">
            <span className="text-[#9A8678] font-mono text-[10px]">
              {pendingInvoices.length} Unsettled
            </span>
            <span className="text-[#10B981] font-mono text-[10px]">
              {pendingInvoices.length === 0 ? "All Settled" : "Drafts"}
            </span>
          </div>
        </div>

        {/* 5. Active Staff */}
        <div
          onClick={() => onNavigateTab("staff")}
          className="bg-[#FBF8F2] border border-[#D9C8B3] hover:border-[#10B981]/50 p-4 sm:p-5 rounded-2xl cursor-pointer group transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678]">
              Active Staff
            </span>
            <span className="p-1.5 bg-[#E8D8C4] text-[#10B981] rounded-lg border border-[#D9C8B3]">
              <Users className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="font-mono text-xl sm:text-2xl text-[#36251D] font-semibold mt-2.5 tracking-tight tabular-nums">
            {clockedInStaff.length}{" "}
            <span className="text-xs font-sans font-light text-[#9A8678]">/ {staff.length}</span>
          </div>
          <div className="flex items-center justify-between text-xs mt-3 pt-2.5 border-t border-[#D9C8B3]/80">
            <span className="text-[#10B981] font-mono text-[10px]">Clocked in</span>
            <span className="text-[#9A8678] text-[10px] group-hover:text-[#36251D]">Team →</span>
          </div>
        </div>

        {/* 6. Salon Product Alerts */}
        <div
          onClick={() => onNavigateTab("inventory")}
          className="bg-[#FBF8F2] border border-[#D9C8B3] hover:border-[#F87171]/50 p-4 sm:p-5 rounded-2xl cursor-pointer group transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678]">
              Salon Product Alerts
            </span>
            <span
              className={`p-1.5 rounded-lg border border-[#D9C8B3] ${
                lowStockItems.length > 0 ? "bg-[#F87171]/10 text-[#F87171]" : "bg-[#10B981]/10 text-[#10B981]"
              }`}
            >
              <Boxes className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="font-mono text-xl sm:text-2xl mt-2.5 tracking-tight font-semibold tabular-nums">
            {lowStockItems.length > 0 ? (
              <span className="text-[#F87171]">{lowStockItems.length} Low</span>
            ) : (
              <span className="text-[#10B981]">Healthy</span>
            )}
          </div>
          <div className="flex items-center justify-between text-xs mt-3 pt-2.5 border-t border-[#D9C8B3]/80">
            <span className={`text-[10px] font-mono ${lowStockItems.length > 0 ? "text-[#F87171]" : "text-[#10B981]"}`}>
              {lowStockItems.length > 0 ? "Reorder needed" : "All SKUs safe"}
            </span>
            <span className="text-[#9A8678] font-mono text-[10px]">{inventory.length} SKUs</span>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* MAIN SPLIT: Live Stylist Chair Schedule & Productivity */}
      {/* ============================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Live Stylist Chair Schedule */}
        <div className="lg:col-span-7 bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
            <div className="flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-[#36251D]" />
              <h3 className="font-serif text-lg font-normal text-[#36251D] tracking-tight">
                Live Stylist Chair Schedule
              </h3>
            </div>
            <button
              onClick={() => onNavigateTab("calendar")}
              className="text-xs font-mono text-[#36251D] hover:underline flex items-center gap-1 cursor-pointer"
            >
              Full Calendar <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {appointments.length === 0 ? (
              <div className="text-center py-10 bg-[#E8D8C4] rounded-xl border border-dashed border-[#D9C8B3] p-6 space-y-2">
                <Clock className="w-8 h-8 text-[#9A8678] mx-auto" />
                <p className="text-xs text-[#756257]">No scheduled appointments for today yet.</p>
                <button
                  onClick={() => onNavigateTab("calendar")}
                  className="px-3 py-1.5 rounded-lg bg-[#36251D] text-[#F2E7D5] font-bold text-xs"
                >
                  Book Walk-in Appointment
                </button>
              </div>
            ) : (
              todayAppointments.map((apt, index) => {
                const chairNumber = apt.chairNumber || (index % Math.max(1, salon.chairs || 6)) + 1;
                return (
                  <div
                    key={apt.id}
                    className="p-3.5 rounded-xl border border-[#D9C8B3] bg-[#E8D8C4] hover:bg-[#E8D8C4] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      {/* Workstation / Chair Pill */}
                      <div className="w-16 text-center shrink-0">
                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] block mb-1">
                          Chair {chairNumber}
                        </span>
                        <span className="text-xs font-bold text-[#36251D] font-mono">
                          {apt.time}
                        </span>
                      </div>

                      <div className="h-8 w-px bg-[#E4CFB7] hidden sm:block" />

                      <div className="min-w-0">
                        <h4 className="text-xs font-semibold text-[#36251D] truncate">
                          {apt.serviceName}
                        </h4>
                        <p className="text-[11px] text-[#9A8678] mt-0.5 font-light">
                          Client: <span className="text-[#756257] font-normal">{apt.customerName}</span> • Stylist:{" "}
                          <span className="text-[#36251D] font-normal">{apt.staffName}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full uppercase tracking-wider border ${
                          apt.status === "Completed"
                            ? "bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30"
                            : apt.status === "In-Service"
                            ? "bg-[#36251D]/15 text-[#36251D] border-[#36251D]/30 animate-pulse"
                            : "bg-[#60A5FA]/15 text-[#60A5FA] border-[#60A5FA]/30"
                        }`}
                      >
                        {apt.status}
                      </span>

                      {apt.status === "In-Service" && (
                        <button
                          onClick={() => {
                            updateAppointmentStatus(apt.id, "Completed");
                          }}
                          className="px-2 py-1 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-[#F2E7D5] font-bold text-[10px] transition-colors"
                          title="Mark service finished"
                        >
                          Complete
                        </button>
                      )}

                      <button
                        onClick={() => onNavigateTab("pos")}
                        className="px-2 py-1 rounded-lg bg-[#E8D8C4] hover:bg-[#E4CFB7] text-[#36251D] text-[10px] border border-[#D9C8B3] transition-colors"
                        title="Checkout at POS"
                      >
                        Bill
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Stylist Productivity & Live Low Stock Alert */}
        <div className="lg:col-span-5 space-y-6">
          {/* Stylist Productivity */}
          <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
              <div className="flex items-center gap-2">
                <Scissors className="w-4 h-4 text-[#36251D]" />
                <h3 className="font-serif text-lg font-normal text-[#36251D]">
                  Stylist Productivity
                </h3>
              </div>
              {/* Date-Range Selector */}
              <div className="flex items-center gap-1 bg-[#E8D8C4] p-1 rounded-xl border border-[#D9C8B3] text-[10px] font-mono">
                {(["today", "week", "month"] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setProductivityRange(r)}
                    className={`px-2 py-0.5 rounded-lg uppercase transition-all ${
                      productivityRange === r
                        ? "bg-[#36251D] text-[#F2E7D5] font-bold"
                        : "text-[#9A8678] hover:text-[#36251D]"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {staff.map((st) => {
                const serverPerf = rangeReport?.staffPerformance?.find(
                  (sp: any) => sp.staffId === st.id || sp.staffName === st.name
                );
                const calculatedRevenue = Math.round(
                  serverPerf ? Number(serverPerf.revenue || 0) : Number(st.todayRevenue || 0)
                );
                const calculatedCommission = Math.round(
                  serverPerf
                    ? Number(serverPerf.commissionEarned || 0)
                    : Number(st.todayCommission || (calculatedRevenue * (st.commissionRate || 15)) / 100)
                );
                const calculatedServices = Number(
                  serverPerf ? serverPerf.servicesCount || 0 : st.todayServicesCount || 0
                );

                return (
                  <div
                    key={st.id}
                    className="flex items-center justify-between text-xs p-3 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] hover:border-[#D9C8B3] transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={st.avatar}
                        alt={st.name}
                        className="w-9 h-9 rounded-xl object-cover border border-[#D9C8B3] shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              (typeof (st as any).isOnline === "boolean" ? (st as any).isOnline : st.isClockedIn)
                                ? "bg-emerald-500"
                                : (st as any).outOfBounds
                                ? "bg-red-500"
                                : "bg-[#9A8678]"
                            }`}
                          />
                          <div className="font-semibold text-[#36251D] truncate">{st.name}</div>
                        </div>
                        <span className="text-[10px] text-[#9A8678] font-mono block">
                          {(st as any).outOfBounds
                            ? `Offline • Left ${(st as any).leftGeofenceLabel || "bounds"}`
                            : (typeof (st as any).isOnline === "boolean" && !(st as any).isOnline)
                            ? "Offline"
                            : `${calculatedServices} services • ${st.commissionRate}% comm`}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono text-[#36251D] font-semibold tabular-nums">
                        {formatCurrency(calculatedRevenue)}
                      </div>
                      <span className="text-[10px] text-[#10B981] font-mono tabular-nums">
                        +{formatCurrency(calculatedCommission)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Urgent Low Stock Alerts */}
          {lowStockItems.length > 0 && (
            <div className="bg-[#FBF8F2] border border-[#F87171]/30 rounded-2xl p-6 space-y-3.5 shadow-xl">
              <div className="flex items-center justify-between pb-2 border-b border-[#D9C8B3]">
                <h4 className="font-mono text-xs text-[#F87171] flex items-center gap-2 uppercase tracking-wider font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" /> Reorder Alerts ({lowStockItems.length})
                </h4>
                <button
                  onClick={() => onNavigateTab("inventory")}
                  className="text-xs text-[#36251D] hover:underline font-mono cursor-pointer"
                >
                  Restock →
                </button>
              </div>

              <div className="space-y-2">
                {lowStockItems.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-xs bg-[#E8D8C4] p-3 rounded-xl border border-[#D9C8B3]"
                  >
                    <div>
                      <span className="font-medium text-[#36251D] block truncate max-w-[200px]">
                        {formatRunningOutOfStockMessage(item)}
                      </span>
                      <span className="text-[10px] text-[#9A8678] font-mono">SKU: {item.sku}</span>
                    </div>
                    <span className="text-[11px] font-mono text-[#F87171] bg-[#F87171]/10 px-2 py-0.5 rounded-md border border-[#F87171]/20">
                      {item.currentStock} {item.unit} left
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ============================================================ */}
      {/* RECENT POS & FRONT DESK BILLS LEDGER                         */}
      {/* ============================================================ */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-6 space-y-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#D9C8B3]">
          <div className="flex items-center gap-2.5">
            <Receipt className="w-4 h-4 text-[#36251D]" />
            <div>
              <h3 className="font-serif text-lg font-normal text-[#36251D] tracking-tight">
                Recent POS &amp; Receptionist Bills
              </h3>
              <p className="text-[11px] text-[#9A8678]">
                Live front-desk &amp; counter checkout ledger • Click any bill to inspect receipt
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              try {
                sessionStorage.setItem("Ruvexi_pos_subtab", "history");
              } catch {}
              onNavigateTab("pos");
            }}
            className="text-xs font-mono text-[#36251D] hover:underline flex items-center gap-1 cursor-pointer"
          >
            Full Bill Ledger ({invoices.length}) <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentBills.length === 0 ? (
          <div className="text-center py-8 bg-[#E8D8C4] rounded-xl border border-dashed border-[#D9C8B3] p-6 space-y-2">
            <Receipt className="w-7 h-7 text-[#9A8678] mx-auto" />
            <p className="text-xs text-[#756257]">No bills recorded for this studio view yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recentBills.map((inv) => {
              const isPaid = String(inv.status || "").toLowerCase() === "paid";
              const itemSummary = Array.isArray(inv.items) && inv.items.length > 0
                ? inv.items.map((it: any) => `${it.name || "Service"}${(it.quantity || 1) > 1 ? ` x${it.quantity}` : ""}`).join(", ")
                : "Salon Billing";
              const branchName = branches.find((b) => b.id === inv.branchId)?.name;

              return (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => setSelectedInvoice(inv)}
                  className="text-left p-3.5 rounded-xl border border-[#D9C8B3] bg-[#E8D8C4] hover:border-[#36251D]/50 transition-all flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-[#36251D] truncate">
                        {inv.customerName || "Walk-in Guest"}
                      </span>
                      <span className="text-[10px] font-mono text-[#756257]">
                        {inv.invoiceNumber}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#756257] truncate">{itemSummary}</p>
                    <div className="flex items-center gap-2 flex-wrap text-[10px] font-mono text-[#9A8678]">
                      <span>{inv.paymentMethod || "CASH"}</span>
                      {(inv as any).verifiedByName && (
                        <span>• Billed by {(inv as any).verifiedByName}</span>
                      )}
                      {branchName && branches.length > 1 && <span>• {branchName}</span>}
                    </div>
                  </div>

                  <div className="text-right shrink-0 space-y-1">
                    <div className="font-mono text-sm font-bold text-[#36251D] tabular-nums">
                      {formatCurrency(inv.grandTotal ?? inv.total ?? 0)}
                    </div>
                    <span
                      className={`inline-block text-[9px] font-mono font-bold px-2 py-0.5 rounded-full uppercase border ${
                        isPaid
                          ? "bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30"
                          : "bg-[#A97843]/15 text-[#A97843] border-[#A97843]/30"
                      }`}
                    >
                      {inv.status || "paid"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selectedInvoice && (
        <InvoiceModal
          invoice={selectedInvoice}
          salon={salon}
          onClose={() => setSelectedInvoice(null)}
          onPaymentConfirmed={(updated) => setSelectedInvoice(updated)}
        />
      )}
    </div>
  );
}
