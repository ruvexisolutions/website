"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRuvexi } from "@/lib/ruvexi-context";
import { RuvexiApi } from "@/lib/api-client";
import { filterByBranch, useBranchScope } from "@/lib/branch-scope";
import { formatCurrency, downloadCsvFile, parseBackendDate } from "@/lib/utils";
import { AiIntelligencePanel } from "./ai/ai-intelligence-panel";
import {
  BarChart3,
  TrendingUp,
  Receipt,
  CreditCard,
  QrCode,
  Banknote,
  Split,
  Calendar,
  Printer,
  FileSpreadsheet,
  Users,
  Percent,
  Download,
  Building2,
  Sparkles,
} from "lucide-react";

export function ReportsView({ activeBranch }: { activeBranch?: string } = {}) {
  const { user, salon, invoices: rawInvoices, staff: rawStaff } = useRuvexi();
  const { branches, effectiveBranchId, isUserLocked } = useBranchScope(user, activeBranch, salon.branch);

  const invoices = useMemo(
    () => filterByBranch(rawInvoices as any[], effectiveBranchId, branches.length, isUserLocked),
    [rawInvoices, effectiveBranchId, branches.length, isUserLocked]
  );
  const staff = useMemo(
    () => filterByBranch(rawStaff as any[], effectiveBranchId, branches.length, isUserLocked),
    [rawStaff, effectiveBranchId, branches.length, isUserLocked]
  );

  const [dateFilter, setDateFilter] = useState<"today" | "week" | "month">("month");
  const [serverSummary, setServerSummary] = useState<any>(null);
  const invoiceSyncKey = useMemo(
    () => invoices.map((inv) => `${inv.id}:${inv.status}`).join("|"),
    [invoices]
  );

  useEffect(() => {
    let active = true;
    setServerSummary(null);
    RuvexiApi.getReportsSummary(dateFilter, effectiveBranchId)
      .then((res) => {
        if (active && res?.metrics) {
          setServerSummary(res);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [dateFilter, invoiceSyncKey, effectiveBranchId]);

  const paidInvoices = useMemo(
    () => invoices.filter((i) => String(i.status || "").toLowerCase() === "paid"),
    [invoices]
  );

  const localStats = useMemo(() => {
    const now = Date.now();
    const cutoffMs =
      dateFilter === "today"
        ? new Date().setHours(0, 0, 0, 0)
        : dateFilter === "week"
          ? now - 7 * 86400_000
          : now - 30 * 86400_000;

    const scoped = paidInvoices.filter((inv) => {
      const ts = inv.createdAt ? new Date(inv.createdAt).getTime() : NaN;
      return Number.isNaN(ts) || ts >= cutoffMs;
    });

    const gross = scoped.reduce((acc, inv) => acc + (inv.grandTotal || inv.total || 0), 0);
    const discounts = scoped.reduce((acc, inv) => acc + (inv.discountAmount || inv.discount || 0), 0);
    const gst = scoped.reduce((acc, inv) => acc + (inv.taxAmount || inv.gstAmount || 0), 0);

    let srvRev = 0;
    let retailRev = 0;
    let upi = 0;
    let card = 0;
    let cash = 0;
    let split = 0;

    scoped.forEach((inv) => {
      const amt = inv.grandTotal || inv.total || 0;
      const pm = String(inv.paymentMethod || "").toLowerCase();
      if (pm.includes("split")) split += amt;
      else if (pm.includes("upi")) upi += amt;
      else if (pm.includes("card")) card += amt;
      else if (pm.includes("cash")) cash += amt;
      else upi += amt;

      inv.items?.forEach((item: any) => {
        const line = (item.price || item.unitPrice || 0) * (item.quantity || 1);
        if (item.type === "product") retailRev += line;
        else srvRev += line;
      });
    });

    return {
      grossRevenue: gross,
      discounts,
      gst,
      invoicesCount: scoped.length,
      avgTicket: scoped.length ? Math.round(gross / scoped.length) : 0,
      serviceRevenue: srvRev,
      productRevenue: retailRev,
      upi,
      card,
      cash,
      split,
    };
  }, [paidInvoices, dateFilter]);

  const totalGrossRevenue = serverSummary?.metrics?.grossRevenue ?? localStats.grossRevenue;
  const totalGst = serverSummary?.metrics?.taxTotal ?? localStats.gst;
  const totalDiscounts = serverSummary?.metrics?.totalDiscounts ?? localStats.discounts;
  const invoicesCount = serverSummary?.metrics?.invoicesCount ?? localStats.invoicesCount;
  const avgTicket = Math.round(serverSummary?.metrics?.averageTicketSize ?? localStats.avgTicket);
  const netProfit = serverSummary?.metrics?.netProfit;

  const totalServiceRevenue = serverSummary?.categoryBreakdown?.serviceRevenue ?? localStats.serviceRevenue;
  const totalRetailRevenue = serverSummary?.categoryBreakdown?.productRevenue ?? localStats.productRevenue;
  const catTotal = Math.max(1, totalServiceRevenue + totalRetailRevenue);
  const servicePct = Math.round((totalServiceRevenue / catTotal) * 100);
  const retailPct = Math.max(0, 100 - servicePct);

  const upiTotal = serverSummary?.paymentBreakdown?.UPI ?? localStats.upi;
  const cardTotal = serverSummary?.paymentBreakdown?.Card ?? localStats.card;
  const cashTotal = serverSummary?.paymentBreakdown?.Cash ?? localStats.cash;
  const splitTotal = serverSummary?.paymentBreakdown?.Split ?? localStats.split;

  const staffRows: Array<{
    id: string;
    name: string;
    role: string;
    avatar?: string;
    servicesCount: number;
    commissionRate: number;
    revenue: number;
    commissionEarned: number;
  }> = serverSummary?.staffPerformance
    ? serverSummary.staffPerformance.map((sp: any) => {
        const stObj = staff.find((s) => s.id === sp.staffId || s.name === sp.staffName);
        return {
          id: sp.staffId,
          name: sp.staffName,
          role: sp.role || stObj?.role || "Stylist",
          avatar: stObj?.avatar,
          servicesCount: sp.servicesCount || 0,
          commissionRate: sp.commissionRate ?? 0,
          revenue: sp.revenue || 0,
          tipsEarned: sp.tipsEarned || 0,
          commissionEarned: sp.commissionEarned || 0,
        };
      })
    : staff.map((st) => ({
        id: st.id,
        name: st.name,
        role: st.role || "Stylist",
        avatar: st.avatar,
        servicesCount: st.todayServicesCount || 0,
        commissionRate: st.commissionRate ?? 0,
        revenue: st.todayRevenue || 0,
        tipsEarned: 0,
        commissionEarned: st.todayCommission || 0,
      }));

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    const nowMs = Date.now();
    const cutoffMs =
      dateFilter === "today"
        ? new Date().setHours(0, 0, 0, 0)
        : dateFilter === "week"
        ? nowMs - 7 * 86400000
        : nowMs - 30 * 86400000;
    const filteredInvs = invoices.filter((i) => {
      const dt = parseBackendDate(i.paidAt || i.createdAt || i.date);
      return dt ? dt.getTime() >= cutoffMs : false;
    });
    downloadCsvFile(
      `Ruvexi_sales_report_${dateFilter}_${new Date().toISOString().split("T")[0]}.csv`,
      ["InvoiceNumber", "Date", "Customer", "Status", "PaymentMethod", "Subtotal", "Discount", "Refund", "Total"],
      filteredInvs.map((i) => [
        i.invoiceNumber,
        i.date || i.createdAt || "",
        i.customerName,
        i.status || "paid",
        i.paymentMethod,
        i.subtotal,
        i.discount || i.discountAmount || 0,
        (i as any).refundAmount || 0,
        i.total || i.grandTotal || 0,
      ])
    );
  };

  const handleExportStaffCSV = () => {
    downloadCsvFile(
      `Ruvexi_staff_sales_${dateFilter}_${new Date().toISOString().split("T")[0]}.csv`,
      ["StaffName", "Role", "ServicesCount", "CommissionRatePercent", "RevenueINR", "TipsINR", "CommissionEarnedINR"],
      staffRows.map((st: any) => [
        st.name || "",
        st.role || "",
        st.servicesCount,
        st.commissionRate,
        st.revenue,
        st.tipsEarned || 0,
        st.commissionEarned,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-5 sm:p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#36251D]/10 border border-[#36251D]/30 flex items-center justify-center text-[#36251D] shadow-lg shadow-[#FACC15]/5 shrink-0">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-serif font-bold text-[#36251D] tracking-tight">
                Sales & Tax Intelligence
              </h1>
            </div>
            <p className="text-xs text-[#9A8678] mt-0.5">
              Daily revenue ledger • Payment tender settlement • Staff commission distribution
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-[#E8D8C4] p-1 rounded-xl border border-[#D9C8B3]">
            {(["today", "week", "month"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setDateFilter(r)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-mono uppercase transition-all cursor-pointer ${
                  dateFilter === r
                    ? "bg-[#36251D] text-[#F2E7D5] font-bold"
                    : "text-[#756257] hover:text-[#36251D]"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] hover:bg-[#E4CFB7] text-[#36251D] font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Sales CSV
          </button>
          <button
            onClick={handleExportStaffCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] hover:bg-[#E4CFB7] text-[#36251D] font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
            title="Download Staff Sales & Commission breakdown CSV"
          >
            <Download className="w-3.5 h-3.5" /> Staff Sales CSV
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs rounded-xl shadow-md shadow-[#FACC15]/10 transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print Ledger
          </button>
        </div>
      </div>

      {/* Primary KPI Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-5 rounded-xl">
          <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider block">
            Gross Billed Revenue ({dateFilter})
          </span>
          <h3 className="text-2xl font-mono font-bold text-[#36251D] mt-1">
            {formatCurrency(totalGrossRevenue)}
          </h3>
          <span className="text-[11px] text-emerald-400 font-mono mt-2 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            {netProfit !== undefined ? `Net after expenses: ${formatCurrency(netProfit)}` : `${invoicesCount} paid invoices`}
          </span>
        </div>

        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-5 rounded-xl">
          <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider block">
            Average Ticket Size
          </span>
          <h3 className="text-2xl font-mono font-bold text-[#36251D] mt-1">
            {formatCurrency(avgTicket)}
          </h3>
          <span className="text-[11px] text-[#9A8678] font-mono mt-2 block">
            Across {invoicesCount} settled bills
          </span>
        </div>

        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-5 rounded-xl">
          <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider block">
            Platform Tax Rate
          </span>
          <h3 className="text-2xl font-mono font-bold text-[#36251D] mt-1">
            0% (No GST)
          </h3>
          <span className="text-[11px] text-[#9A8678] font-mono mt-2 block">
            Clean direct pricing enabled
          </span>
        </div>

        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-5 rounded-xl">
          <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider block">
            Total Privilege Vouchers
          </span>
          <h3 className="text-2xl font-mono font-bold text-amber-400 mt-1">
            {formatCurrency(totalDiscounts)}
          </h3>
          <span className="text-[11px] text-[#9A8678] font-mono mt-2 block">
            Customer retention promotions
          </span>
        </div>
      </div>

      {/* Two Column Section: Payment Mode Breakdown & Revenue Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Payment Tender Settlement */}
        <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-6 rounded-2xl space-y-4 shadow-xl">
          <h3 className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-[#36251D]" />
            Payment Mode Settlement Distribution
          </h3>

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-[#36251D] text-xs">UPI & Dynamic QR</h4>
                  <span className="text-[11px] text-[#9A8678] font-mono">0% Merchant Fee</span>
                </div>
              </div>
              <span className="font-mono font-bold text-[#36251D] text-sm">
                {formatCurrency(upiTotal)}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/30">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-[#36251D] text-xs">Credit & Debit Cards</h4>
                  <span className="text-[11px] text-[#9A8678] font-mono">Visa / Mastercard / RuPay</span>
                </div>
              </div>
              <span className="font-mono font-bold text-[#36251D] text-sm">
                {formatCurrency(cardTotal)}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/30">
                  <Banknote className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-[#36251D] text-xs">Physical Cash Register</h4>
                  <span className="text-[11px] text-[#9A8678] font-mono">Counter Tender</span>
                </div>
              </div>
              <span className="font-mono font-bold text-[#36251D] text-sm">
                {formatCurrency(cashTotal)}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/30">
                  <Split className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-[#36251D] text-xs">Multi-Tender Split Pay</h4>
                  <span className="text-[11px] text-[#9A8678] font-mono">Combined Tenders</span>
                </div>
              </div>
              <span className="font-mono font-bold text-[#36251D] text-sm">
                {formatCurrency(splitTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Revenue Mix: Salon Services vs Homecare Products */}
        <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-6 rounded-2xl space-y-4 shadow-xl">
          <h3 className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#36251D]" />
            Revenue Category Split
          </h3>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span className="text-[#756257]">Salon Treatment Services</span>
                <span className="text-[#36251D] font-mono">
                  {formatCurrency(totalServiceRevenue)} ({servicePct}%)
                </span>
              </div>
              <div className="w-full bg-[#E8D8C4] h-2.5 rounded-full overflow-hidden border border-[#D9C8B3]">
                <div className="bg-[#36251D] h-full rounded-full transition-all" style={{ width: `${servicePct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span className="text-[#756257]">Homecare Product Sales</span>
                <span className="text-[#36251D] font-mono">
                  {formatCurrency(totalRetailRevenue)} ({retailPct}%)
                </span>
              </div>
              <div className="w-full bg-[#E8D8C4] h-2.5 rounded-full overflow-hidden border border-[#D9C8B3]">
                <div className="bg-emerald-400 h-full rounded-full transition-all" style={{ width: `${retailPct}%` }} />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] text-xs">
              <h4 className="font-bold text-[#36251D]">Homecare Upsell Insight</h4>
              <p className="text-[#9A8678] mt-1 leading-relaxed">
                Top performing salons maintain a 15–20% homecare product ratio. Encourage stylists to suggest take-home hair care following chemical services.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Staff Commission Distribution Leaderboard */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-6 rounded-2xl space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif font-bold text-[#36251D] text-base">
              Stylist & Artist Performance Leaderboard
            </h3>
            <p className="text-xs text-[#9A8678]">
              Individual billings, assigned treatments, and credited commissions
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-[#36251D] bg-[#E8D8C4] px-3 py-1 rounded-xl border border-[#D9C8B3]">
            {staff.length} Artists Credited
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#E8D8C4] text-[#9A8678] font-mono text-[11px] uppercase tracking-wider border-b border-[#D9C8B3]">
              <tr>
                <th className="py-3 px-4">Artist Name & Specialty</th>
                <th className="py-3 px-4">Services Done</th>
                <th className="py-3 px-4">Commission Rate</th>
                <th className="py-3 px-4 text-right">Today's Revenue</th>
                <th className="py-3 px-4 text-right">Commission Earned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9C8B3]">
              {staffRows.map((st) => (
                <tr key={st.id} className="hover:bg-[#E8D8C4] transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      {st.avatar ? (
                        <img
                          src={st.avatar}
                          alt={st.name}
                          className="w-7 h-7 rounded-full object-cover border border-[#D9C8B3]"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-[#E8D8C4] border border-[#D9C8B3] flex items-center justify-center text-[11px] font-bold text-[#36251D]">
                          {st.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <span className="font-bold text-[#36251D] block">{st.name}</span>
                        <span className="text-[10px] text-[#9A8678]">{st.role}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-[#756257]">
                    {st.servicesCount} treatments
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-[#36251D]">
                    {st.commissionRate}%
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-[#36251D]">
                    {formatCurrency(st.revenue)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400">
                    {formatCurrency(st.commissionEarned)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AiIntelligencePanel />
    </div>
  );
}
