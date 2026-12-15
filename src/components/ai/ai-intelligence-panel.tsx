"use client";

import React, { useEffect, useState } from "react";
import { RuvexiApi } from "@/lib/api-client";
import { Sparkles, Send, RefreshCw, TrendingUp, Users, Calendar, Package } from "lucide-react";

export function AiIntelligencePanel() {
  const [insights, setInsights] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  const loadAiOverviews = async () => {
    setLoading(true);
    try {
      const [biz, cust, apt, inv] = await Promise.allSettled([
        RuvexiApi.getAiInsightsOverview(),
        RuvexiApi.getAiCustomerOverview(),
        RuvexiApi.getAiAppointmentsOverview(),
        RuvexiApi.getAiInventoryOverview(),
      ]);
      setInsights({
        business: biz.status === "fulfilled" ? biz.value : null,
        customers: cust.status === "fulfilled" ? cust.value : null,
        appointments: apt.status === "fulfilled" ? apt.value : null,
        inventory: inv.status === "fulfilled" ? inv.value : null,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAiOverviews();
  }, []);

  const handleAskAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || asking) return;
    setAsking(true);
    try {
      const res = await RuvexiApi.postAiAssistantChat(prompt.trim());
      setReply(res?.reply || res?.message || res?.answer || "AI response received.");
    } catch {
      setReply("AI Assistant endpoint unavailable in current environment (awaiting P4.2/S2 backend deployment).");
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-5 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#A97843]" />
          <h3 className="font-serif font-bold text-[#36251D] text-base">
            RUVEXI AI Intelligence & Owner Assistant
          </h3>
        </div>
        <button
          type="button"
          onClick={loadAiOverviews}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3] text-xs font-bold text-[#36251D] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh AI Insights
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
          <div className="text-[10px] font-mono uppercase text-[#9A8678] flex items-center justify-between">
            Business <TrendingUp className="w-3.5 h-3.5 text-[#36251D]" />
          </div>
          <div className="font-bold text-[#36251D] mt-1">
            {insights?.business?.summary || "Connected to /ai/insights/overview"}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
          <div className="text-[10px] font-mono uppercase text-[#9A8678] flex items-center justify-between">
            Customers <Users className="w-3.5 h-3.5 text-[#36251D]" />
          </div>
          <div className="font-bold text-[#36251D] mt-1">
            {insights?.customers?.summary || "Connected to /ai/customers/overview"}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
          <div className="text-[10px] font-mono uppercase text-[#9A8678] flex items-center justify-between">
            Appointments <Calendar className="w-3.5 h-3.5 text-[#36251D]" />
          </div>
          <div className="font-bold text-[#36251D] mt-1">
            {insights?.appointments?.summary || "Connected to /ai/appointments/overview"}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
          <div className="text-[10px] font-mono uppercase text-[#9A8678] flex items-center justify-between">
            Salon Products <Package className="w-3.5 h-3.5 text-[#36251D]" />
          </div>
          <div className="font-bold text-[#36251D] mt-1">
            {insights?.inventory?.summary || "Connected to /ai/inventory/overview"}
          </div>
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

      {reply && (
        <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-xs text-[#36251D] whitespace-pre-wrap">
          {reply}
        </div>
      )}
    </div>
  );
}
