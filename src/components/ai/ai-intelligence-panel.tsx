"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RuvexiApi } from "@/lib/api-client";
import { useRuvexi } from "@/lib/ruvexi-context";
import { formatCurrency } from "@/lib/utils";
import {
  Sparkles,
  Send,
  RefreshCw,
  TrendingUp,
  Users,
  Calendar,
  Package,
  AlertCircle,
  Lock,
} from "lucide-react";

interface AiOverviewState {
  business: any;
  customers: any;
  appointments: any;
  inventory: any;
  errors: Record<string, string>;
}

export function AiIntelligencePanel() {
  const { activeBranchId, hasFeature } = useRuvexi();
  const aiUnlocked = hasFeature("ai_suite");
  const [insights, setInsights] = useState<AiOverviewState>({
    business: null,
    customers: null,
    appointments: null,
    inventory: null,
    errors: {},
  });
  const [loading, setLoading] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [assistantResult, setAssistantResult] = useState<{
    answer: string;
    aiStatus?: string;
    aiProvider?: string | null;
    recommendations?: { title?: string; action?: string; rationale?: string }[];
    limitations?: string[];
    isError?: boolean;
  } | null>(null);
  const [asking, setAsking] = useState(false);

  const loadAiOverviews = useCallback(async () => {
    if (!aiUnlocked) return;
    setLoading(true);
    const branchParam = activeBranchId && activeBranchId !== "all" ? activeBranchId : undefined;
    try {
      const [biz, cust, apt, inv] = await Promise.allSettled([
        RuvexiApi.getAiInsightsOverview(branchParam),
        RuvexiApi.getAiCustomerOverview(branchParam),
        RuvexiApi.getAiAppointmentsOverview(branchParam),
        RuvexiApi.getAiInventoryOverview(branchParam),
      ]);
      const errors: Record<string, string> = {};
      if (biz.status === "rejected") errors.business = biz.reason?.message || "Unavailable";
      if (cust.status === "rejected") errors.customers = cust.reason?.message || "Unavailable";
      if (apt.status === "rejected") errors.appointments = apt.reason?.message || "Unavailable";
      if (inv.status === "rejected") errors.inventory = inv.reason?.message || "Unavailable";
      setInsights({
        business: biz.status === "fulfilled" ? biz.value : null,
        customers: cust.status === "fulfilled" ? cust.value : null,
        appointments: apt.status === "fulfilled" ? apt.value : null,
        inventory: inv.status === "fulfilled" ? inv.value : null,
        errors,
      });
    } finally {
      setLoading(false);
    }
  }, [activeBranchId, aiUnlocked]);

  useEffect(() => {
    loadAiOverviews();
  }, [loadAiOverviews]);

  const handleAskAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || asking || !aiUnlocked) return;
    setAsking(true);
    const branchParam = activeBranchId && activeBranchId !== "all" ? activeBranchId : undefined;
    try {
      const res = await RuvexiApi.postAiAssistantChat(prompt.trim(), undefined, branchParam);
      setAssistantResult({
        answer: res?.answer || res?.reply || res?.message || "No answer returned by the assistant.",
        aiStatus: res?.aiStatus,
        aiProvider: res?.aiProvider,
        recommendations: Array.isArray(res?.recommendations) ? res.recommendations : [],
        limitations: Array.isArray(res?.limitations) ? res.limitations : [],
        isError: false,
      });
    } catch (err: any) {
      setAssistantResult({
        answer: err?.message || "Unable to reach RUVEXI AI Assistant right now.",
        isError: true,
      });
    } finally {
      setAsking(false);
    }
  };

  if (!aiUnlocked) {
    return (
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#E8D8C4] flex items-center justify-center text-[#36251D] shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-[#36251D] text-base">
              RUVEXI AI Suite — Upgrade to Growth Studio
            </h3>
            <p className="text-xs text-[#756257] mt-0.5">
              Unlock Business, Customer, Appointment &amp; Stock Intelligence plus the Owner AI Assistant.
            </p>
          </div>
        </div>
        <Link
          href="/subscription"
          className="px-4 py-2 rounded-xl bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] text-xs font-bold text-center shrink-0"
        >
          View Packages
        </Link>
      </div>
    );
  }

  const bizMetrics = insights.business?.metrics;
  const bizGross = bizMetrics?.gross_paid_sales?.value;
  const bizInvoices = bizMetrics?.invoice_count?.value;
  const bizChange = bizMetrics?.gross_paid_sales?.change_percent;

  const custOv = insights.customers?.overview;
  const aptOv = insights.appointments?.overview;
  const invOv = insights.inventory?.overview;

  const invAlertCount =
    invOv != null
      ? Number(invOv.low_stock_count || 0) +
        Number(invOv.out_of_stock_count || 0) +
        Number(invOv.below_min_count || 0)
      : 0;

  return (
    <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-5 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#A97843]" />
          <h3 className="font-serif font-bold text-[#36251D] text-base">
            RUVEXI AI Intelligence &amp; Owner Assistant
          </h3>
        </div>
        <button
          type="button"
          onClick={loadAiOverviews}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3] text-xs font-bold text-[#36251D] cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh AI Insights
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        {/* Business Intelligence */}
        <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] space-y-1">
          <div className="text-[10px] font-mono uppercase text-[#9A8678] flex items-center justify-between">
            Business <TrendingUp className="w-3.5 h-3.5 text-[#36251D]" />
          </div>
          {bizMetrics ? (
            <>
              <div className="text-base font-bold font-mono text-[#36251D]">
                {formatCurrency(Number(bizGross || 0))}
              </div>
              <div className="text-[11px] text-[#756257]">
                {Number(bizInvoices || 0)} paid bills
                {typeof bizChange === "number"
                  ? ` · ${bizChange >= 0 ? "+" : ""}${bizChange.toFixed(1)}%`
                  : ""}
              </div>
            </>
          ) : (
            <div className="text-[11px] text-[#9A8678]">
              {loading ? "Loading..." : insights.errors.business || "No sales data yet"}
            </div>
          )}
        </div>

        {/* Customer Intelligence */}
        <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] space-y-1">
          <div className="text-[10px] font-mono uppercase text-[#9A8678] flex items-center justify-between">
            Customers <Users className="w-3.5 h-3.5 text-[#36251D]" />
          </div>
          {custOv ? (
            <>
              <div className="text-base font-bold font-mono text-[#36251D]">
                {Number(custOv.total_customers || 0)} clients
              </div>
              <div className="text-[11px] text-[#756257]">
                {Number(custOv.new_customers_period || 0)} new ·{" "}
                {Number(custOv.returning_customers_period || 0)} returning
              </div>
            </>
          ) : (
            <div className="text-[11px] text-[#9A8678]">
              {loading ? "Loading..." : insights.errors.customers || "No customer data yet"}
            </div>
          )}
        </div>

        {/* Appointment Intelligence */}
        <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] space-y-1">
          <div className="text-[10px] font-mono uppercase text-[#9A8678] flex items-center justify-between">
            Appointments <Calendar className="w-3.5 h-3.5 text-[#36251D]" />
          </div>
          {aptOv ? (
            <>
              <div className="text-base font-bold font-mono text-[#36251D]">
                {Number(aptOv.total_scheduled_in_period || 0)} scheduled
              </div>
              <div className="text-[11px] text-[#756257]">
                {Number(aptOv.completed_count || 0)} done ·{" "}
                {Number(aptOv.cancelled_count || 0)} cancelled
              </div>
            </>
          ) : (
            <div className="text-[11px] text-[#9A8678]">
              {loading ? "Loading..." : insights.errors.appointments || "No bookings yet"}
            </div>
          )}
        </div>

        {/* Inventory Intelligence */}
        <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] space-y-1">
          <div className="text-[10px] font-mono uppercase text-[#9A8678] flex items-center justify-between">
            Salon Products <Package className="w-3.5 h-3.5 text-[#36251D]" />
          </div>
          {invOv ? (
            <>
              <div className="text-base font-bold font-mono text-[#36251D]">
                {Number(invOv.total_items || 0)} items
              </div>
              <div className={`text-[11px] ${invAlertCount > 0 ? "text-[#9E3F35] font-semibold" : "text-[#526B55]"}`}>
                {invAlertCount > 0 ? `${invAlertCount} running low / out` : "Stock healthy"}
              </div>
            </>
          ) : (
            <div className="text-[11px] text-[#9A8678]">
              {loading ? "Loading..." : insights.errors.inventory || "No stock items yet"}
            </div>
          )}
        </div>
      </div>

      <form onSubmit={handleAskAssistant} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          aria-label="Ask RUVEXI AI Assistant"
          placeholder="Ask AI about revenue trends, top stylists, or low stock..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="flex-1 px-3.5 py-2 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-xs text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D]"
        />
        <button
          type="submit"
          disabled={asking || !prompt.trim()}
          className="px-4 py-2 rounded-xl bg-[#36251D] hover:bg-[#241710] disabled:opacity-40 text-[#F2E7D5] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          {asking ? "Asking..." : "Ask AI"}
        </button>
      </form>

      {assistantResult && (
        <div
          className={`p-3.5 rounded-xl border text-xs space-y-2 ${
            assistantResult.isError
              ? "bg-rose-500/10 border-rose-500/30 text-[#9E3F35]"
              : "bg-[#FFFDF9] border-[#D9C8B3] text-[#36251D]"
          }`}
        >
          <div className="flex items-start gap-2 whitespace-pre-wrap">
            {assistantResult.isError && <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
            <span className="flex-1">{assistantResult.answer}</span>
          </div>
          {assistantResult.aiStatus && !assistantResult.isError && (
            <div className="text-[10px] font-mono uppercase text-[#9A8678]">
              Status: {assistantResult.aiStatus}
              {assistantResult.aiProvider ? ` · Provider: ${assistantResult.aiProvider}` : ""}
            </div>
          )}
          {assistantResult.recommendations && assistantResult.recommendations.length > 0 && (
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#756257]">
              {assistantResult.recommendations.map((rec, i) => (
                <li key={i}>
                  <span className="font-semibold text-[#36251D]">{rec.title || rec.action}</span>
                  {rec.rationale ? ` — ${rec.rationale}` : ""}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
