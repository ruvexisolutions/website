"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { useRuvexi } from "@/lib/ruvexi-context";
import { RuvexiApi } from "@/lib/api-client";
import { filterByBranch, useBranchScope } from "@/lib/branch-scope";
import { formatCurrency } from "@/lib/utils";
import {
  formatRunningOutOfStockMessage,
  getStockPercentage,
  isInventoryRunningOutOfStock,
} from "@/lib/inventory-alerts";
import {
  askSalonCopilot,
  generateSalonCopilotInsights,
  generateReviewReply,
} from "@/lib/gemini-ai";
import {
  TrendingUp,
  Users,
  DollarSign,
  Scissors,
  Star,
  Award,
  Calendar,
  Clock,
  Boxes,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  Phone,
  Percent,
  Sparkles,
  ChevronRight,
  ShoppingBag,
  HeartHandshake,
  BarChart3,
  Flame,
  BadgeAlert,
  Send,
  Bot,
  Lightbulb,
  RotateCcw,
  Check,
  CornerDownLeft,
  MessageSquare,
  Crown,
  Smile,
  ThumbsUp,
  Heart,
} from "lucide-react";

interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  time: string;
  quickAction?: {
    label: string;
    actionType: "reorder" | "promo" | "staff";
  };
}

export function SalonOwnerView() {
  const { user, activeBranchId, staff: rawStaff, services, inventory, invoices: rawInvoices, appointments: rawAppointments, customers, salon, showToast, feedbacks } =
    useRuvexi();
  const { branches, effectiveBranchId, isUserLocked } = useBranchScope(user, activeBranchId, salon.branch);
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

  // Time toggle: This Week vs This Month
  const [timeRange, setTimeRange] = useState<"week" | "month">("month");
  const isMonth = timeRange === "month";
  const [reportData, setReportData] = useState<any>(null);
  const invoiceSyncKey = useMemo(
    () => invoices.map((inv) => `${inv.id}:${inv.status}`).join("|"),
    [invoices]
  );

  useEffect(() => {
    let active = true;
    RuvexiApi.getReportsSummary(timeRange, effectiveBranchId)
      .then((res) => {
        if (active && res?.metrics) setReportData(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [timeRange, invoiceSyncKey, effectiveBranchId]);

  const paidInvoices = invoices.filter((inv) => String(inv.status || "").toLowerCase() === "paid");
  const localRevenue = paidInvoices.reduce((acc, inv) => acc + (inv.grandTotal || inv.total || 0), 0);
  const repeatCustomersCount = customers.filter((c) => Number(c.totalVisits || c.visitsCount || 0) > 1).length;
  const repeatClientPercentage = reportData?.metrics?.repeatClientPercentage ?? (customers.length ? Math.round((repeatCustomersCount / customers.length) * 100) : 0);

  const totalMonthRevenue = reportData?.metrics?.grossRevenue ?? localRevenue;
  const totalAppointmentsCount = reportData?.metrics?.appointmentsCount ?? appointments.length;
  const avgBillSize = Math.round(
    reportData?.metrics?.averageTicketSize ??
      (paidInvoices.length ? localRevenue / paidInvoices.length : 0)
  );

  // Staff performance from server summary or real state
  const workerAnalytics = staff.map((s) => {
    const serverPerf = reportData?.staffPerformance?.find(
      (sp: any) => sp.staffId === s.id || sp.staffName === s.name
    );
    const servicesGiven = serverPerf ? Number(serverPerf.servicesCount || 0) : Number(s.todayServicesCount || 0);
    const revenueGenerated = serverPerf ? Number(serverPerf.revenue || 0) : Number(s.todayRevenue || 0);
    const commissionEarned = serverPerf
      ? Number(serverPerf.commissionEarned || 0)
      : Math.round((revenueGenerated * (s.commissionRate || 15)) / 100);
    const topService = s.specialty?.[0] || s.role || "Signature Service";

    return {
      ...s,
      servicesGiven,
      customersHandled: servicesGiven,
      revenueGenerated,
      commissionEarned,
      topService,
    };
  });

  // Derive top & slow services from real server breakdown or invoice history
  const localServiceCounts: Record<string, { bookings: number; revenue: number }> = {};
  paidInvoices.forEach((inv) => {
    (inv.items || []).forEach((itm: any) => {
      if (itm.type === "product") return;
      const key = itm.name || "Salon Service";
      const prev = localServiceCounts[key] || { bookings: 0, revenue: 0 };
      localServiceCounts[key] = {
        bookings: prev.bookings + Number(itm.quantity || 1),
        revenue: prev.revenue + Number(itm.price || 0) * Number(itm.quantity || 1),
      };
    });
  });

  const realServiceRank = reportData?.serviceBreakdown?.topServices?.length
    ? reportData.serviceBreakdown.topServices
    : Object.entries(localServiceCounts)
        .map(([name, val]) => ({ name, ...val }))
        .sort((a, b) => b.revenue - a.revenue);

  const totalFeedbackCount = reportData?.feedbackSummary?.count ?? feedbacks.length;
  const computedAvgRating =
    reportData?.feedbackSummary?.averageRating ||
    (feedbacks.length
      ? Math.round((feedbacks.reduce((sum, f) => sum + Number(f.rating || f.serviceRating || 0), 0) / feedbacks.length) * 10) / 10
      : 0);

  const friendlyReviewsCount = feedbacks.filter(
    (f) =>
      Number(f.friendlinessRating || 0) >= 4 ||
      (Array.isArray(f.tags) && f.tags.some((t: string) => /friendly|polite/i.test(t)))
  ).length;
  const friendlinessPct = totalFeedbackCount > 0 ? Math.round((friendlyReviewsCount / feedbacks.length) * 100) : null;
  const avgServiceQuality = feedbacks.length
    ? Math.round((feedbacks.reduce((sum, f) => sum + Number(f.serviceRating || f.rating || 0), 0) / feedbacks.length) * 10) / 10
    : computedAvgRating;
  const avgAmbience = feedbacks.length
    ? Math.round((feedbacks.reduce((sum, f) => sum + Number(f.ambienceRating || f.rating || 0), 0) / feedbacks.length) * 10) / 10
    : computedAvgRating;

  const feedbackTagStats = (() => {
    if (!feedbacks.length) return [] as { tag: string; count: number; pct: number }[];
    const counts: Record<string, number> = {};
    feedbacks.forEach((f) => {
      const list = Array.isArray(f.tags) ? f.tags : [];
      list.forEach((tag: string) => {
        const clean = String(tag || "").trim();
        if (clean) counts[clean] = (counts[clean] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([tag, count]) => ({
        tag,
        count,
        pct: Math.round((count / feedbacks.length) * 100),
      }));
  })();

  const bestServices = (realServiceRank.length
    ? realServiceRank.slice(0, 4)
    : services.slice(0, 4).map((s) => ({ name: s.name, category: s.category, bookings: 0, revenue: 0 }))
  ).map((s: any, i: number) => ({
    id: `srv_b_${i}`,
    name: s.name,
    category: s.category || "Salon Service",
    bookings: s.bookings || 0,
    revenue: s.revenue || 0,
    rating: computedAvgRating,
    trend: s.bookings > 0 ? `${s.bookings} billed` : "Available in menu",
    tag: i === 0 ? "Top Earner" : "Active",
  }));

  const slowServicesRaw = reportData?.serviceBreakdown?.slowServices?.length
    ? reportData.serviceBreakdown.slowServices
    : realServiceRank.length > 3
      ? [...realServiceRank].reverse().slice(0, 3)
      : [];

  const slowServices = slowServicesRaw.map((s: any, i: number) => ({
    id: `srv_w_${i}`,
    name: s.name,
    category: s.category || "Salon Service",
    bookings: s.bookings || 0,
    revenue: s.revenue || 0,
    rating: computedAvgRating,
    issue: `${s.bookings || 0} bookings in selected period`,
    ownerTip: "Feature in WhatsApp offers or bundle with top treatments.",
  }));

  const lowStockItems = inventory.filter((i) => isInventoryRunningOutOfStock(i));

  // Chatbot State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "msg_1",
      sender: "ai",
      text: `Hello ${salon.name.split(" ")[0]} Director! 👋 I am your Ruvexi AI Business Advisor (powered by Google Gemini). Ask me anything about your revenue, stylists, best-selling services, or inventory stock levels and I will provide instant data-backed answers!`,
      time: "Just now",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [isAiThinking, setIsAiThinking] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Gemini AI Strategic Insights State
  const [copilotInsights, setCopilotInsights] = useState<string | null>(null);
  const [isGeneratingInsights, setIsGeneratingInsights] = useState(false);

  const handleGenerateCopilotInsights = async () => {
    setIsGeneratingInsights(true);
    try {
      const topSrvNames = bestServices.map((b: any) => b.name);
      const res = await generateSalonCopilotInsights({
        revenue: totalMonthRevenue,
        invoicesCount: totalAppointmentsCount,
        topServices: topSrvNames,
        slowDay: "Tuesday & Wednesday afternoon",
      });
      if (res.insight) {
        setCopilotInsights(res.insight);
        showToast("AI Revenue Optimization Strategy generated!");
      } else {
        setCopilotInsights(
          `• Current gross revenue stands at ${formatCurrency(totalMonthRevenue)} across ${totalAppointmentsCount} appointments.\n` +
          `• ${topSrvNames.length ? `Top active services: ${topSrvNames.join(", ")}.` : "Add and bill services to unlock service rankings."}\n` +
          `• ${lowStockItems.length ? `${lowStockItems.length} salon product(s) need restocking soon.` : "Salon product stock levels are currently above alert thresholds."}`
        );
        showToast("Generated live summary from current workspace metrics.");
      }
    } catch (e) {
      setCopilotInsights(
        `• Revenue recorded: ${formatCurrency(totalMonthRevenue)} (${totalAppointmentsCount} appointments).\n` +
        `• Low-stock alerts: ${lowStockItems.length} item(s).`
      );
    } finally {
      setIsGeneratingInsights(false);
    }
  };

  const quickQuestions = [
    "Who is our top-earning stylist?",
    "Which service brings the most revenue?",
    "Which service is performing worst?",
    "What salon products are low on stock?",
    "How can I boost sales on slow Tuesdays?",
    "What is our customer retention rate?",
  ];

  const handleSendChat = async (questionText?: string) => {
    const query = (questionText || chatInput).trim();
    if (!query) return;

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      sender: "user",
      text: query,
      time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }),
    };

    setChatMessages((prev) => [...prev, userMsg]);
    if (!questionText) setChatInput("");
    setIsAiThinking(true);

    try {
      const staffSummary = workerAnalytics
        .slice(0, 3)
        .map(
          (s) =>
            `${s.name}: ${formatCurrency(s.revenueGenerated)} (${s.customersHandled} clients, ${s.rating}★)`
        )
        .join("; ");
      const topServicesStr = bestServices
        .slice(0, 3)
        .map((b: any) => `${b.name} (${formatCurrency(b.revenue)})`)
        .join(", ");
      const lowStockStr =
        lowStockItems.length > 0
          ? lowStockItems.map((i) => formatRunningOutOfStockMessage(i)).join(", ")
          : "All salon products in stock";

      const aiResult = await askSalonCopilot(query, {
        salonName: salon.name,
        revenue: totalMonthRevenue,
        appointments: totalAppointmentsCount,
        staffInfo: staffSummary,
        topServices: topServicesStr,
        lowStockInfo: lowStockStr,
        repeatRate: repeatClientPercentage,
      });

      if (aiResult.answer) {
        const aiMsg: ChatMessage = {
          id: `ai_${Date.now()}`,
          sender: "ai",
          text: aiResult.answer,
          time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }),
          quickAction: query.toLowerCase().includes("stock")
            ? { label: "Order Stock via WhatsApp", actionType: "reorder" }
            : query.toLowerCase().includes("tuesday") || query.toLowerCase().includes("slow")
            ? { label: "Draft WhatsApp Bundle", actionType: "promo" }
            : undefined,
        };
        setChatMessages((prev) => [...prev, aiMsg]);
        setIsAiThinking(false);
        return;
      }
    } catch (err) {
      console.warn("Gemini copilot query failed, using fallback:", err);
    }

    // Heuristic fallback if Gemini is offline or unconfigured
    const q = query.toLowerCase();
    let aiResponse = "";
    let quickAction: ChatMessage["quickAction"] | undefined = undefined;

    if (q.includes("stylist") || q.includes("worker") || q.includes("staff") || q.includes("who")) {
      const topStylist = [...workerAnalytics].sort((a, b) => b.revenueGenerated - a.revenueGenerated)[0];
      aiResponse = topStylist
        ? `👑 **Top Earner:** **${topStylist.name}** generated **${formatCurrency(
            topStylist.revenueGenerated
          )}** across **${topStylist.customersHandled} services** (primary specialty: ${topStylist.topService}).`
        : "No staff performance records are logged for this period yet.";
      quickAction = { label: "View Staff Ledger", actionType: "staff" };
    } else if (
      q.includes("most revenue") ||
      q.includes("best service") ||
      q.includes("top service") ||
      q.includes("highest")
    ) {
      const topSrv = bestServices[0];
      aiResponse = topSrv
        ? `⭐ **Highest Revenue Service:** **${topSrv.name}** recorded **${formatCurrency(
            topSrv.revenue
          )}** across **${topSrv.bookings} bookings**.`
        : "No billed services have been recorded for this period yet.";
      quickAction = { label: "Create Promo Bundle", actionType: "promo" };
    } else if (
      q.includes("worst") ||
      q.includes("slow") ||
      q.includes("least") ||
      q.includes("low demand")
    ) {
      const s0 = slowServices[0];
      const s1 = slowServices[1];
      aiResponse = s0
        ? `⚠️ **Lowest Demand Service:** **${s0.name}** (${s0.bookings} bookings)${
            s1 ? ` and **${s1.name}** (${s1.bookings} bookings)` : ""
          }.\n\n💡 **Action:** Consider bundling slow-moving treatments into your next WhatsApp promo campaign.`
        : "Not enough service billing history yet to identify low-demand treatments.";
      quickAction = { label: "Draft WhatsApp Bundle", actionType: "promo" };
    } else if (
      q.includes("stock") ||
      q.includes("product") ||
      q.includes("inventory") ||
      q.includes("shampoo") ||
      q.includes("cream")
    ) {
      if (lowStockItems.length > 0) {
        const names = lowStockItems.map((i) => formatRunningOutOfStockMessage(i)).join("; ");
        aiResponse = `📦 **Running Out of Stock Alert:** ${names}. Reordering is recommended before weekend rush.`;
        quickAction = { label: "Order Stock via WhatsApp", actionType: "reorder" };
      } else {
        aiResponse = `📦 **All Stock Healthy:** All inventory products are above minimum threshold levels today.`;
      }
    } else if (
      q.includes("retention") ||
      q.includes("repeat") ||
      q.includes("come back") ||
      q.includes("loyal")
    ) {
      aiResponse = `🔁 **Customer Retention:** **${repeatClientPercentage}%** of recorded clients have multiple visits (${repeatCustomersCount} repeat client(s) out of ${customers.length}).`;
    } else if (
      q.includes("feedback") ||
      q.includes("rating") ||
      q.includes("friendliness") ||
      q.includes("improve") ||
      q.includes("review")
    ) {
      aiResponse = `⭐ **Customer Feedback Numbers:** \n• **Overall Salon Rating:** ${computedAvgRating > 0 ? `${computedAvgRating}★` : "No ratings yet"} across ${totalFeedbackCount} verified reviews.`;
      quickAction = { label: "View Feedback Board", actionType: "staff" };
    } else if (
      q.includes("tuesday") ||
      q.includes("slow day") ||
      q.includes("boost") ||
      q.includes("increase sales") ||
      q.includes("more clients")
    ) {
      aiResponse = `💡 **Midweek Boost Strategy:** Send a targeted WhatsApp offer (*"Midweek Pamper Pass"*) to rebooking clients via your WhatsApp Templates hub to lift Tuesday–Wednesday chair occupancy.`;
      quickAction = { label: "Draft Tuesday Offer", actionType: "promo" };
    } else if (q.includes("revenue") || q.includes("sales") || q.includes("money") || q.includes("earnings")) {
      aiResponse = `💰 **Revenue Summary (${timeRange}):** Your salon recorded **${formatCurrency(
        totalMonthRevenue
      )}** across **${totalAppointmentsCount} appointments**, with an average ticket size of **${formatCurrency(
        avgBillSize
      )}** per settled bill.`;
    } else {
      aiResponse = `📊 **${salon.name} Insights:** ${staff.length} active staff members, ${repeatClientPercentage}% repeat clientele, and ${lowStockItems.length} low-stock alerts. Ask about staff sales, top treatments, or inventory alerts.`;
    }

    const aiMsg: ChatMessage = {
      id: `ai_${Date.now()}`,
      sender: "ai",
      text: aiResponse,
      time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }),
      quickAction,
    };

    setChatMessages((prev) => [...prev, aiMsg]);
    setIsAiThinking(false);
  };

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isAiThinking]);

  return (
    <div className="space-y-6">
      {/* Top Banner - Salon Owner Master Dashboard */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-6 sm:p-8 rounded-2xl shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8D8C4] text-[#36251D] text-xs font-mono font-bold border border-[#D9C8B3]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Owner Console • {salon.name}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight text-[#36251D]">
              Business & Worker Intelligence
            </h1>
            <p className="text-xs sm:text-sm text-[#9A8678] max-w-2xl">
              Track services given by each stylist, multi-chair yields, best vs slow services, and query the Salon AI Advisor.
            </p>
          </div>

          {/* Time range switcher: This Week vs This Month */}
          <div className="flex items-center bg-[#E8D8C4] border border-[#D9C8B3] p-1.5 rounded-xl self-start lg:self-auto text-xs">
            <button
              onClick={() => setTimeRange("week")}
              className={`px-4 py-2 rounded-lg font-bold transition-all cursor-pointer ${
                timeRange === "week"
                  ? "bg-[#36251D] text-[#F2E7D5] shadow-md"
                  : "text-[#756257] hover:text-[#36251D]"
              }`}
            >
              This Week
            </button>
            <button
              onClick={() => setTimeRange("month")}
              className={`px-4 py-2 rounded-lg font-bold transition-all cursor-pointer ${
                timeRange === "month"
                  ? "bg-[#36251D] text-[#F2E7D5] shadow-md"
                  : "text-[#756257] hover:text-[#36251D]"
              }`}
            >
              This Month
            </button>
          </div>
        </div>
      </div>

      {/* 4 Top KPI Cards for the Salon Owner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revenue */}
        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-5 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider">
              {isMonth ? "Monthly Sales Pacing" : "Weekly Sales Pacing"}
            </span>
            <span className="p-2 rounded-lg bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3]">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-mono font-bold text-[#36251D] mt-2">
            {formatCurrency(totalMonthRevenue)}
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-xs font-mono font-bold text-emerald-400">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>{paidInvoices.length} Paid Bills ({timeRange})</span>
          </div>
        </div>

        {/* Total Appointments / Customers Handled */}
        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-5 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider">
              {isMonth ? "Monthly Client Count" : "Weekly Client Count"}
            </span>
            <span className="p-2 rounded-lg bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3]">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-mono font-bold text-[#36251D] mt-2">
            {totalAppointmentsCount} Clients
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-xs font-mono text-[#756257]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#36251D]" />
            <span>Avg Bill: {formatCurrency(avgBillSize)}</span>
          </div>
        </div>

        {/* Repeat Customer Retention */}
        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-5 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider">
              Repeat Client Rate
            </span>
            <span className="p-2 rounded-lg bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3]">
              <HeartHandshake className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-mono font-bold text-[#36251D] mt-2">
            {repeatClientPercentage}% Returning
          </div>
          <p className="text-xs text-[#9A8678] mt-2 font-mono">
            68 of 100 clients return within 40 days
          </p>
        </div>

        {/* Salon Stock Health */}
        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-5 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider">
              Low Stock Warnings
            </span>
            <span
              className={`p-2 rounded-lg border ${
                lowStockItems.length > 0 ? "bg-rose-500/10 text-rose-400 border-rose-500/30" : "bg-[#E8D8C4] text-emerald-400 border-[#D9C8B3]"
              }`}
            >
              <Boxes className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-mono font-bold text-[#36251D] mt-2">
            {lowStockItems.length} Items Low
          </div>
          <p className="text-xs font-mono mt-2 text-rose-400">
            {lowStockItems.length > 0 ? "Reorder needed soon" : "All products well stocked"}
          </p>
        </div>
      </div>

      {/* GEMINI AI REVENUE OPTIMIZER & STRATEGY PANEL */}
      <div className="bg-gradient-to-r from-[#121212] to-[#181818] border border-[#36251D]/30 p-6 rounded-2xl shadow-xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#36251D]/10 border border-[#36251D]/40 text-[#36251D] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-[#36251D]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-serif font-bold text-[#36251D]">
                  Gemini AI Revenue Copilot & Growth Optimizer
                </h3>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#36251D]/20 text-[#36251D] border border-[#36251D]/30">
                  Google Gemini 1.5
                </span>
              </div>
              <p className="text-xs text-[#756257]">
                Run instant AI audit on your seat occupancy, ticket sizes, and slow slots to unlock incremental salon profit.
              </p>
            </div>
          </div>

          <button
            onClick={handleGenerateCopilotInsights}
            disabled={isGeneratingInsights}
            className="px-4 py-2 bg-[#36251D] hover:bg-[#241710] disabled:opacity-50 text-[#F2E7D5] font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 self-start sm:self-auto cursor-pointer shrink-0"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isGeneratingInsights ? "animate-spin" : ""}`} />
            <span>{isGeneratingInsights ? "Analyzing Ledger..." : "Generate AI Growth Strategies"}</span>
          </button>
        </div>

        {copilotInsights && (
          <div className="mt-3 p-4 rounded-xl bg-[#F2E7D5]/80 border border-[#D9C8B3] text-xs text-[#36251D] space-y-2 whitespace-pre-line leading-relaxed font-sans animate-in fade-in">
            <div className="text-[11px] font-mono font-bold text-[#36251D] uppercase tracking-wider flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Gemini Strategic Action Plan:</span>
            </div>
            {copilotInsights}
          </div>
        )}
      </div>

      {/* SALON OWNER AI CHATBOT SECTION */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-6 rounded-2xl space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#D9C8B3]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#36251D]/10 border border-[#36251D]/30 text-[#36251D] flex items-center justify-center shadow-md">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-serif font-bold text-[#36251D]">
                  Salon Owner AI Advisor
                </h2>
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3]">
                  <Sparkles className="w-3 h-3 text-[#36251D]" />
                  Live Chatbot
                </span>
              </div>
              <p className="text-xs text-[#9A8678]">
                Ask concise questions about your stylists, sales, services, or inventory and get instant answers.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              setChatMessages([
                {
                  id: "msg_reset",
                  sender: "ai",
                  text: `Chat cleared! What would you like to ask about your salon operations?`,
                  time: "Just now",
                },
              ]);
              showToast("Chatbot reset to initial state.");
            }}
            className="text-xs font-mono text-[#9A8678] hover:text-[#36251D] flex items-center gap-1 self-start sm:self-auto px-2.5 py-1 rounded-lg border border-[#D9C8B3] hover:bg-[#E8D8C4] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear Chat</span>
          </button>
        </div>

        {/* 1-Tap Quick Question Chips */}
        <div className="space-y-1.5">
          <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider block">
            Tap to ask instantly:
          </span>
          <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-thin">
            {quickQuestions.map((qText) => (
              <button
                key={qText}
                onClick={() => handleSendChat(qText)}
                className="px-3 py-1.5 rounded-lg bg-[#E8D8C4] border border-[#D9C8B3] hover:border-[#36251D]/40 hover:bg-[#E8D8C4] text-[#756257] hover:text-[#36251D] text-xs font-medium whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5 text-[#36251D] shrink-0" />
                <span>{qText}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Messages Stream Box */}
        <div className="bg-[#F2E7D5] rounded-xl border border-[#D9C8B3] p-4 space-y-3.5 max-h-80 overflow-y-auto">
          {chatMessages.map((msg) => {
            const isUser = msg.sender === "user";
            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"} animate-in fade-in duration-200`}
              >
                {!isUser && (
                  <div className="w-7 h-7 rounded-lg bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] flex items-center justify-center shrink-0 text-xs font-bold">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-xl rounded-xl px-4 py-3 text-xs leading-relaxed ${
                    isUser
                      ? "bg-[#36251D] text-[#F2E7D5] font-bold"
                      : "bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3]"
                  }`}
                >
                  <div className="whitespace-pre-line font-sans">{msg.text}</div>

                  {msg.quickAction && (
                    <div className="mt-2.5 pt-2 border-t border-[#D9C8B3] flex items-center gap-2">
                      <button
                        onClick={() => {
                          if (msg.quickAction?.actionType === "reorder") {
                            showToast("Purchase order drafted for supplier!");
                          } else if (msg.quickAction?.actionType === "promo") {
                            showToast("Midweek Pamper Pass campaign queued!");
                          } else {
                            showToast("Viewing stylist ledger.");
                          }
                        }}
                        className="px-3 py-1 bg-[#E8D8C4] hover:bg-[#E4CFB7] text-[#36251D] border border-[#D9C8B3] font-bold text-[11px] rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>{msg.quickAction.label}</span>
                      </button>
                    </div>
                  )}

                  <div
                    className={`text-[9px] mt-1 text-right font-mono ${
                      isUser ? "text-[#F2E7D5]/70" : "text-[#9A8678]"
                    }`}
                  >
                    {msg.time}
                  </div>
                </div>

                {isUser && (
                  <div className="w-7 h-7 rounded-lg bg-[#36251D] text-[#F2E7D5] flex items-center justify-center shrink-0 text-xs font-bold">
                    <Crown className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {isAiThinking && (
            <div className="flex gap-3 justify-start animate-in fade-in">
              <div className="w-7 h-7 rounded-lg bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 animate-spin" />
              </div>
              <div className="bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl px-4 py-2.5 text-xs text-[#9A8678] flex items-center gap-2 font-mono">
                <span className="w-2 h-2 rounded-full bg-[#36251D] animate-ping"></span>
                <span>AI is analyzing salon ledger...</span>
              </div>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendChat();
          }}
          className="flex items-center gap-2 pt-1"
        >
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Ask a concise question (e.g. 'Which service brings the most revenue?' or 'What is our retention rate?')"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="w-full pl-4 pr-10 py-3 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-xs font-medium text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D]"
            />
          </div>
          <button
            type="submit"
            disabled={!chatInput.trim() || isAiThinking}
            className="px-5 py-3 bg-[#36251D] hover:bg-[#241710] disabled:opacity-50 text-[#F2E7D5] font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <span>Ask</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>

      {/* SECTION 1: WORKER PERFORMANCE */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-6 rounded-2xl space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#D9C8B3]">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-serif font-bold text-[#36251D]">Worker Performance & Sales</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3] text-xs font-mono">
                {timeRange === "month" ? "Per Month" : "Per Week"}
              </span>
            </div>
            <p className="text-xs text-[#9A8678] mt-0.5">
              See exactly how many services each worker gave, how many clients they served, and how much money they brought to your salon.
            </p>
          </div>
        </div>

        {/* Worker Table */}
        <div className="overflow-x-auto rounded-xl border border-[#D9C8B3]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#E8D8C4] border-b border-[#D9C8B3] text-[#9A8678] font-mono uppercase text-[10px] tracking-wider">
                <th className="py-3.5 px-4">Worker / Stylist</th>
                <th className="py-3.5 px-4">Services Given</th>
                <th className="py-3.5 px-4">Customers Handled</th>
                <th className="py-3.5 px-4">Revenue Generated</th>
                <th className="py-3.5 px-4">Commission Earned</th>
                <th className="py-3.5 px-4">Top Specialty Service</th>
                <th className="py-3.5 px-4 text-center">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27272A] font-medium">
              {workerAnalytics.map((w) => (
                <tr key={w.id} className="hover:bg-[#E8D8C4] transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={w.avatar}
                        alt={w.name}
                        className="w-9 h-9 rounded-lg object-cover border border-[#D9C8B3] shrink-0"
                      />
                      <div>
                        <div className="font-bold text-[#36251D] text-xs">{w.name}</div>
                        <div className="text-[10px] text-[#9A8678]">{w.role}</div>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="font-bold text-[#36251D] text-sm font-mono">
                      {w.servicesGiven}
                    </div>
                    <div className="text-[10px] text-[#9A8678] font-mono">completed</div>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="font-bold text-[#36251D] text-sm font-mono">
                      {w.customersHandled}
                    </div>
                    <div className="text-[10px] text-[#9A8678] font-mono">clients in chair</div>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="font-bold text-[#36251D] text-sm font-mono">
                      {formatCurrency(w.revenueGenerated)}
                    </div>
                    <div className="text-[10px] text-emerald-400 font-mono">
                      {isMonth ? "Monthly total" : "Weekly total"}
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="font-bold text-[#36251D] text-xs font-mono">
                      {formatCurrency(w.commissionEarned)}
                    </div>
                    <div className="text-[10px] text-[#9A8678] font-mono">
                      Rate: {w.commissionRate}%
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-full bg-[#E8D8C4] text-[#756257] border border-[#D9C8B3] text-[11px] font-mono font-bold">
                      {w.topService}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] font-bold text-xs font-mono">
                      <Star className="w-3 h-3 fill-[#FACC15]" />
                      <span>{w.rating}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 2: BEST SERVICES VS WORST SERVICES */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* BEST SERVICES */}
        <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-6 rounded-2xl space-y-4 shadow-xl">
          <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-bold">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-serif font-bold text-sm sm:text-base text-[#36251D]">
                  Best Performing Services
                </h3>
                <p className="text-[11px] text-[#9A8678]">
                  Highest bookings & maximum revenue for your salon.
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              Top Earners
            </span>
          </div>

          <div className="space-y-3">
            {bestServices.map((bs: any, index: number) => (
              <div
                key={bs.id}
                className="p-3.5 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] hover:border-emerald-500/40 transition-all flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] flex items-center justify-center font-bold text-xs font-mono shrink-0">
                    #{index + 1}
                  </div>
                  <div>
                    <div className="font-bold text-xs text-[#36251D]">{bs.name}</div>
                    <div className="text-[10px] text-[#9A8678] font-mono flex items-center gap-2 mt-0.5">
                      <span>{bs.category}</span>
                      <span>•</span>
                      <span className="text-emerald-400">{bs.trend}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-mono font-bold text-[#36251D] text-xs">
                    {formatCurrency(bs.revenue)}
                  </div>
                  <div className="text-[10px] text-[#9A8678] font-mono">
                    {bs.bookings} bookings
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* WORST / SLOW SERVICES */}
        <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-6 rounded-2xl space-y-4 shadow-xl">
          <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-[#36251D]/30 text-[#36251D] flex items-center justify-center font-bold">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-serif font-bold text-sm sm:text-base text-[#36251D]">
                  Slow / Underperforming Services
                </h3>
                <p className="text-[11px] text-[#9A8678]">
                  Services with lowest demand & practical owner advice.
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3]">
              Needs Attention
            </span>
          </div>

          <div className="space-y-3">
            {slowServices.map((ss: any, index: number) => (
              <div
                key={ss.id}
                className="p-3.5 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] hover:border-[#36251D]/40 transition-all space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-xs text-[#36251D]">{ss.name}</div>
                    <div className="text-[10px] text-[#9A8678] font-mono">
                      {ss.category} • {ss.issue}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-[#36251D] text-xs font-mono">
                      {formatCurrency(ss.revenue)}
                    </div>
                    <div className="text-[10px] text-rose-400 font-mono">
                      Only {ss.bookings} bookings
                    </div>
                  </div>
                </div>

                <div className="p-2 rounded-lg bg-[#F2E7D5] border border-[#D9C8B3] text-[11px] text-[#756257] flex items-start gap-1.5 font-medium">
                  <span className="font-bold text-[#36251D] shrink-0 font-mono">💡 Advice:</span>
                  <span>{ss.ownerTip}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 3: SALON STOCK OVERVIEW */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-6 rounded-2xl space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#D9C8B3]">
          <div>
            <h3 className="font-serif font-bold text-sm sm:text-base text-[#36251D]">
              Salon Products &amp; Stock Alerts
            </h3>
            <p className="text-xs text-[#9A8678]">
              Check shampoo bottles, hair color tubes, and homecare creams so your stylists never run out.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              const itemsToOrder = lowStockItems.length ? lowStockItems : inventory.slice(0, 5);
              const lines = itemsToOrder
                .map((i) => `• ${i.name} (Current: ${i.currentStock} ${i.unit || "units"})`)
                .join("\n");
              const msg = `Hello Supplier,\nPlease send a restock quote for *${salon.name}*:\n${lines || "• Standard salon supplies"}`;
              window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
              showToast("WhatsApp stock reorder draft opened!");
            }}
            className="px-4 py-2 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Order Stock via WhatsApp</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {inventory.slice(0, 6).map((item) => {
            const isLow = isInventoryRunningOutOfStock(item);
            const pctLeft = getStockPercentage(item);
            return (
              <div
                key={item.id}
                className={`p-4 rounded-xl border transition-all ${
                  isLow
                    ? "bg-[#E8D8C4] border-rose-500/40"
                    : "bg-[#E8D8C4] border-[#D9C8B3]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-[#E8D8C4] text-[#756257] border border-[#D9C8B3]">
                    {item.usageType === "Retail Sale" ? "Homecare Product" : "Salon Product"}
                  </span>
                  {isLow ? (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center gap-1 animate-pulse">
                      <AlertTriangle className="w-3 h-3" /> Running Out ({pctLeft}%)
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      In Stock
                    </span>
                  )}
                </div>

                <div className="mt-3">
                  <div className="font-bold text-xs text-[#36251D] truncate">
                    {item.name}
                  </div>
                  <div className="text-[10px] text-[#9A8678] font-mono">{item.brand}</div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-[#D9C8B3] font-mono">
                  <div>
                    <span className="text-[#9A8678] text-[10px] block">Current Units</span>
                    <span
                      className={`font-bold text-sm ${
                        isLow ? "text-rose-400" : "text-[#36251D]"
                      }`}
                    >
                      {item.currentStock} {item.unit}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[#9A8678] text-[10px] block">Min Limit</span>
                    <span className="font-bold text-[#756257] text-sm">
                      {item.minThreshold} {item.unit}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 4: CLIENT FEEDBACK & RATINGS */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-6 rounded-2xl space-y-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#D9C8B3]">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-serif font-bold text-base sm:text-lg text-[#36251D]">
                Customer Feedback & Staff Ratings
              </h3>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                Live WhatsApp Feed
              </span>
            </div>
            <p className="text-xs text-[#9A8678] mt-0.5">
              Ratings and notes tapped by clients right after their visit from WhatsApp bills.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-[#9A8678]">Total Reviews:</span>
            <span className="px-3 py-1 rounded-full bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] font-mono font-bold text-xs">
              {totalFeedbackCount} Verified
            </span>
          </div>
        </div>

        {/* 4 Scoreboard Numbers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] space-y-1">
            <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider block">
              Overall Salon Rating
            </span>
            <div className="flex items-center gap-2">
              <span className="text-2xl sm:text-3xl font-mono font-bold text-[#36251D]">
                {computedAvgRating > 0 ? computedAvgRating.toFixed(1) : "—"}
              </span>
              <div className="flex text-[#36251D]">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-4 h-4 ${
                      s <= Math.round(computedAvgRating) ? "fill-[#FACC15]" : "text-[#27272A]"
                    }`}
                  />
                ))}
              </div>
            </div>
            <p className="text-[11px] text-[#9A8678] font-mono">
              {totalFeedbackCount > 0 ? `From ${totalFeedbackCount} submitted reviews` : "Awaiting first client review"}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] space-y-1">
            <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider block">
              Staff Friendliness Score
            </span>
            <div className="text-2xl sm:text-3xl font-mono font-bold text-emerald-400">
              {friendlinessPct !== null ? `${friendlinessPct}%` : "—"}
            </div>
            <p className="text-[11px] text-emerald-400 font-mono flex items-center gap-1">
              <Smile className="w-3.5 h-3.5" />
              <span>{friendlinessPct !== null ? "Positive staff ratings" : "No reviews yet"}</span>
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] space-y-1">
            <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider block">
              Stylist Service Quality
            </span>
            <div className="text-2xl sm:text-3xl font-mono font-bold text-[#36251D]">
              {avgServiceQuality > 0 ? `${avgServiceQuality.toFixed(1)} ★` : "—"}
            </div>
            <p className="text-[11px] text-[#9A8678] font-mono">
              {feedbacks.length ? "From client service ratings" : "Awaiting ratings"}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] space-y-1">
            <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider block">
              Salon Hygiene & Ambience
            </span>
            <div className="text-2xl sm:text-3xl font-mono font-bold text-[#36251D]">
              {avgAmbience > 0 ? `${avgAmbience.toFixed(1)} ★` : "—"}
            </div>
            <p className="text-[11px] text-[#9A8678] font-mono">
              {feedbacks.length ? "From client ambience ratings" : "Awaiting ratings"}
            </p>
          </div>
        </div>

        {/* Worker-by-Worker Customer Feedback Table */}
        <div className="space-y-3">
          <h4 className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider">
            Worker-by-Worker Client Satisfaction
          </h4>

          <div className="overflow-x-auto rounded-xl border border-[#D9C8B3]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#E8D8C4] border-b border-[#D9C8B3] text-[#9A8678] font-mono uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Worker / Stylist</th>
                  <th className="py-3 px-4">Service Rating</th>
                  <th className="py-3 px-4">Staff Friendliness</th>
                  <th className="py-3 px-4">Total Reviews</th>
                  <th className="py-3 px-4">Latest Client Feedback</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A] font-medium">
                {workerAnalytics.map((w) => {
                  const workerFeedback = feedbacks.filter(
                    (f) => String(f.staffName || "").toLowerCase() === String(w.name || "").toLowerCase()
                  );
                  const workerAvg = workerFeedback.length
                    ? (
                        workerFeedback.reduce((sum, f) => sum + Number(f.rating || f.serviceRating || 0), 0) /
                        workerFeedback.length
                      ).toFixed(1)
                    : w.rating
                    ? String(w.rating)
                    : "—";
                  const workerFriendlyPct = workerFeedback.length
                    ? `${Math.round(
                        (workerFeedback.filter((f) => Number(f.friendlinessRating || f.rating || 0) >= 4).length /
                          workerFeedback.length) *
                          100
                      )}% Friendly`
                    : "—";
                  const latestTagOrComment =
                    workerFeedback[0]?.tags?.[0] || workerFeedback[0]?.comment || "No reviews yet";
                  return (
                    <tr key={w.id} className="hover:bg-[#E8D8C4] transition-colors">
                      <td className="py-3 px-4 font-bold text-[#36251D] flex items-center gap-2.5">
                        {w.avatar ? (
                          <img src={w.avatar} alt={w.name} className="w-7 h-7 rounded-lg object-cover border border-[#D9C8B3]" />
                        ) : (
                          <div className="w-7 h-7 rounded-lg bg-[#36251D] text-[#F2E7D5] flex items-center justify-center text-[11px] font-bold">
                            {(w.name || "S").charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span>{w.name}</span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center gap-1 font-mono font-bold text-[#36251D] bg-[#E8D8C4] border border-[#D9C8B3] px-2 py-0.5 rounded-md">
                          <Star className="w-3 h-3 fill-[#FACC15]" />
                          <span>{workerAvg === "—" ? "—" : `${workerAvg} / 5.0`}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-emerald-400 font-mono font-bold">
                        {workerFriendlyPct}
                      </td>
                      <td className="py-3 px-4 text-[#756257] font-mono">
                        {workerFeedback.length} reviews
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-[#E8D8C4] border border-[#D9C8B3] text-[#756257] text-[10px] font-mono">
                          {latestTagOrComment}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Improvements & Recent Feedback */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] space-y-3">
            <h4 className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5 text-[#36251D]" />
              <span>What Clients Say We Can Improve</span>
            </h4>

            <div className="space-y-2 text-xs">
              {feedbackTagStats.length === 0 ? (
                <p className="text-xs text-[#9A8678] font-mono py-4 text-center">
                  No client feedback tags collected yet.
                </p>
              ) : (
                feedbackTagStats.map((item) => (
                  <div key={item.tag}>
                    <div className="flex justify-between font-bold text-[#756257] mb-1 text-[11px]">
                      <span>{item.tag}</span>
                      <span className="font-mono text-emerald-400">{item.pct}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#E8D8C4] border border-[#D9C8B3] overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${item.pct}%` }}></div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Live Recent Feedback Stream */}
          <div className="p-4 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] space-y-3">
            <h4 className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-[#36251D]" />
              <span>Recent WhatsApp Feedback Entries</span>
            </h4>

            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {feedbacks.slice(0, 3).map((fb) => (
                <div
                  key={fb.id}
                  className="p-3 rounded-lg bg-[#F2E7D5] border border-[#D9C8B3] space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-xs text-[#36251D]">
                      {fb.customerName}{" "}
                      <span className="font-normal text-[#9A8678]">
                        • styled by {fb.staffName}
                      </span>
                    </div>
                    <div className="flex items-center text-[#36251D] text-[10px] font-bold font-mono">
                      <span>{fb.serviceRating} ★</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {(fb.improvementTags || fb.tags || []).map((tag: any, tIdx: number) => (
                      <span
                        key={tIdx}
                        className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-[#E8D8C4] text-emerald-400 border border-emerald-500/20"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {fb.comment && (
                    <p className="text-[11px] text-[#756257] italic">
                      "{fb.comment}"
                    </p>
                  )}

                  <div className="flex items-center justify-between text-[10px] text-[#9A8678] pt-1 border-t border-[#D9C8B3] font-mono">
                    <span>{fb.date}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        const rawDigits = String(fb.customerPhone || "").replace(/[^0-9]/g, "");
                        if (!rawDigits || rawDigits.length < 10) {
                          showToast("No WhatsApp phone number recorded on this feedback entry.", "info");
                          return;
                        }
                        const cleanPhone = rawDigits.length === 10 ? `91${rawDigits}` : rawDigits;
                        let replyMsg = `Hi ${fb.customerName}! ✨ Thank you so much for your feedback and for visiting ${salon.name}. We appreciate your support and look forward to welcoming you back! 💖`;
                        try {
                          const aiRes = await generateReviewReply(
                            fb.customerName,
                            fb.serviceRating || fb.rating || 5,
                            fb.comment || "Great service"
                          );
                          if (aiRes.reply) replyMsg = aiRes.reply;
                        } catch (err) {
                          console.warn("AI review reply error:", err);
                        }
                        window.open(
                          `https://wa.me/${cleanPhone}?text=${encodeURIComponent(replyMsg)}`,
                          "_blank"
                        );
                      }}
                      className="text-[#36251D] hover:underline cursor-pointer flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3 text-[#36251D]" />
                      <span>AI WhatsApp Reply →</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
