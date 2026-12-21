"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Calendar,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  Gift,
  Globe,
  Lock,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";

const SAMPLE_CATEGORIES = [
  "All Treatments",
  "Hair",
  "Colour",
  "Grooming",
  "Skin & Spa",
];

const SAMPLE_SERVICES = [
  {
    id: "sample-cut",
    category: "Hair",
    name: "Signature Haircut & Blowdry",
    description:
      "Consultation, precision cut, relaxing wash, and salon finish tailored to your face shape.",
    duration: "45 min",
    price: "₹650",
  },
  {
    id: "sample-spa",
    category: "Hair",
    name: "Nourishing Hair Spa Ritual",
    description:
      "Deep conditioning scalp massage and steam infusion to restore shine and softness.",
    duration: "60 min",
    price: "₹1,200",
  },
  {
    id: "sample-colour",
    category: "Colour",
    name: "Global Hair Colour",
    description:
      "Rich ammonia-free tone matched to your undertone with glossy post-colour sealing.",
    duration: "90 min",
    price: "₹2,800",
  },
  {
    id: "sample-beard",
    category: "Grooming",
    name: "Classic Beard Trim & Styling",
    description:
      "Crisp neckline shaping, hot-towel finish, and conditioning beard oil treatment.",
    duration: "30 min",
    price: "₹350",
  },
];

export function BookingLinkShowcasePreview() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string>(
    "Sign in to publish your live salon booking link and accept appointments."
  );

  useEffect(() => {
    if (!authModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAuthModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [authModalOpen]);

  const promptSignIn = (reason?: string) => {
    if (reason) setAuthReason(reason);
    setAuthModalOpen(true);
  };

  return (
    <div className="w-full max-w-6xl mx-auto font-sans text-[#36251D] space-y-6 pb-20 lg:pb-8">
      {/* Top Preview Notice & URL Bar */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#36251D]/10 border border-[#36251D]/30 flex items-center justify-center text-[#36251D] shrink-0">
            <Crown className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-[#36251D] text-sm">
                How Your Salon Booking Link Will Look
              </h2>
              <span className="text-[10px] font-mono tracking-wider uppercase px-2 py-0.5 rounded-full bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3] font-bold">
                Preview Mode
              </span>
            </div>
            <p className="text-xs text-[#756257] mt-0.5">
              Clients only ever see your studio&apos;s own link — never competing salons. Sign in to activate yours.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#E8D8C4]/80 border border-[#D9C8B3] text-[11px] font-mono text-[#756257]">
            <Globe className="w-3.5 h-3.5 text-[#9E7651] shrink-0" />
            <span>ruvexisolutions.com/book/your-salon-name</span>
          </div>
          <button
            type="button"
            onClick={() =>
              promptSignIn("Sign in to copy your salon's real booking URL and share it with clients.")
            }
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#E8D8C4] hover:bg-[#E4CFB7] text-[#36251D] border border-[#D9C8B3] transition-all cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-[#756257]" />
            Copy Link
          </button>
          <button
            type="button"
            onClick={() =>
              promptSignIn("Sign in to open and customize your own live booking link.")
            }
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] transition-all shadow-lg cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Sign In to Activate
          </button>
        </div>
      </div>

      {/* 1. Preview Studio Hero Banner Card */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl overflow-hidden shadow-2xl">
        <div
          className="h-44 sm:h-52 w-full relative flex items-end p-6 sm:p-8"
          style={{
            background:
              "linear-gradient(125deg, #241710 0%, #3E2A1E 52%, #7D5B3B 100%)",
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-[#1D130E]/90 via-[#1D130E]/45 to-black/15" />

          <div className="relative z-10 w-full flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#FBF8F2] border-2 border-[#D9C8B3] shadow-2xl flex items-center justify-center shrink-0">
                <span className="font-serif font-bold text-2xl sm:text-3xl text-[#36251D]">
                  Y
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider font-bold bg-[#F5ECE0] text-[#36251D] border border-[#D9C8B3]">
                    <BadgeCheck className="w-3 h-3" /> Your Branded Studio
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-[#36251D]/80 text-[#E4CFB7] border border-[#D9C8B3]/35">
                    Sample Preview
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#F5ECE0] tracking-tight">
                  Your Salon Studio Name
                </h1>
                <p className="text-xs sm:text-sm text-[#E8D8C4] line-clamp-1">
                  Your logo, custom banner, branches, treatments &amp; live chair availability appear here.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  promptSignIn("Sign in to enable your branded Hair & Scalp Consultation form.")
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#36251D] hover:bg-[#4A3329] text-[#F5ECE0] border border-[#D9C8B3]/40 transition-all shadow-md cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Book a Consultation</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  promptSignIn("Sign in to connect your salon phone number for one-tap client calls.")
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#E8D8C4]/90 hover:bg-[#E4CFB7] text-[#36251D] border border-[#D9C8B3] transition-all cursor-pointer"
              >
                <Phone className="w-3.5 h-3.5 text-[#36251D]" />
                <span>Call</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  promptSignIn("Sign in to connect your WhatsApp Desk to your booking link.")
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#25D366] border border-[#25D366]/30 transition-all cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Desk</span>
              </button>
            </div>
          </div>
        </div>

        {/* Metadata Strip */}
        <div className="px-6 sm:px-8 py-4 bg-[#FBF8F2] border-t border-[#D9C8B3] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-[#756257]">
            <MapPin className="w-4 h-4 text-[#36251D] shrink-0" />
            <div className="min-w-0">
              <span className="text-[#36251D] font-medium truncate block">
                Your Street Address, Your City
              </span>
              <button
                type="button"
                onClick={() =>
                  promptSignIn("Sign in to add your salon's exact Google Maps location.")
                }
                className="text-[11px] text-[#36251D] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Navigation className="w-2.5 h-2.5" /> Directions
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-[#756257]">
            <Clock className="w-4 h-4 text-[#36251D] shrink-0" />
            <div>
              <span className="text-[#36251D] font-medium block">10:00 AM – 8:30 PM</span>
              <span className="text-[11px] text-emerald-700 font-medium">
                Live slot collision protection
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-[#756257]">
            <Phone className="w-4 h-4 text-[#36251D] shrink-0" />
            <div>
              <span className="text-[#36251D] font-mono font-semibold block">
                +91 XXXXX XXXXX
              </span>
              <span className="text-[11px] text-[#9A8678]">Zero booking fees • Pay at studio</span>
            </div>
          </div>
        </div>
      </div>

      {/* Preview 5-Slot Gift Wheel Banner */}
      <button
        type="button"
        onClick={() =>
          promptSignIn("Sign in to enable the 5-slot Gift Wheel on your salon booking link.")
        }
        className="w-full text-left rounded-2xl border border-[#A97843]/45 bg-gradient-to-r from-[#241710] via-[#36251D] to-[#4A3224] text-[#F2E7D5] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg cursor-pointer"
      >
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#A97843] text-[#FFFDF9] flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-serif font-bold text-base text-[#F2E7D5]">
                5-Slot Gift Wheel
              </h3>
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#A97843]/25 text-[#E4CFB7] border border-[#A97843]/50 font-bold">
                Exclusive Discounts
              </span>
            </div>
            <p className="text-xs text-[#E4CFB7] mt-0.5">
              Boost bookings with spin-to-win discounts (15% off, ₹200 off, 20% combo) and complimentary salon gifts.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-[#F2E7D5] text-[#241710] shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-[#A97843]" />
          <span>Spin &amp; Win</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </button>

      {/* Preview AI Style Studio Entry */}
      <button
        type="button"
        onClick={() =>
          promptSignIn("Sign in to enable AI Style Studio previews on your salon booking link.")
        }
        className="w-full text-left bg-[#FBF8F2] hover:bg-[#FFFDF9] border border-[#D9C8B3] hover:border-[#36251D]/50 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm transition-all cursor-pointer"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#36251D] text-[#E4CFB7] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-serif font-bold text-base text-[#36251D]">
                AI Style Studio
              </h3>
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#E8D8C4] text-[#756257]">
                Optional Add-On
              </span>
            </div>
            <p className="text-xs text-[#756257] mt-0.5">
              Let clients discover face-matched hairstyles and attach their chosen look right to their booking.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#36251D] shrink-0">
          Preview Studio <ArrowRight className="w-4 h-4" />
        </span>
      </button>

      {/* 2. Step Progress Indicator */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-2 flex items-center justify-between gap-2 overflow-x-auto text-xs">
        {[
          { num: 1, label: "Choose Treatments", active: true },
          { num: 2, label: "Stylist, Date & Time", active: false },
          { num: 3, label: "Guest Details", active: false },
        ].map((item) => (
          <button
            key={item.num}
            type="button"
            onClick={() =>
              promptSignIn("Sign in to try the full booking flow with your own services and staff.")
            }
            className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              item.active
                ? "bg-[#36251D] text-[#F2E7D5] font-bold shadow-sm"
                : "text-[#756257] hover:text-[#36251D] hover:bg-[#E8D8C4]"
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold ${
                item.active
                  ? "bg-[#F2E7D5] text-[#36251D]"
                  : "bg-[#E8D8C4] border border-[#D9C8B3]"
              }`}
            >
              {item.num}
            </span>
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* 3. Main Preview Workspace + Sticky Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-5 sm:p-7 space-y-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-serif font-bold text-[#36251D]">Select Services</h2>
              <p className="text-xs text-[#9A8678]">
                Illustrative sample menu — sign in to display your salon&apos;s real services &amp; prices
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A8678]" />
              <input
                type="text"
                readOnly
                placeholder="Search treatments..."
                onClick={() =>
                  promptSignIn("Sign in to search and manage your salon's real treatment menu.")
                }
                className="w-full bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl pl-9 pr-4 py-2 text-xs text-[#36251D] placeholder-[#9A8678] cursor-pointer focus:outline-none"
              />
            </div>
          </div>

          {/* Sample Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {SAMPLE_CATEGORIES.map((cat, idx) => (
              <button
                key={cat}
                type="button"
                onClick={() =>
                  promptSignIn("Sign in to browse and organize your own service categories.")
                }
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  idx === 0
                    ? "bg-[#36251D] text-[#F2E7D5] font-bold"
                    : "bg-[#E8D8C4] text-[#756257] hover:text-[#36251D] border border-[#D9C8B3]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Sample Treatment Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {SAMPLE_SERVICES.map((svc) => (
              <button
                key={svc.id}
                type="button"
                onClick={() =>
                  promptSignIn(
                    "Sign in to select services, customize pricing, and accept real bookings on your own link."
                  )
                }
                className="text-left group cursor-pointer rounded-2xl p-4 border bg-[#E8D8C4] hover:bg-[#E4CFB7] border-[#D9C8B3] hover:border-[#36251D]/50 transition-all flex flex-col justify-between gap-3"
              >
                <div className="space-y-2 w-full">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[#756257]">
                        {svc.category}
                      </span>
                      <h3 className="text-sm font-bold text-[#36251D] leading-snug">
                        {svc.name}
                      </h3>
                    </div>
                    <span className="text-sm font-mono font-bold text-[#36251D] shrink-0">
                      {svc.price}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#756257] line-clamp-2 leading-relaxed">
                    {svc.description}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-[#D9C8B3] flex items-center justify-between text-xs w-full">
                  <span className="inline-flex items-center gap-1 text-[#756257] font-mono text-[11px]">
                    <Clock className="w-3.5 h-3.5 text-[#36251D]" />
                    {svc.duration}
                  </span>
                  <span className="px-3 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 bg-[#FBF8F2] text-[#36251D] border border-[#D9C8B3]">
                    <Plus className="w-3 h-3" /> Add
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right Sticky Summary Card */}
        <div className="lg:col-span-4 lg:sticky lg:top-6 bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
            <h3 className="font-serif font-bold text-base text-[#36251D]">Your Booking Summary</h3>
            <span className="text-xs font-mono text-[#756257]">Preview</span>
          </div>

          <div className="py-7 px-4 text-center text-xs text-[#756257] border border-dashed border-[#D9C8B3] rounded-2xl space-y-2">
            <Calendar className="w-6 h-6 text-[#9E7651] mx-auto" />
            <p>
              When clients visit your link, selected treatments, specialist, date, and real-time chair slots appear right here.
            </p>
          </div>

          <div className="pt-3 border-t border-[#D9C8B3] space-y-1.5">
            <div className="flex justify-between text-xs text-[#756257]">
              <span>Booking Commission</span>
              <span className="font-mono font-bold text-emerald-700">0% Forever</span>
            </div>
            <div className="flex justify-between items-baseline">
              <span className="text-sm font-bold text-[#36251D]">Total Estimate</span>
              <span className="text-xl font-mono font-bold text-[#36251D]">₹0</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              promptSignIn("Sign in to unlock your own salon booking link and start taking appointments.")
            }
            className="w-full py-3.5 px-4 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span>Sign In to Go Live</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sign In Required Modal */}
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1D130E]/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-preview-signin-title"
          onClick={() => setAuthModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 text-[#36251D]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#36251D] text-[#E4CFB7] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <button
                type="button"
                aria-label="Close sign in prompt"
                onClick={() => setAuthModalOpen(false)}
                className="p-1.5 rounded-lg text-[#9A8678] hover:text-[#36251D] hover:bg-[#E8D8C4] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <h3
                id="booking-preview-signin-title"
                className="text-xl font-serif font-bold text-[#36251D]"
              >
                Sign in to access your booking link
              </h3>
              <p className="text-xs text-[#756257] leading-relaxed">
                {authReason}
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <Link
                href="/login"
                className="w-full py-3 px-4 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs uppercase tracking-wider rounded-xl shadow-md flex items-center justify-center gap-2 transition-colors"
              >
                <span>Sign In to Your Salon</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/signup"
                className="w-full py-3 px-4 bg-[#E8D8C4] hover:bg-[#E4CFB7] text-[#36251D] border border-[#D9C8B3] font-bold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <span>Create Your Salon Account</span>
              </Link>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="w-full py-2 text-[11px] font-mono uppercase tracking-wider text-[#9A8678] hover:text-[#36251D] transition-colors cursor-pointer"
              >
                Continue Previewing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
