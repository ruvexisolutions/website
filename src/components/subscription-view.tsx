"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { useRuvexi } from "@/lib/ruvexi-context";
import { RuvexiApi } from "@/lib/api-client";
import {
  Check,
  Clock,
  CreditCard,
  ArrowRight,
  Copy,
  X,
  QrCode,
  Send,
  Crown,
  Sparkles,
  Smartphone,
  Monitor,
  ShieldCheck,
  MapPin,
} from "lucide-react";

type PlanId = "starter" | "growth" | "enterprise";

interface PlanCatalogItem {
  id: PlanId;
  name: string;
  shortName: string;
  badge: string;
  tagline: string;
  monthlyPriceInr: number;
  annualMonthlyPriceInr: number;
  annualDiscountPercent: number;
  limits: {
    maxBranches: number | null;
    maxChairs: number | null;
    maxStaff: number | null;
  };
  features: Record<string, boolean>;
  highlights: string[];
}

const DEFAULT_PLANS: PlanCatalogItem[] = [
  {
    id: "starter",
    name: "Starter Studio",
    shortName: "Starter",
    badge: "Web + App",
    tagline: "For solo studios & teams up to 3 chairs using staff self-billing.",
    monthlyPriceInr: 1799,
    annualMonthlyPriceInr: 1499,
    annualDiscountPercent: 17,
    limits: { maxBranches: 1, maxChairs: 3, maxStaff: 6 },
    features: {},
    highlights: [
      "Combined Web Dashboard + Mobile App",
      "Up to 1 branch, 3 chairs & 6 staff",
      "Staff Self-Billing & POS (Pending + Tips)",
      "Appointments, Customer CRM & Edit Details",
      "Salon & Homecare Stock (30% Low-Stock Alerts)",
      "Public Online Booking Link & Basic Reports",
    ],
  },
  {
    id: "growth",
    name: "Growth Studio",
    shortName: "Growth",
    badge: "Most Popular",
    tagline: "AI-powered Web + App suite with dual billing, geofence & WhatsApp.",
    monthlyPriceInr: 5999,
    annualMonthlyPriceInr: 4799,
    annualDiscountPercent: 20,
    limits: { maxBranches: 2, maxChairs: 10, maxStaff: 20 },
    features: {},
    highlights: [
      "Everything in Starter (Web + Mobile App)",
      "Up to 2 branches, 10 chairs & 20 staff",
      "Receptionist & Staff Dual Billing Mode",
      "AI Suite (Assistant, Insights, Marketing & Receptionist)",
      "GPS Geofenced Check-In & Live Staff Presence",
      "Memberships, Loyalty Cards, Bill Editing & Payroll",
      "Meta WhatsApp Cloud API & Campaigns",
    ],
  },
  {
    id: "enterprise",
    name: "Multi-Branch Chain",
    shortName: "Enterprise",
    badge: "Unlimited",
    tagline: "Unlimited outlets, AI Style Studio, cross-branch loyalty & white-label.",
    monthlyPriceInr: 12999,
    annualMonthlyPriceInr: 10399,
    annualDiscountPercent: 20,
    limits: { maxBranches: null, maxChairs: null, maxStaff: null },
    features: {},
    highlights: [
      "Everything in Growth (Web + Mobile App)",
      "Unlimited branches, chairs & staff",
      "Multi-Branch Consolidation & Cross-Branch Loyalty",
      "AI Style Studio Virtual Try-On",
      "Custom Domain & White-Label Booking",
      "Priority Concierge & Dedicated SLA",
    ],
  },
];

function formatLimit(val: number | null | undefined): string {
  return val === null || val === undefined ? "Unlimited" : String(val);
}

export function SubscriptionView() {
  const { user, salon, updateSalon, showToast } = useRuvexi();
  const [plans, setPlans] = useState<PlanCatalogItem[]>(DEFAULT_PLANS);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");
  const [selectedPlan, setSelectedPlan] = useState<PlanId>("growth");
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [razorpayConfigured, setRazorpayConfigured] = useState<boolean>(false);
  const [conciergeWhatsapp, setConciergeWhatsapp] = useState<string>("");
  const [conciergeUpiId, setConciergeUpiId] = useState<string>("");
  const [manualModalPlan, setManualModalPlan] = useState<PlanId | null>(null);
  const [manualUtr, setManualUtr] = useState<string>("");
  const [manualQrUrl, setManualQrUrl] = useState<string>("");
  const [statusData, setStatusData] = useState<any>(null);

  useEffect(() => {
    RuvexiApi.getSubscriptionPlans()
      .then((res) => {
        if (Array.isArray(res?.plans) && res.plans.length === 3) {
          setPlans(res.plans);
        }
      })
      .catch(() => {});

    RuvexiApi.getSubscriptionStatus()
      .then((res) => {
        setStatusData(res);
        if (typeof res?.razorpayConfigured === "boolean") {
          setRazorpayConfigured(res.razorpayConfigured);
        }
        if (res?.conciergeWhatsapp) setConciergeWhatsapp(res.conciergeWhatsapp);
        if (res?.conciergeUpiId) setConciergeUpiId(res.conciergeUpiId);
        const eff = String(res?.effectivePlan || "").toLowerCase();
        if (eff === "starter" || eff === "growth" || eff === "enterprise") {
          setSelectedPlan(eff);
        }
      })
      .catch(() => {});
  }, []);

  const getChargeAmount = (planId: PlanId): number => {
    const p = plans.find((x) => x.id === planId) || DEFAULT_PLANS[1];
    return billingCycle === "annual" ? p.annualMonthlyPriceInr * 12 : p.monthlyPriceInr;
  };

  useEffect(() => {
    if (!manualModalPlan || !conciergeUpiId) {
      setManualQrUrl("");
      return;
    }
    const amt = getChargeAmount(manualModalPlan);
    const uri = `upi://pay?pa=${encodeURIComponent(conciergeUpiId)}&pn=${encodeURIComponent(
      "RUVEXI Solutions"
    )}&am=${amt.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`SUB-${salon.id.slice(-8)}`)}`;
    QRCode.toDataURL(uri, { width: 200, margin: 1 })
      .then(setManualQrUrl)
      .catch(() => setManualQrUrl(""));
  }, [manualModalPlan, conciergeUpiId, salon.id, billingCycle, plans]);

  const fullAccessOverride = Boolean(
    statusData?.fullAccessOverride ||
      (salon as any)?.fullAccessOverride ||
      (salon as any)?.entitlements?.fullAccessOverride
  );
  const rawEffectivePlan = String(
    statusData?.effectivePlan ||
      (salon as any)?.entitlements?.plan ||
      salon.subscriptionPlan ||
      "growth"
  ).toLowerCase();
  const effectivePlanId: PlanId =
    rawEffectivePlan === "starter"
      ? "starter"
      : rawEffectivePlan === "enterprise" || fullAccessOverride
        ? "enterprise"
        : "growth";
  const effectivePlanObj = plans.find((p) => p.id === effectivePlanId) || DEFAULT_PLANS[1];
  const trialDaysLeft =
    typeof statusData?.trialDaysLeft === "number"
      ? statusData.trialDaysLeft
      : typeof salon.trialDaysLeft === "number"
        ? salon.trialDaysLeft
        : 7;
  const isTrialPreview = Boolean(statusData?.isTrialPreview && !fullAccessOverride);
  const isPaidActive =
    fullAccessOverride ||
    statusData?.status === "active" ||
    salon.subscriptionStatus === "active";

  const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof window !== "undefined" && (window as any).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleRazorpaySubscription = async (plan: PlanId) => {
    setSelectedPlan(plan);
    if (!razorpayConfigured) {
      setManualModalPlan(plan);
      return;
    }

    setIsUpgrading(true);
    try {
      const orderData = await RuvexiApi.createSubscriptionOrder(plan, billingCycle);
      const isLive = orderData.is_live;
      const scriptLoaded = await loadRazorpayScript();

      if (scriptLoaded && typeof (window as any).Razorpay !== "undefined" && isLive) {
        const planMeta = plans.find((p) => p.id === plan);
        const options = {
          key: orderData.key_id,
          amount: Math.round(orderData.amount * 100),
          currency: "INR",
          name: "Ruvexi Solutions",
          description: `${planMeta?.name || plan.toUpperCase()} — Combined Web + App (${billingCycle})`,
          order_id: orderData.order_id,
          prefill: {
            name: orderData.manager_name || salon.name,
            email: orderData.manager_email || user?.email || "",
            contact: orderData.manager_phone || "",
          },
          theme: {
            color: "#36251D",
          },
          handler: async function (response: any) {
            try {
              const verifyRes = await RuvexiApi.verifySubscriptionPayment({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                plan,
                billingCycle,
              });
              updateSalon({
                subscriptionStatus: "active",
                subscriptionPlan: plan,
                isTrialActive: false,
                ...(verifyRes?.salon || {}),
              });
              const latest = await RuvexiApi.getSubscriptionStatus().catch(() => null);
              if (latest) setStatusData(latest);
              showToast(`Payment successful! ${planMeta?.name || plan} (Web + App) is now active.`, "success");
            } catch (err: any) {
              showToast(err.message || "Payment verification failed. Please contact support.", "error");
            }
          },
          modal: {
            ondismiss: function () {
              setIsUpgrading(false);
            },
          },
        };
        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      } else {
        setManualModalPlan(plan);
      }
    } catch (err: any) {
      if (String(err?.message || "").toLowerCase().includes("not configured")) {
        setRazorpayConfigured(false);
        setManualModalPlan(plan);
      } else {
        showToast(err.message || "Subscription upgrade failed. Please try again.", "error");
      }
    } finally {
      setIsUpgrading(false);
    }
  };

  const handleSendManualRequest = () => {
    if (!manualModalPlan) return;
    const p = plans.find((x) => x.id === manualModalPlan) || DEFAULT_PLANS[1];
    const charge = getChargeAmount(manualModalPlan);
    const digits = (conciergeWhatsapp || "").replace(/[^0-9]/g, "");
    const cleanTarget = digits.length === 10 ? `91${digits}` : digits;
    const msg =
      `Hello RUVEXI Team,\n` +
      `Please activate my combined Web + Mobile App subscription:\n` +
      `• Salon Name: ${salon.name}\n` +
      `• Salon ID: ${salon.id}\n` +
      `• Owner Email: ${user?.email || salon.email || ""}\n` +
      `• Package: ${p.name} (${billingCycle})\n` +
      `• Amount: ₹${charge.toLocaleString("en-IN")}${billingCycle === "annual" ? "/year" : "/month"}\n` +
      (manualUtr.trim() ? `• Payment UTR / Ref: ${manualUtr.trim()}\n` : "") +
      `\nThank you!`;

    window.open(
      cleanTarget
        ? `https://wa.me/${cleanTarget}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
    showToast("Activation request opened in WhatsApp!", "success");
  };

  const limits = statusData?.limits || effectivePlanObj.limits;
  const activeAddons: string[] = Array.isArray(statusData?.addons) ? statusData.addons : [];

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Top Status Banner */}
      <div className="relative overflow-hidden bg-[#241710] border border-[#36251D] rounded-3xl p-6 sm:p-8 shadow-xl text-[#F2E7D5]">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F2E7D5]/10 border border-[#E4CFB7]/25 text-[10px] font-mono uppercase tracking-wider text-[#E4CFB7]">
                <Monitor className="w-3 h-3" />
                <Smartphone className="w-3 h-3" />
                Combined Web + Mobile App
              </span>
              {fullAccessOverride && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#526B55] text-[#FFFDF9] text-[10px] font-mono uppercase tracking-wider font-bold">
                  <ShieldCheck className="w-3 h-3" />
                  Full Access Account
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#F2E7D5] tracking-tight">
              {fullAccessOverride
                ? "Full Enterprise Access Active"
                : isPaidActive && !isTrialPreview
                  ? `${effectivePlanObj.name} Active`
                  : `${trialDaysLeft} Days Remaining — Growth Studio Trial`}
            </h1>

            <p className="text-xs sm:text-sm text-[#E4CFB7]/85 max-w-2xl leading-relaxed">
              {fullAccessOverride
                ? `Your account (${user?.email || salon.email}) has unconditional full access across Web & Mobile App — including AI Suite, Receptionist & Staff Dual Billing, GPS Geofencing, Style Studio, and unlimited branches.`
                : "Every Ruvexi package includes both the Web Dashboard and the Mobile App together. Choose the plan that matches your branch count, billing workflow, and AI automation needs."}
            </p>
          </div>

          <div className="bg-[#36251D] border border-[#E4CFB7]/20 rounded-2xl p-4 shrink-0 min-w-[210px] space-y-2">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase text-[#E4CFB7] tracking-wider">
              {fullAccessOverride ? <Crown className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
              <span>Current Limits</span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="bg-[#241710] rounded-xl p-2">
                <div className="text-sm font-bold font-mono text-[#F2E7D5]">
                  {formatLimit(limits?.maxBranches)}
                </div>
                <div className="text-[9px] text-[#9A8678] uppercase">Branches</div>
              </div>
              <div className="bg-[#241710] rounded-xl p-2">
                <div className="text-sm font-bold font-mono text-[#F2E7D5]">
                  {formatLimit(limits?.maxChairs)}
                </div>
                <div className="text-[9px] text-[#9A8678] uppercase">Chairs</div>
              </div>
              <div className="bg-[#241710] rounded-xl p-2">
                <div className="text-sm font-bold font-mono text-[#F2E7D5]">
                  {formatLimit(limits?.maxStaff)}
                </div>
                <div className="text-[9px] text-[#9A8678] uppercase">Staff</div>
              </div>
            </div>
            {activeAddons.length > 0 && (
              <div className="text-[10px] text-[#E4CFB7]/80 pt-1">
                Active Add-ons: {activeAddons.join(", ")}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Included Highlights Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-2xl p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#E8D8C4] flex items-center justify-center text-[#36251D] shrink-0">
            <CreditCard className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#36251D]">Staff &amp; Receptionist Billing</div>
            <p className="text-[11px] text-[#756257] mt-0.5 leading-relaxed">
              Starter includes Staff Self-Billing. Growth &amp; Enterprise unlock switchable Receptionist + Staff Dual Billing.
            </p>
          </div>
        </div>
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-2xl p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#E8D8C4] flex items-center justify-center text-[#36251D] shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#36251D]">AI Suite Included on Growth+</div>
            <p className="text-[11px] text-[#756257] mt-0.5 leading-relaxed">
              AI Assistant, Business/Customer/Appointment/Inventory Insights, Marketing Copilot &amp; AI Receptionist.
            </p>
          </div>
        </div>
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-2xl p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#E8D8C4] flex items-center justify-center text-[#36251D] shrink-0">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#36251D]">GPS Geofence &amp; Live Presence</div>
            <p className="text-[11px] text-[#756257] mt-0.5 leading-relaxed">
              Staff must check in within your salon&apos;s 100m radius to bill. Out-of-bounds exits flag offline in real time.
            </p>
          </div>
        </div>
      </div>

      {/* Pricing Header + Cycle Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-serif font-bold text-[#36251D] tracking-tight">
            Combined Website + Mobile App Packages
          </h2>
          <p className="text-xs text-[#756257] mt-0.5">
            One subscription unlocks both your salon web console and mobile app. 0% booking commission forever.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] text-xs font-medium self-start">
          <button
            type="button"
            onClick={() => setBillingCycle("monthly")}
            className={`px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
              billingCycle === "monthly" ? "bg-[#36251D] text-[#F2E7D5]" : "text-[#756257] hover:text-[#36251D]"
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle("annual")}
            className={`px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              billingCycle === "annual" ? "bg-[#36251D] text-[#F2E7D5]" : "text-[#756257] hover:text-[#36251D]"
            }`}
          >
            <span>Annual</span>
            <span className={`text-[10px] font-bold ${billingCycle === "annual" ? "text-[#E4CFB7]" : "text-[#A97843]"}`}>
              Up to -20%
            </span>
          </button>
        </div>
      </div>

      {/* 3 Combined Plans Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const isFeatured = plan.id === "growth";
          const isCurrent = effectivePlanId === plan.id && (isPaidActive || fullAccessOverride);
          const displayPrice =
            billingCycle === "annual" ? plan.annualMonthlyPriceInr : plan.monthlyPriceInr;

          return (
            <div
              key={plan.id}
              onClick={() => setSelectedPlan(plan.id)}
              className={`cursor-pointer rounded-2xl p-6 border transition-all duration-200 flex flex-col justify-between ${
                isFeatured
                  ? "bg-[#241710] border-[#36251D] text-[#F2E7D5] shadow-2xl"
                  : selectedPlan === plan.id
                    ? "bg-[#FFFDF9] border-[#36251D] text-[#36251D] shadow-lg ring-1 ring-[#36251D]"
                    : "bg-[#FBF8F2] border-[#D9C8B3] text-[#36251D] hover:border-[#A97843]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`text-[10px] font-mono uppercase tracking-wider font-bold ${
                      isFeatured ? "text-[#E4CFB7]" : "text-[#A97843]"
                    }`}
                  >
                    {plan.badge}
                  </span>
                  {isCurrent && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#526B55] text-[#FFFDF9]">
                      {fullAccessOverride ? "Full Access" : "Current Plan"}
                    </span>
                  )}
                </div>

                <h3 className={`text-xl font-serif font-bold ${isFeatured ? "text-[#F2E7D5]" : "text-[#36251D]"}`}>
                  {plan.name}
                </h3>
                <p className={`text-xs mt-1 leading-relaxed ${isFeatured ? "text-[#E4CFB7]/80" : "text-[#756257]"}`}>
                  {plan.tagline}
                </p>

                <div className="mt-5 mb-5 flex items-baseline gap-1.5">
                  <span className={`text-3xl font-serif font-bold ${isFeatured ? "text-[#E4CFB7]" : "text-[#36251D]"}`}>
                    ₹{displayPrice.toLocaleString("en-IN")}
                  </span>
                  <span className={`text-xs font-mono ${isFeatured ? "text-[#9A8678]" : "text-[#756257]"}`}>
                    / month
                  </span>
                </div>

                <div
                  className={`space-y-2.5 text-xs pt-4 border-t mb-6 ${
                    isFeatured ? "border-[#36251D] text-[#F2E7D5]/90" : "border-[#D9C8B3] text-[#36251D]/90"
                  }`}
                >
                  {plan.highlights.map((item) => (
                    <div key={item} className="flex items-start gap-2">
                      <Check
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          isFeatured ? "text-[#E4CFB7]" : "text-[#526B55]"
                        }`}
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (fullAccessOverride) {
                    showToast("Full Enterprise access is already active for this account.", "success");
                    return;
                  }
                  handleRazorpaySubscription(plan.id);
                }}
                disabled={isUpgrading}
                className={`w-full py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
                  isFeatured
                    ? "bg-[#F2E7D5] hover:bg-[#FFFDF9] text-[#36251D]"
                    : "bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5]"
                }`}
              >
                {fullAccessOverride ? (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Included in Full Access</span>
                  </>
                ) : isUpgrading && selectedPlan === plan.id ? (
                  <span>Processing Checkout...</span>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    <span>
                      {isCurrent
                        ? "Current Plan"
                        : razorpayConfigured
                          ? `Upgrade to ${plan.shortName}`
                          : `Activate ${plan.shortName}`}
                    </span>
                    {!isCurrent && <ArrowRight className="w-4 h-4" />}
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Manual Plan Activation Modal */}
      {manualModalPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#D9C8B3] pb-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#A97843]">
                  Combined Web + App Activation
                </span>
                <h3 className="text-lg font-serif font-bold text-[#36251D] mt-0.5">
                  Activate {(plans.find((p) => p.id === manualModalPlan)?.name || manualModalPlan.toUpperCase())}
                </h3>
                <p className="text-xs text-[#756257] mt-0.5">
                  ₹{getChargeAmount(manualModalPlan).toLocaleString("en-IN")}{" "}
                  {billingCycle === "annual" ? "billed annually (save up to 20%)" : "per month"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManualModalPlan(null)}
                className="p-1.5 rounded-lg bg-[#E8D8C4] text-[#756257] hover:text-[#36251D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {conciergeUpiId && (
              <div className="p-4 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] flex items-center gap-4">
                {manualQrUrl ? (
                  <img src={manualQrUrl} alt="Platform UPI QR" className="w-20 h-20 rounded-lg bg-white p-1 shrink-0" />
                ) : (
                  <div className="w-20 h-20 rounded-lg bg-[#FFFDF9] flex items-center justify-center shrink-0">
                    <QrCode className="w-8 h-8 text-[#36251D]" />
                  </div>
                )}
                <div className="space-y-1 min-w-0">
                  <div className="text-[11px] font-mono uppercase text-[#756257]">Pay via UPI</div>
                  <div className="text-xs font-mono font-bold text-[#36251D] truncate">{conciergeUpiId}</div>
                  <div className="text-[11px] text-[#756257]">
                    Amount:{" "}
                    <span className="text-[#36251D] font-mono font-bold">
                      ₹{getChargeAmount(manualModalPlan).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#756257]">Salon Name:</span>
                <span className="font-semibold text-[#36251D]">{salon.name}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#756257]">Salon ID:</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(salon.id);
                    showToast("Salon ID copied!", "success");
                  }}
                  className="font-mono text-[#36251D] inline-flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <span>{salon.id}</span>
                  <Copy className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-mono uppercase text-[#756257] block">
                UPI UTR / Payment Reference (Optional)
              </label>
              <input
                type="text"
                value={manualUtr}
                onChange={(e) => setManualUtr(e.target.value)}
                placeholder="e.g. 429108551234"
                className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl text-xs font-mono text-[#36251D] focus:outline-none focus:border-[#36251D]"
              />
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleSendManualRequest}
                className="w-full py-3 rounded-xl bg-[#526B55] hover:bg-[#415744] text-[#FFFDF9] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Send Activation Request on WhatsApp</span>
              </button>
              <p className="text-[11px] text-center text-[#756257]">
                Once verified, your combined Web + App package is activated immediately across all devices.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
