"use client";

import React, { useEffect, useState } from "react";
import { RuvexiApi } from "@/lib/api-client";
import { useRuvexi } from "@/lib/ruvexi-context";
import { getRoleConfig } from "@/lib/role-permissions";
import { formatCurrency } from "@/lib/utils";
import {
  Award,
  Crown,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
  Save,
  CheckCircle2,
} from "lucide-react";

interface MembershipLoyaltyManagerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCustomer?: (customerId: string) => void;
}

export function MembershipLoyaltyManager({
  isOpen,
  onClose,
  onOpenCustomer,
}: MembershipLoyaltyManagerProps) {
  const { user, membershipPlans, loyaltyConfig, showToast, refreshWorkspace } = useRuvexi();
  const isManager = getRoleConfig(user?.role).capabilities.canEditSalonSettings;

  const [tab, setTab] = useState<"plans" | "loyalty" | "lookup">("plans");

  // Plan builder form
  const [planName, setPlanName] = useState("");
  const [tierCode, setTierCode] = useState("Gold Member");
  const [price, setPrice] = useState("1999");
  const [durationDays, setDurationDays] = useState("365");
  const [discountPercent, setDiscountPercent] = useState("10");
  const [pointsMultiplier, setPointsMultiplier] = useState("1.5");
  const [perksInput, setPerksInput] = useState("Priority Chair, Birthday Gift, Free Consultation");
  const [savingPlan, setSavingPlan] = useState(false);

  // Loyalty program settings form
  const [cardTitle, setCardTitle] = useState(loyaltyConfig?.cardTitle || "Privilege Loyalty Card");
  const [isEnabled, setIsEnabled] = useState<boolean>(loyaltyConfig?.isEnabled ?? true);
  const [earnRatePercent, setEarnRatePercent] = useState(String(loyaltyConfig?.earnRatePercent ?? 5));
  const [pointValueInr, setPointValueInr] = useState(String(loyaltyConfig?.pointValueInr ?? 1));
  const [minRedeemPoints, setMinRedeemPoints] = useState(String(loyaltyConfig?.minRedeemPoints ?? 100));
  const [maxRedeemPercent, setMaxRedeemPercent] = useState(String(loyaltyConfig?.maxRedeemPercent ?? 50));
  const [stampTarget, setStampTarget] = useState(String(loyaltyConfig?.stampTarget ?? 10));
  const [stampRewardTitle, setStampRewardTitle] = useState(
    loyaltyConfig?.stampRewardTitle || "Complimentary Signature Service"
  );
  const [welcomeBonusPoints, setWelcomeBonusPoints] = useState(
    String(loyaltyConfig?.welcomeBonusPoints ?? 50)
  );
  const [savingLoyalty, setSavingLoyalty] = useState(false);

  // Lookup
  const [lookupCode, setLookupCode] = useState("");
  const [lookupResult, setLookupResult] = useState<any>(null);
  const [lookingUp, setLookingUp] = useState(false);

  useEffect(() => {
    if (!loyaltyConfig) return;
    setCardTitle(loyaltyConfig.cardTitle || "Privilege Loyalty Card");
    setIsEnabled(loyaltyConfig.isEnabled ?? true);
    setEarnRatePercent(String(loyaltyConfig.earnRatePercent ?? 5));
    setPointValueInr(String(loyaltyConfig.pointValueInr ?? 1));
    setMinRedeemPoints(String(loyaltyConfig.minRedeemPoints ?? 100));
    setMaxRedeemPercent(String(loyaltyConfig.maxRedeemPercent ?? 50));
    setStampTarget(String(loyaltyConfig.stampTarget ?? 10));
    setStampRewardTitle(loyaltyConfig.stampRewardTitle || "Complimentary Signature Service");
    setWelcomeBonusPoints(String(loyaltyConfig.welcomeBonusPoints ?? 50));
  }, [loyaltyConfig]);

  if (!isOpen) return null;

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planName.trim()) {
      showToast("Plan name is required.", "error");
      return;
    }
    setSavingPlan(true);
    try {
      await RuvexiApi.createMembershipPlan({
        name: planName.trim(),
        tierCode: tierCode.trim() || planName.trim(),
        price: Number(price) || 0,
        durationDays: Number(durationDays) || 365,
        discountPercent: Number(discountPercent) || 0,
        pointsMultiplier: Number(pointsMultiplier) || 1,
        perks: perksInput
          .split(",")
          .map((p) => p.trim())
          .filter(Boolean),
        allBranches: true,
      });
      showToast(`Membership plan "${planName.trim()}" created!`);
      setPlanName("");
      refreshWorkspace();
    } catch (err: any) {
      showToast(err?.message || "Failed to create membership plan", "error");
    } finally {
      setSavingPlan(false);
    }
  };

  const handleDeletePlan = async (planId: string) => {
    if (typeof window !== "undefined" && !window.confirm("Remove this membership plan? Existing customer memberships will remain valid until expiry.")) {
      return;
    }
    try {
      await RuvexiApi.deleteMembershipPlan(planId);
      showToast("Membership plan removed.");
      refreshWorkspace();
    } catch (err: any) {
      showToast(err?.message || "Could not delete plan", "error");
    }
  };

  const handleSaveLoyaltyConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLoyalty(true);
    try {
      await RuvexiApi.updateLoyaltyConfig({
        isEnabled,
        cardTitle: cardTitle.trim() || "Privilege Loyalty Card",
        earnRatePercent: Number(earnRatePercent) || 0,
        pointValueInr: Number(pointValueInr) || 1,
        minRedeemPoints: Number(minRedeemPoints) || 0,
        maxRedeemPercent: Number(maxRedeemPercent) || 50,
        stampTarget: Number(stampTarget) || 10,
        stampRewardTitle: stampRewardTitle.trim() || "Complimentary Signature Service",
        welcomeBonusPoints: Number(welcomeBonusPoints) || 0,
      });
      showToast("Loyalty Card rules saved!");
      refreshWorkspace();
    } catch (err: any) {
      showToast(err?.message || "Failed to save loyalty settings", "error");
    } finally {
      setSavingLoyalty(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupCode.trim()) return;
    setLookingUp(true);
    setLookupResult(null);
    try {
      const res = await RuvexiApi.lookupLoyaltyCard(lookupCode.trim());
      setLookupResult(res);
    } catch (err: any) {
      showToast(err?.message || "No card matches that code or phone", "error");
    } finally {
      setLookingUp(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4">
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-[#F2E7D5] border-b border-[#D9C8B3]">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#36251D] text-[#F2E7D5]">
              <Crown className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-serif font-bold text-[#36251D] text-base">
                Memberships &amp; Digital Loyalty Card Program
              </h3>
              <p className="text-[11px] font-mono text-[#756257]">
                Tier plans, auto-discounts, stamp rewards &amp; card lookup
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#756257] hover:text-[#36251D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="px-5 pt-4 flex gap-2 border-b border-[#D9C8B3] pb-3 bg-[#FFFDF9]">
          <button
            type="button"
            onClick={() => setTab("plans")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "plans" ? "bg-[#36251D] text-[#F2E7D5]" : "bg-[#E8D8C4] text-[#756257]"
            }`}
          >
            Membership Plans ({membershipPlans.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("loyalty")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "loyalty" ? "bg-[#36251D] text-[#F2E7D5]" : "bg-[#E8D8C4] text-[#756257]"
            }`}
          >
            Loyalty Card Rules
          </button>
          <button
            type="button"
            onClick={() => setTab("lookup")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              tab === "lookup" ? "bg-[#36251D] text-[#F2E7D5]" : "bg-[#E8D8C4] text-[#756257]"
            }`}
          >
            Card / QR Lookup
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-5 text-xs">
          {tab === "plans" && (
            <div className="space-y-5">
              {/* Active Plans Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {membershipPlans.length === 0 ? (
                  <div className="sm:col-span-2 p-6 text-center rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-[#756257]">
                    No membership plans created yet. Create a Silver, Gold, or Platinum membership below.
                  </div>
                ) : (
                  membershipPlans.map((plan) => (
                    <div
                      key={plan.id}
                      className="p-4 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-serif font-bold text-[#36251D] text-sm">
                            {plan.name}
                          </div>
                          <div className="text-[11px] font-mono text-[#756257]">
                            {plan.tierCode} • {plan.durationDays} days
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono font-extrabold text-[#36251D] text-sm">
                            {formatCurrency(plan.price)}
                          </div>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 font-bold">
                            {plan.discountPercent}% Off • {plan.pointsMultiplier}x Pts
                          </span>
                        </div>
                      </div>
                      {Array.isArray(plan.perks) && plan.perks.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {plan.perks.map((pk: string) => (
                            <span
                              key={pk}
                              className="text-[10px] px-2 py-0.5 rounded bg-[#E8D8C4] text-[#36251D]"
                            >
                              {pk}
                            </span>
                          ))}
                        </div>
                      )}
                      {isManager && (
                        <div className="pt-2 border-t border-[#D9C8B3]/60 flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleDeletePlan(plan.id)}
                            className="inline-flex items-center gap-1 text-[11px] text-rose-600 hover:underline font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove Plan
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {isManager && (
                <form
                  onSubmit={handleCreatePlan}
                  className="p-4 rounded-xl bg-[#F2E7D5]/60 border border-[#D9C8B3] space-y-3"
                >
                  <div className="font-serif font-bold text-[#36251D] text-sm flex items-center gap-1.5">
                    <Plus className="w-4 h-4" /> Create New Membership Plan
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                        Plan Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Platinum VIP Annual"
                        value={planName}
                        onChange={(e) => setPlanName(e.target.value)}
                        className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl font-bold text-[#36251D]"
                      />
                    </div>
                    <div>
                      <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                        Tier Label
                      </label>
                      <input
                        type="text"
                        value={tierCode}
                        onChange={(e) => setTierCode(e.target.value)}
                        className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl font-bold text-[#36251D]"
                      />
                    </div>
                    <div>
                      <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                        Price (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl font-mono font-bold text-[#36251D]"
                      />
                    </div>
                    <div>
                      <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                        Validity (Days)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={durationDays}
                        onChange={(e) => setDurationDays(e.target.value)}
                        className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl font-mono font-bold text-[#36251D]"
                      />
                    </div>
                    <div>
                      <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                        Auto Discount (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.5"
                        value={discountPercent}
                        onChange={(e) => setDiscountPercent(e.target.value)}
                        className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl font-mono font-bold text-[#36251D]"
                      />
                    </div>
                    <div>
                      <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                        Points Multiplier
                      </label>
                      <input
                        type="number"
                        min={0.5}
                        max={10}
                        step="0.5"
                        value={pointsMultiplier}
                        onChange={(e) => setPointsMultiplier(e.target.value)}
                        className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl font-mono font-bold text-[#36251D]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                      Perks (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={perksInput}
                      onChange={(e) => setPerksInput(e.target.value)}
                      className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl text-[#36251D]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingPlan}
                    className="px-4 py-2.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    {savingPlan ? "Saving..." : "Save Membership Plan"}
                  </button>
                </form>
              )}
            </div>
          )}

          {tab === "loyalty" && (
            <form onSubmit={handleSaveLoyaltyConfig} className="space-y-4">
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3]">
                <div>
                  <div className="font-bold text-[#36251D]">Enable Digital Loyalty Card Program</div>
                  <div className="text-[11px] text-[#756257]">
                    Auto-award points &amp; visit stamps on settled POS invoices
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={isEnabled}
                  disabled={!isManager}
                  onChange={(e) => setIsEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[#36251D]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                    Loyalty Card Title
                  </label>
                  <input
                    type="text"
                    disabled={!isManager}
                    value={cardTitle}
                    onChange={(e) => setCardTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-bold text-[#36251D]"
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                    Earn Rate (% of Bill Total)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    disabled={!isManager}
                    value={earnRatePercent}
                    onChange={(e) => setEarnRatePercent(e.target.value)}
                    className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-mono font-bold text-[#36251D]"
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                    1 Point Value (₹)
                  </label>
                  <input
                    type="number"
                    min={0.1}
                    max={100}
                    step="0.5"
                    disabled={!isManager}
                    value={pointValueInr}
                    onChange={(e) => setPointValueInr(e.target.value)}
                    className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-mono font-bold text-[#36251D]"
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                    Min Points to Redeem
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={!isManager}
                    value={minRedeemPoints}
                    onChange={(e) => setMinRedeemPoints(e.target.value)}
                    className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-mono font-bold text-[#36251D]"
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                    Max Redeem (% of Bill)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    disabled={!isManager}
                    value={maxRedeemPercent}
                    onChange={(e) => setMaxRedeemPercent(e.target.value)}
                    className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-mono font-bold text-[#36251D]"
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                    Stamp Card Target (Visits)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    disabled={!isManager}
                    value={stampTarget}
                    onChange={(e) => setStampTarget(e.target.value)}
                    className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-mono font-bold text-[#36251D]"
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                    Welcome Bonus Points
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={!isManager}
                    value={welcomeBonusPoints}
                    onChange={(e) => setWelcomeBonusPoints(e.target.value)}
                    className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-mono font-bold text-[#36251D]"
                  />
                </div>
              </div>
              <div>
                <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                  Stamp Card Milestone Reward Title
                </label>
                <input
                  type="text"
                  disabled={!isManager}
                  value={stampRewardTitle}
                  onChange={(e) => setStampRewardTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-bold text-[#36251D]"
                />
              </div>
              {isManager && (
                <button
                  type="submit"
                  disabled={savingLoyalty}
                  className="px-5 py-2.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold rounded-xl inline-flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingLoyalty ? "Saving Rules..." : "Save Loyalty Rules"}</span>
                </button>
              )}
            </form>
          )}

          {tab === "lookup" && (
            <div className="space-y-4">
              <form onSubmit={handleLookup} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#9A8678]" />
                  <input
                    type="text"
                    placeholder="Enter Card # (e.g. RVX-AB12-CD34), QR string, or Phone..."
                    value={lookupCode}
                    onChange={(e) => setLookupCode(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-mono text-[#36251D]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={lookingUp}
                  className="px-4 py-2.5 bg-[#36251D] text-[#F2E7D5] font-bold rounded-xl cursor-pointer"
                >
                  {lookingUp ? "Searching..." : "Lookup Card"}
                </button>
              </form>

              {lookupResult && (
                <div className="p-4 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] flex items-center justify-between gap-4">
                  <div>
                    <div className="font-serif font-bold text-base text-[#36251D]">
                      {lookupResult.customerName}
                    </div>
                    <div className="text-[11px] font-mono text-[#756257]">
                      {lookupResult.cardNumber} • {lookupResult.vipTier} •{" "}
                      <b>{lookupResult.pointsBalance} pts</b> ({lookupResult.stampsInCurrentCycle}/
                      {lookupResult.stampTarget} stamps)
                    </div>
                  </div>
                  {onOpenCustomer && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenCustomer(lookupResult.customerId);
                        onClose();
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#36251D] text-[#F2E7D5] font-bold cursor-pointer"
                    >
                      Open Client Card
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
