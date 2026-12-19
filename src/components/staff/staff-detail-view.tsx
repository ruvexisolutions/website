"use client";

import React, { useMemo, useState } from "react";
import { Staff, Invoice, Appointment } from "@/lib/ruvexi-context";
import { formatCurrency } from "@/lib/utils";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  DollarSign,
  Edit2,
  LogOut,
  Mail,
  MessageSquare,
  Percent,
  Phone,
  Receipt,
  Scissors,
  Sparkles,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";

type PeriodMode = "daily" | "weekly" | "monthly";

interface StaffDetailViewProps {
  member: Staff;
  branchName: string;
  invoices: Invoice[];
  appointments: Appointment[];
  feedbacks: any[];
  onBack: () => void;
  onToggleShift: (staffId: string) => void;
  onEditStaff?: (member: Staff) => void;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function getRecordDate(rec: { date?: string; createdAt?: string }): string {
  if (rec.date && /^\d{4}-\d{2}-\d{2}/.test(rec.date)) {
    return rec.date.slice(0, 10);
  }
  if (rec.createdAt && /^\d{4}-\d{2}-\d{2}/.test(rec.createdAt)) {
    return rec.createdAt.slice(0, 10);
  }
  return "";
}

function getMondayOfWeek(d: Date): Date {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

function getAttributedInvoiceAmount(inv: Invoice, member: Staff): {
  attributed: boolean;
  revenue: number;
  tip: number;
  serviceCount: number;
  itemNames: string[];
} {
  const items = Array.isArray(inv.items) ? inv.items : [];
  const matchedItems = items.filter((it) => {
    const list: Array<{ staffId?: string; staffName?: string }> = Array.isArray((it as any).staffList)
      ? (it as any).staffList
      : [];
    const inList = list.some(
      (st) =>
        (st.staffId && st.staffId === member.id) ||
        (st.staffName && st.staffName.toLowerCase() === member.name.toLowerCase())
    );
    return (
      inList ||
      (it.staffId && it.staffId === member.id) ||
      (it.staffName && it.staffName.toLowerCase() === member.name.toLowerCase())
    );
  });

  const invoiceLevelMatch =
    (inv.staffId && inv.staffId === member.id) ||
    (inv.staffName && inv.staffName.toLowerCase() === member.name.toLowerCase());

  const anyItemHasExplicitStaff = items.some((it) => {
    const list: Array<{ staffId?: string; staffName?: string }> = Array.isArray((it as any).staffList)
      ? (it as any).staffList
      : [];
    return (
      list.some((st) => Boolean(st.staffId || st.staffName)) ||
      Boolean(it.staffId || it.staffName)
    );
  });

  if (matchedItems.length > 0) {
    const totalInv = Number(inv.grandTotal ?? inv.total ?? inv.subtotal ?? 0);
    const tipTotal = Number((inv as any).tipAmount ?? (inv as any).tip ?? 0);
    const refundTotal = Number((inv as any).refundAmount ?? 0);
    const netExTip = Math.max(0, totalInv - tipTotal - refundTotal);
    const itemsSub = items.reduce(
      (sum, it) =>
        sum + Number(it.total ?? (Number(it.unitPrice ?? it.price ?? 0) * Number(it.quantity ?? it.qty ?? 1))),
      0
    );
    const baseSub = Number(inv.subtotal ?? itemsSub) || itemsSub;
    const netScale = baseSub > 0 ? netExTip / baseSub : 1;

    const rev = matchedItems.reduce((sum, it) => {
      if (String(it.type || "service").toLowerCase() === "membership") return sum;
      const fullAmt =
        Number(it.total ?? (Number(it.unitPrice ?? it.price ?? 0) * Number(it.quantity ?? it.qty ?? 1))) *
        netScale;
      const listLen = Array.isArray((it as any).staffList) && (it as any).staffList.length > 1
        ? (it as any).staffList.length
        : 1;
      return sum + Math.round((fullAmt / listLen) * 100) / 100;
    }, 0);
    const serviceCount = matchedItems.reduce(
      (sum, it) =>
        sum +
        (String(it.type || "service").toLowerCase() === "service"
          ? Number(it.quantity ?? it.qty ?? 1) || 1
          : 0),
      0
    );
    const tipShare = netExTip > 0 ? Math.round((tipTotal * rev) / netExTip) : 0;
    return {
      attributed: true,
      revenue: Math.round(rev * 100) / 100,
      tip: invoiceLevelMatch && !anyItemHasExplicitStaff ? tipTotal : tipShare,
      serviceCount: serviceCount || matchedItems.length,
      itemNames: matchedItems.map((it) => it.name),
    };
  }

  if (invoiceLevelMatch && (!anyItemHasExplicitStaff || items.length === 0)) {
    const tip = Number((inv as any).tipAmount ?? (inv as any).tip ?? 0);
    const refundTotal = Number((inv as any).refundAmount ?? 0);
    const rev = Math.max(0, Number(inv.grandTotal ?? inv.total ?? inv.subtotal ?? 0) - tip - refundTotal);
    const serviceCount = items.reduce(
      (sum, it) =>
        sum +
        (String(it.type || "service").toLowerCase() === "service"
          ? Number(it.quantity ?? it.qty ?? 1) || 1
          : 0),
      0
    );
    return {
      attributed: true,
      revenue: rev,
      tip,
      serviceCount: serviceCount || 1,
      itemNames: items.map((it) => it.name),
    };
  }

  return { attributed: false, revenue: 0, tip: 0, serviceCount: 0, itemNames: [] };
}

export function StaffDetailView({
  member,
  branchName,
  invoices,
  appointments,
  feedbacks,
  onBack,
  onToggleShift,
  onEditStaff,
}: StaffDetailViewProps) {
  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const [period, setPeriod] = useState<PeriodMode>("daily");
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);

  const anchorDate = useMemo(() => parseIsoDate(selectedDate), [selectedDate]);

  // All non-refunded invoices attributed to this staff member
  const staffInvoices = useMemo(() => {
    return invoices
      .filter((inv) => inv.status !== "refunded")
      .map((inv) => ({
        invoice: inv,
        date: getRecordDate(inv),
        ...getAttributedInvoiceAmount(inv, member),
      }))
      .filter((entry) => entry.attributed && entry.date);
  }, [invoices, member]);

  // All appointments attributed to this staff member
  const staffAppointments = useMemo(() => {
    return appointments
      .filter(
        (apt) =>
          (apt.staffId && apt.staffId === member.id) ||
          (apt.staffName && apt.staffName.toLowerCase() === member.name.toLowerCase()) ||
          (Array.isArray(apt.servicesList) &&
            apt.servicesList.some(
              (s) =>
                ((s as any).staffId && (s as any).staffId === member.id) ||
                s.staffName?.toLowerCase() === member.name.toLowerCase()
            ))
      )
      .map((apt) => ({
        appointment: apt,
        date: getRecordDate(apt),
      }))
      .filter((entry) => entry.date);
  }, [appointments, member]);

  // All feedbacks for this staff member
  const staffFeedbacks = useMemo(() => {
    return feedbacks.filter(
      (fb) =>
        (fb.staffId && fb.staffId === member.id) ||
        (fb.staffName && fb.staffName.toLowerCase() === member.name.toLowerCase())
    );
  }, [feedbacks, member]);

  // Date range bounds for the active period
  const { rangeStart, rangeEnd, rangeLabel } = useMemo(() => {
    if (period === "daily") {
      const formatted = anchorDate.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      return { rangeStart: selectedDate, rangeEnd: selectedDate, rangeLabel: formatted };
    }
    if (period === "weekly") {
      const mon = getMondayOfWeek(anchorDate);
      const sun = new Date(mon);
      sun.setDate(mon.getDate() + 6);
      const fmt = (d: Date) =>
        d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      return {
        rangeStart: toIsoDate(mon),
        rangeEnd: toIsoDate(sun),
        rangeLabel: `${fmt(mon)} – ${fmt(sun)}, ${sun.getFullYear()}`,
      };
    }
    const first = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1);
    const last = new Date(anchorDate.getFullYear(), anchorDate.getMonth() + 1, 0);
    return {
      rangeStart: toIsoDate(first),
      rangeEnd: toIsoDate(last),
      rangeLabel: anchorDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
    };
  }, [period, anchorDate, selectedDate]);

  // Period-filtered records
  const periodInvoices = useMemo(
    () => staffInvoices.filter((e) => e.date >= rangeStart && e.date <= rangeEnd),
    [staffInvoices, rangeStart, rangeEnd]
  );

  const periodAppointments = useMemo(
    () => staffAppointments.filter((e) => e.date >= rangeStart && e.date <= rangeEnd),
    [staffAppointments, rangeStart, rangeEnd]
  );

  const periodFeedbacks = useMemo(
    () =>
      staffFeedbacks.filter((fb) => {
        const d = getRecordDate(fb);
        return d ? d >= rangeStart && d <= rangeEnd : period === "monthly";
      }),
    [staffFeedbacks, rangeStart, rangeEnd, period]
  );

  // KPI calculations
  const kpis = useMemo(() => {
    const revenue = periodInvoices.reduce((s, e) => s + e.revenue, 0);
    const tips = periodInvoices.reduce((s, e) => s + e.tip, 0);
    const effRate = String((member as any).salaryType || "").toLowerCase() === "fixed_salary" ? 0 : (member.commissionRate ?? 0);
    const commission = Math.round((revenue * effRate) / 100);
    const completedApts = periodAppointments.filter(
      (a) => a.appointment.status === "completed" || a.appointment.status === "paid"
    ).length;
    const invoicedServices = periodInvoices.reduce((s, e) => s + (e.serviceCount || 0), 0);
    const totalServices = Math.max(invoicedServices, completedApts);
    const uniqueClients = new Set<string>();
    periodInvoices.forEach((e) => {
      if (e.invoice.customerId || e.invoice.customerName) {
        uniqueClients.add(e.invoice.customerId || e.invoice.customerName);
      }
    });
    periodAppointments.forEach((e) => {
      if (e.appointment.customerId || e.appointment.customerName) {
        uniqueClients.add(e.appointment.customerId || e.appointment.customerName);
      }
    });
    const avgRating =
      periodFeedbacks.length > 0
        ? (
            periodFeedbacks.reduce((s, f) => s + Number(f.rating || 5), 0) /
            periodFeedbacks.length
          ).toFixed(1)
        : member.rating
        ? String(member.rating)
        : "—";

    return {
      revenue,
      tips,
      commission,
      totalServices,
      appointmentsCount: periodAppointments.length,
      clientsCount: uniqueClients.size,
      avgRating,
    };
  }, [periodInvoices, periodAppointments, periodFeedbacks, member.commissionRate, member.rating]);

  // Day-by-day summary map for Weekly & Monthly drilldown
  const dailySummaryMap = useMemo(() => {
    const map: Record<
      string,
      { revenue: number; commission: number; tips: number; bills: number; appointments: number }
    > = {};
    const ensure = (d: string) => {
      if (!map[d]) {
        map[d] = { revenue: 0, commission: 0, tips: 0, bills: 0, appointments: 0 };
      }
      return map[d];
    };
    staffInvoices.forEach((e) => {
      const bucket = ensure(e.date);
      bucket.revenue += e.revenue;
      bucket.tips += e.tip;
      bucket.commission = Math.round((bucket.revenue * (member.commissionRate || 0)) / 100);
      bucket.bills += 1;
    });
    staffAppointments.forEach((e) => {
      const bucket = ensure(e.date);
      bucket.appointments += 1;
    });
    return map;
  }, [staffInvoices, staffAppointments, member.commissionRate]);

  // Weekly 7-day array
  const weekDays = useMemo(() => {
    const mon = getMondayOfWeek(anchorDate);
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(mon);
      d.setDate(mon.getDate() + idx);
      const iso = toIsoDate(d);
      return {
        iso,
        dayName: d.toLocaleDateString("en-IN", { weekday: "short" }),
        dateNum: d.getDate(),
        monthShort: d.toLocaleDateString("en-IN", { month: "short" }),
        stats: dailySummaryMap[iso] || {
          revenue: 0,
          commission: 0,
          tips: 0,
          bills: 0,
          appointments: 0,
        },
      };
    });
  }, [anchorDate, dailySummaryMap]);

  // Monthly calendar cells (Monday-first grid)
  const monthCells = useMemo(() => {
    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const leadingBlanks = (firstDay.getDay() + 6) % 7; // Mon=0 .. Sun=6
    const cells: Array<{
      iso: string | null;
      dayNum: number | null;
      stats?: { revenue: number; commission: number; tips: number; bills: number; appointments: number };
    }> = [];
    for (let i = 0; i < leadingBlanks; i++) {
      cells.push({ iso: null, dayNum: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      const iso = toIsoDate(d);
      cells.push({
        iso,
        dayNum: day,
        stats: dailySummaryMap[iso] || {
          revenue: 0,
          commission: 0,
          tips: 0,
          bills: 0,
          appointments: 0,
        },
      });
    }
    return cells;
  }, [anchorDate, dailySummaryMap]);

  const shiftPeriod = (direction: -1 | 1) => {
    const d = new Date(anchorDate);
    if (period === "daily") d.setDate(d.getDate() + direction);
    else if (period === "weekly") d.setDate(d.getDate() + direction * 7);
    else d.setMonth(d.getMonth() + direction);
    setSelectedDate(toIsoDate(d));
  };

  const openSpecificDay = (iso: string) => {
    setSelectedDate(iso);
    setPeriod("daily");
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Back Bar & Staff Profile Header */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-5 shadow-md space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3] text-xs font-bold text-[#36251D] transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Team
          </button>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider ${
                member.status === "clocked_in"
                  ? "bg-[#526B55]/15 text-[#526B55] border border-[#526B55]/30"
                  : member.status === "on_break"
                  ? "bg-[#A97843]/15 text-[#A97843] border border-[#A97843]/30"
                  : "bg-[#E8D8C4] text-[#756257] border border-[#D9C8B3]"
              }`}
            >
              {member.status === "clocked_in" && <CheckCircle2 className="w-3.5 h-3.5" />}
              {member.status === "on_break" && <Coffee className="w-3.5 h-3.5" />}
              {member.status === "clocked_out" && <LogOut className="w-3.5 h-3.5" />}
              {member.status === "clocked_in"
                ? "Clocked In"
                : member.status === "on_break"
                ? "On Break"
                : "Clocked Out"}
            </span>
            {onEditStaff && (
              <button
                type="button"
                onClick={() => onEditStaff(member)}
                className="px-3.5 py-1.5 text-xs font-bold bg-[#FFFDF9] hover:bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3] rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Edit2 className="w-3.5 h-3.5" />
                Edit Staff
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleShift(member.id)}
              className="px-3.5 py-1.5 text-xs font-bold bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5" />
              Toggle Shift
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[#D9C8B3]">
          <div className="flex items-center gap-4">
            {member.avatar ? (
              <img
                src={member.avatar}
                alt={member.name}
                className="w-16 h-16 rounded-2xl object-cover border border-[#D9C8B3] shadow-sm"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-[#36251D] text-[#F2E7D5] flex items-center justify-center font-serif font-bold text-xl border border-[#D9C8B3] shadow-sm shrink-0">
                {member.name ? member.name.slice(0, 2).toUpperCase() : "ST"}
              </div>
            )}
            <div>
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#36251D]">
                {member.name}
              </h2>
              <p className="text-xs font-bold text-[#756257] mt-0.5">
                {member.role} • {branchName}
              </p>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[#756257] mt-1.5">
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3 h-3" /> {member.phone || "No mobile"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3 h-3" /> {member.email || "No email"}
                </span>
                <span className="inline-flex items-center gap-1 text-[#36251D] font-bold">
                  <Percent className="w-3 h-3" /> {member.commissionRate}% Commission
                </span>
                {member.clockInTime && (
                  <span className="inline-flex items-center gap-1 text-[#526B55]">
                    <Clock className="w-3 h-3" /> Clocked in: {member.clockInTime}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Period Switcher + Date Navigator */}
          <div className="flex flex-col items-start sm:items-end gap-2">
            <div className="inline-flex p-1 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3]">
              {(["daily", "weekly", "monthly"] as PeriodMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPeriod(mode)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    period === mode
                      ? "bg-[#36251D] text-[#F2E7D5] shadow-sm"
                      : "text-[#756257] hover:text-[#36251D]"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftPeriod(-1)}
                className="p-1.5 rounded-lg bg-[#FFFDF9] hover:bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] cursor-pointer"
                aria-label="Previous period"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                aria-label="Select date"
                className="px-2.5 py-1 rounded-lg bg-[#FFFDF9] border border-[#D9C8B3] text-xs font-mono text-[#36251D]"
              />
              <button
                type="button"
                onClick={() => shiftPeriod(1)}
                className="p-1.5 rounded-lg bg-[#FFFDF9] hover:bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] cursor-pointer"
                aria-label="Next period"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              {selectedDate !== todayIso && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(todayIso)}
                  className="px-2.5 py-1 rounded-lg bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3] text-[11px] font-bold text-[#36251D] cursor-pointer"
                >
                  Today
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Active Period Banner */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#756257]">
          <Calendar className="w-4 h-4 text-[#36251D]" />
          <span>
            {period.toUpperCase()} PERFORMANCE — <strong className="text-[#36251D]">{rangeLabel}</strong>
          </span>
        </div>
        {period !== "daily" && (
          <span className="text-[11px] text-[#756257]">
            Click any day below to inspect full day details
          </span>
        )}
      </div>

      {/* 6-Card KPI Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl p-4">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678] flex items-center justify-between">
            Revenue <TrendingUp className="w-3.5 h-3.5 text-[#36251D]" />
          </div>
          <div className="text-xl font-mono font-bold text-[#36251D] mt-1.5">
            {formatCurrency(kpis.revenue)}
          </div>
        </div>
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl p-4">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678] flex items-center justify-between">
            Commission <DollarSign className="w-3.5 h-3.5 text-[#526B55]" />
          </div>
          <div className="text-xl font-mono font-bold text-[#526B55] mt-1.5">
            {formatCurrency(kpis.commission)}
          </div>
        </div>
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl p-4">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678] flex items-center justify-between">
            Tips <Sparkles className="w-3.5 h-3.5 text-[#A97843]" />
          </div>
          <div className="text-xl font-mono font-bold text-[#A97843] mt-1.5">
            {formatCurrency(kpis.tips)}
          </div>
        </div>
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl p-4">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678] flex items-center justify-between">
            Services <Scissors className="w-3.5 h-3.5 text-[#36251D]" />
          </div>
          <div className="text-xl font-mono font-bold text-[#36251D] mt-1.5">
            {kpis.totalServices}
          </div>
        </div>
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl p-4">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678] flex items-center justify-between">
            Clients <Users className="w-3.5 h-3.5 text-[#36251D]" />
          </div>
          <div className="text-xl font-mono font-bold text-[#36251D] mt-1.5">
            {kpis.clientsCount}
          </div>
        </div>
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl p-4">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678] flex items-center justify-between">
            Avg Rating <Star className="w-3.5 h-3.5 text-[#A97843]" />
          </div>
          <div className="text-xl font-mono font-bold text-[#36251D] mt-1.5">
            {kpis.avgRating}
          </div>
        </div>
      </div>

      {/* WEEKLY VIEW: 7 Clickable Day Cards */}
      {period === "weekly" && (
        <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-serif font-bold text-[#36251D]">
            Weekly Day-by-Day Breakdown (Click a day to inspect)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            {weekDays.map((wd) => {
              const isSelected = wd.iso === selectedDate;
              const isToday = wd.iso === todayIso;
              return (
                <button
                  key={wd.iso}
                  type="button"
                  onClick={() => openSpecificDay(wd.iso)}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D] shadow-md"
                      : "bg-[#FFFDF9] hover:bg-[#E8D8C4] text-[#36251D] border-[#D9C8B3]"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="font-bold uppercase">{wd.dayName}</span>
                    {isToday && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                          isSelected ? "bg-[#F2E7D5] text-[#36251D]" : "bg-[#36251D] text-[#F2E7D5]"
                        }`}
                      >
                        TODAY
                      </span>
                    )}
                  </div>
                  <div className="text-base font-serif font-bold mt-0.5">
                    {wd.dateNum} {wd.monthShort}
                  </div>
                  <div
                    className={`mt-3 pt-2 border-t text-[11px] font-mono space-y-1 ${
                      isSelected ? "border-[#756257]/40 text-[#E4CFB7]" : "border-[#D9C8B3] text-[#756257]"
                    }`}
                  >
                    <div className="flex justify-between">
                      <span>Rev</span>
                      <span className="font-bold">{formatCurrency(wd.stats.revenue)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Comm</span>
                      <span>{formatCurrency(wd.stats.commission)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Bills / Appts</span>
                      <span>
                        {wd.stats.bills} / {wd.stats.appointments}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* MONTHLY VIEW: Interactive Calendar Grid */}
      {period === "monthly" && (
        <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-serif font-bold text-[#36251D]">
            Monthly Activity Calendar (Click any date to open Day Detail)
          </h3>
          <div className="grid grid-cols-7 gap-2 text-center text-[10px] font-mono uppercase tracking-wider text-[#9A8678]">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {monthCells.map((cell, idx) => {
              if (!cell.iso || !cell.dayNum) {
                return <div key={`blank-${idx}`} className="h-20 rounded-xl bg-[#F2E7D5]/40" />;
              }
              const stats = cell.stats!;
              const hasActivity = stats.revenue > 0 || stats.appointments > 0 || stats.bills > 0;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => openSpecificDay(cell.iso!)}
                  className={`h-20 p-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    hasActivity
                      ? "bg-[#FFFDF9] hover:bg-[#E8D8C4] border-[#36251D]/40"
                      : "bg-[#FBF8F2] hover:bg-[#E8D8C4]/70 border-[#D9C8B3]"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-mono font-bold text-[#36251D]">{cell.dayNum}</span>
                    {isToday && (
                      <span className="w-2 h-2 rounded-full bg-[#36251D]" title="Today" />
                    )}
                  </div>
                  {hasActivity ? (
                    <div className="text-[10px] font-mono leading-tight">
                      <div className="font-bold text-[#526B55] truncate">
                        {formatCurrency(stats.revenue)}
                      </div>
                      <div className="text-[#756257] truncate">
                        {stats.bills}b · {stats.appointments}a
                      </div>
                    </div>
                  ) : (
                    <span className="text-[10px] text-[#9A8678]">—</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* DAILY DETAIL VIEW (Always shown in Daily mode) */}
      {period === "daily" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Day's Billing & Service Ledger */}
          <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-serif font-bold text-[#36251D] flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#36251D]" />
                Services & Billing Ledger ({periodInvoices.length})
              </h3>
              <span className="text-[11px] font-mono text-[#756257]">{selectedDate}</span>
            </div>

            {periodInvoices.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-center text-xs text-[#756257]">
                No invoices attributed to {member.name} on {selectedDate}.
              </div>
            ) : (
              <div className="space-y-2.5">
                {periodInvoices.map((entry) => {
                  const comm = Math.round((entry.revenue * (member.commissionRate || 0)) / 100);
                  return (
                    <div
                      key={entry.invoice.id}
                      className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#36251D] truncate">
                          {entry.invoice.customerName || "Walk-in Client"}
                        </div>
                        <div className="text-[11px] text-[#756257] truncate mt-0.5">
                          {entry.itemNames.join(", ") || "Salon Service"}
                        </div>
                        <div className="text-[10px] font-mono text-[#9A8678] mt-1">
                          {entry.invoice.invoiceNumber} • {entry.invoice.paymentMethod}
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-mono">
                        <div className="text-xs font-bold text-[#36251D]">
                          {formatCurrency(entry.revenue)}
                        </div>
                        <div className="text-[11px] text-[#526B55]">
                          +{formatCurrency(comm)} comm
                        </div>
                        {entry.tip > 0 && (
                          <div className="text-[10px] text-[#A97843]">
                            +{formatCurrency(entry.tip)} tip
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Day's Appointments & Feedback */}
          <div className="space-y-5">
            <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-serif font-bold text-[#36251D] flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#36251D]" />
                  Appointments ({periodAppointments.length})
                </h3>
                <span className="text-[11px] font-mono text-[#756257]">{selectedDate}</span>
              </div>

              {periodAppointments.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-center text-xs text-[#756257]">
                  No appointments scheduled for {member.name} on {selectedDate}.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {periodAppointments.map(({ appointment }) => (
                    <div
                      key={appointment.id}
                      className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#36251D] truncate">
                          {appointment.time || appointment.startTime} — {appointment.customerName}
                        </div>
                        <div className="text-[11px] text-[#756257] truncate mt-0.5">
                          {appointment.serviceName}
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3] shrink-0">
                        {String(appointment.status || "scheduled")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Client Feedback for the Day */}
            <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-serif font-bold text-[#36251D] flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#36251D]" />
                Client Feedback ({periodFeedbacks.length})
              </h3>
              {periodFeedbacks.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-xs text-[#756257]">
                  No client feedback recorded for this day.
                </div>
              ) : (
                <div className="space-y-2">
                  {periodFeedbacks.map((fb: any, i: number) => (
                    <div
                      key={fb.id || i}
                      className="p-3 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold text-[#36251D]">
                        <span>{fb.customerName || "Client"}</span>
                        <span className="font-mono text-[#A97843]">★ {fb.rating || 5}/5</span>
                      </div>
                      {fb.comment && <p className="text-[#756257]">{fb.comment}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
