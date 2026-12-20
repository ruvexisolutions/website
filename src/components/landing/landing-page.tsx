"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, MotionConfig, useScroll, useTransform } from "framer-motion";
import { useRuvexi } from "@/lib/ruvexi-context";
import { formatCurrency } from "@/lib/utils";
import {
  EDITORIAL_EASE,
  EditorialReveal,
  EditorialStagger,
  EditorialStaggerItem,
  ScrollProgressRule,
  HospitalityMarqueeBanner,
} from "./motion-primitives";
import {
  Calendar,
  Receipt,
  Users,
  MessageSquare,
  Boxes,
  ShieldCheck,
  TrendingUp,
  ArrowRight,
  ChevronDown,
  Clock,
  Check,
  Scissors,
  Globe,
  DollarSign,
  Send,
  HelpCircle,
  QrCode,
  CreditCard,
  MapPin,
  Quote,
  Menu,
  X,
  Star,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { RuvexiLogo } from "@/components/brand/ruvexi-logo";

type StudioType = "hair" | "spa" | "barber" | "nail";

interface StudioProfile {
  id: StudioType;
  index: string;
  label: string;
  salonName: string;
  location: string;
  activeService: string;
  stylist: string;
  duration: string;
  amount: number;
  retailItem: string;
  retailAmount: number;
  image: string;
  chairs: number;
  curation: string;
}

const STUDIO_PROFILES: Record<StudioType, StudioProfile> = {
  hair: {
    id: "hair",
    index: "01",
    label: "Hair Atelier",
    salonName: "Maison Luxe Hair Atelier",
    location: "Indiranagar, Bengaluru",
    activeService: "Signature Balayage & Olaplex Gloss",
    stylist: "Priya Sharma · Creative Director",
    duration: "90 min",
    amount: 6500,
    retailItem: "Moroccanoil Treatment (100ml)",
    retailAmount: 3400,
    image: "/images/hero-showcase.webp",
    chairs: 8,
    curation: "Precision foil placement & multi-stage glossing",
  },
  spa: {
    id: "spa",
    index: "02",
    label: "Day Spa & Wellness",
    salonName: "Aura Holistic Ayurveda & Spa",
    location: "Juhu Tara Road, Mumbai",
    activeService: "Deep Tissue & Herbal Potli Ritual",
    stylist: "Sunita Verma · Master Therapist",
    duration: "75 min",
    amount: 4800,
    retailItem: "Forest Essentials Botanical Mist (200ml)",
    retailAmount: 2200,
    image: "/images/spa-wellness.webp",
    chairs: 6,
    curation: "Synchronized private suites with aroma cadence",
  },
  barber: {
    id: "barber",
    index: "03",
    label: "Barber Club",
    salonName: "The Blade & Comb Grooming Club",
    location: "Bandra West, Mumbai",
    activeService: "Royal Hot Towel Shave & Skin Fade",
    stylist: "Vikram Mehta · Lead Barber",
    duration: "45 min",
    amount: 1800,
    retailItem: "Matte Clay Pomade & Beard Elixir",
    retailAmount: 1600,
    image: "/images/barber-club.webp",
    chairs: 10,
    curation: "Traditional straight-edge craft & club memberships",
  },
  nail: {
    id: "nail",
    index: "04",
    label: "Nail Lounge",
    salonName: "Luxe Sculpted Nails & Lashes",
    location: "South Extension, New Delhi",
    activeService: "Sculpted Gel Extensions & Chrome Art",
    stylist: "Rohit Malhotra · Master Artist",
    duration: "60 min",
    amount: 2800,
    retailItem: "Botanical Cuticle Recovery Serum",
    retailAmount: 1200,
    image: "/images/nail-lounge.webp",
    chairs: 6,
    curation: "Custom hand-painted chrome & Russian manicure",
  },
};

export function LandingPage() {
  const { salon, showToast } = useRuvexi();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroImageY = useTransform(heroScrollProgress, [0, 1], [0, 72]);
  const heroImageScale = useTransform(heroScrollProgress, [0, 1], [1.02, 1.1]);

  // Active Interactive Studio Selector
  const [activeStudio, setActiveStudio] = useState<StudioType>("hair");
  const studio = STUDIO_PROFILES[activeStudio];

  // Interactive Sandbox Tab State
  const [activePreviewTab, setActivePreviewTab] = useState<"pos" | "calendar" | "whatsapp" | "formula">("pos");

  // POS Sandbox State
  const [posDiscount, setPosDiscount] = useState<number>(10);
  const [posPaymentMethod, setPosPaymentMethod] = useState<"UPI" | "Card" | "Cash">("UPI");
  const [posReceiptShown, setPosReceiptShown] = useState<boolean>(false);

  // WhatsApp Sandbox State
  const [waSent, setWaSent] = useState<boolean>(false);

  // ROI Calculator State
  const [chairsCount, setChairsCount] = useState<number>(8);
  const [avgTicket, setAvgTicket] = useState<number>(2200);
  const [clientsPerChairDay, setClientsPerChairDay] = useState<number>(5);

  // Pricing Interval
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("annual");

  // Mobile navigation drawer state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Feature Comparison Table collapse state
  const [showFeatureTable, setShowFeatureTable] = useState(true);

  // FAQ Accordion State
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // ROI Calculations
  const dailyTurnover = chairsCount * avgTicket * clientsPerChairDay;
  const monthlyTurnover = dailyTurnover * 26;
  const recoveredViaWhatsApp = Math.round(monthlyTurnover * 0.22);
  const hoursSavedPerMonth = chairsCount * 7;

  const handleSendWhatsAppTest = () => {
    setWaSent(true);
    showToast("Dispatched simulated VIP WhatsApp booking reminder to client Ananya");
    setTimeout(() => setWaSent(false), 5000);
  };

  const faqs = [
    {
      q: "How does Ruvexi differ from aggregators like Fresha or Zenoti?",
      a: "Marketplace aggregators take up to 20% cut per client booking and display rival salons right next to your brand. Ruvexi is a sovereign operating system: 0% transaction fees, 100% private client database, and your own custom branded booking portal.",
    },
    {
      q: "Can receptionists handle checkout without seeing owner profits or tax filings?",
      a: "Yes. Granular role-based security allows receptionists and stylists to manage daily calendars, seat walk-ins, and ring up sales while strictly restricting gross margins, staff payouts, and tax ledgers to salon owners.",
    },
    {
      q: "Does Ruvexi support instant receipt delivery and barcode scanners?",
      a: "Yes. Generates crisp instant digital receipts, paperless WhatsApp tax receipts, and connects seamlessly with standard barcode scanners for quick checkout.",
    },
    {
      q: "How does automated WhatsApp retention recover lapsed clients?",
      a: "Integrated directly with the official Meta Cloud API. Ruvexi monitors client service history and automatically dispatches personalized 28-day color refreshers, birthday VIP passes, and review requests with zero manual staff effort.",
    },
    {
      q: "Can we migrate our existing client formulas, inventory, and phone directory?",
      a: "Yes. Import client history, custom color formulas, and product catalog via CSV or Excel in 1 click. Our white-glove onboarding concierge ensures zero downtime during your switch.",
    },
    {
      q: "What happens if our salon loses WiFi connectivity during rush hours?",
      a: "Ruvexi runs on fast, cloud-synchronized Next.js web infrastructure backed by PostgreSQL and Railway APIs, so your front desk, calendar, and billing stay consistent across devices.",
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
    <div className="bg-[#F2E7D5] text-[#36251D] font-sans selection:bg-[#36251D] selection:text-[#F2E7D5] min-h-screen overflow-x-hidden">
      {/* Viewport Edge Scroll Progress Hairline */}
      <div className="fixed top-0 inset-x-0 z-[60] pointer-events-none">
        <ScrollProgressRule />
      </div>

      {/* Main Floating Glass Capsule Header */}
      <header className="fixed top-3.5 sm:top-5 inset-x-0 z-50 px-4 sm:px-6 pointer-events-none flex flex-col items-center">
        <div className="pointer-events-auto w-full lg:w-auto max-w-5xl rounded-full bg-[#FFFDF9]/74 backdrop-blur-2xl backdrop-saturate-150 border border-[#36251D]/12 ring-1 ring-white/80 shadow-[0_12px_38px_-6px_rgba(54,37,29,0.14),inset_0_1px_0_rgba(255,255,255,0.85)] px-3 sm:px-3.5 py-1.5 transition-all duration-300">
          <div className="flex items-center justify-between gap-3 sm:gap-5 lg:gap-6">
            {/* Compact Brand Mark */}
            <Link
              href="/"
              className="flex items-center pl-2 sm:pl-2.5 pr-1 py-1 shrink-0 transition-transform hover:scale-[1.02]"
              aria-label="RUVEXI Solutions homepage"
            >
              <RuvexiLogo size="sm" variant="dark" showSubtitle={false} />
            </Link>

            {/* Centered Navigation Pill Track (Title Case) */}
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-0.5 rounded-full bg-[#E8D8C4]/50 border border-[#D9C8B3]/60 p-1 text-[13px] font-medium text-[#5C473C]"
            >
              {[
                { href: "#studio-selector", label: "Salons" },
                { href: "#sandbox", label: "Live POS" },
                { href: "#workflows", label: "Features" },
                { href: "#comparison", label: "Why Us" },
                { href: "#pricing", label: "Pricing" },
                { href: "#faq", label: "FAQ" },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="px-3.5 py-1.5 rounded-full hover:bg-[#FFFDF9]/90 hover:text-[#36251D] hover:shadow-sm transition-all whitespace-nowrap"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            {/* Concentric Capsule Action Buttons & Mobile Hamburger */}
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/login"
                className="px-4 py-2 text-xs font-medium text-[#36251D] rounded-full bg-[#FFFDF9]/65 hover:bg-[#FFFDF9] border border-[#36251D]/15 transition-all whitespace-nowrap"
              >
                Sign In
              </Link>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Link
                  href="/signup"
                  className="inline-flex items-center px-4 sm:px-5 py-2 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-semibold text-xs tracking-wide rounded-full transition-colors shadow-sm whitespace-nowrap"
                >
                  Start Trial
                </Link>
              </motion.div>

              {/* Mobile Hamburger Toggle Button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-full text-[#36251D] bg-[#FFFDF9]/65 hover:bg-[#FFFDF9] border border-[#36251D]/12 transition-colors cursor-pointer"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-4 h-4 text-[#36251D]" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer Dropdown */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
              className="pointer-events-auto lg:hidden mt-2 w-full max-w-5xl rounded-3xl bg-[#FBF8F2]/92 backdrop-blur-2xl backdrop-saturate-150 border border-[#36251D]/12 ring-1 ring-white/80 shadow-2xl px-6 py-5 space-y-4"
            >
              <nav className="flex flex-col space-y-3 text-xs uppercase tracking-wider font-medium text-[#756257]">
                <a
                  href="#studio-selector"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 hover:text-[#36251D] transition-colors border-b border-[#D9C8B3]/70"
                >
                  Salons & Spas
                </a>
                <a
                  href="#sandbox"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 hover:text-[#36251D] transition-colors border-b border-[#D9C8B3]/70"
                >
                  Interactive POS Terminal
                </a>
                <a
                  href="#workflows"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 hover:text-[#36251D] transition-colors border-b border-[#D9C8B3]/70"
                >
                  Operational Features
                </a>
                <a
                  href="#comparison"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 hover:text-[#36251D] transition-colors border-b border-[#D9C8B3]/70"
                >
                  Why Ruvexi (Zero Commissions)
                </a>
                <a
                  href="#pricing"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 hover:text-[#36251D] transition-colors border-b border-[#D9C8B3]/70"
                >
                  Subscription Pricing
                </a>
                <a
                  href="#faq"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 hover:text-[#36251D] transition-colors"
                >
                  Frequently Asked Questions
                </a>
              </nav>

              <div className="pt-2 flex flex-col gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-2.5 bg-[#E8D8C4] text-[#36251D] font-medium text-xs uppercase tracking-wider rounded text-center border border-[#D9C8B3]"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-2.5 bg-[#36251D] text-[#F2E7D5] font-bold text-xs uppercase tracking-wider rounded text-center shadow-md"
                >
                  Begin 7-Day Free Trial
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Hero Section */}
      <section ref={heroRef} className="relative pt-24 pb-16 md:pt-32 md:pb-24 px-4 sm:px-6 lg:px-8 overflow-hidden bg-[#F2E7D5]">
        {/* Architectural Cream & Espresso Atrium Backdrop with Scroll Parallax */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <motion.img
            style={{ y: heroImageY, scale: heroImageScale }}
            src="/images/hero-bg.webp"
            alt="Luxury Cream and Espresso salon interior atmosphere"
            className="w-full h-full object-cover object-center will-change-transform"
            fetchPriority="high"
            decoding="async"
          />
          <div className="absolute inset-0 bg-[#F2E7D5]/22" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(242,231,213,0.82)_0%,rgba(242,231,213,0.34)_62%,rgba(242,231,213,0.68)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#F2E7D5] to-transparent" />
        </div>

        {/* Hero Content with z-10 */}
        <div className="relative z-10 max-w-5xl mx-auto text-center space-y-6">
          {/* Eyebrow Label */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.05, ease: EDITORIAL_EASE }}
            className="text-xs font-mono uppercase tracking-[0.25em] text-[#7A5438] font-semibold"
          >
            All-in-one software for salons and spas
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.12, ease: EDITORIAL_EASE }}
            className="font-serif text-4xl sm:text-6xl md:text-7xl font-normal text-[#36251D] tracking-tight leading-[1.08]"
          >
            Your salon deserves <br />
            <span className="italic font-light text-[#7A5438]">better business management</span>.
          </motion.h1>

          {/* Subheading */}
          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.22, ease: EDITORIAL_EASE }}
            className="max-w-2xl mx-auto text-base sm:text-lg text-[#5C473C] font-normal leading-relaxed"
          >
            Fast billing, chair booking, automated WhatsApp reminders, and staff commissions. Everything you need to manage daily salon rush — with zero booking fees.
          </motion.p>

          {/* Hero CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.32, ease: EDITORIAL_EASE }}
            className="flex flex-wrap items-center justify-center gap-4 pt-2"
          >
            <motion.div whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/signup"
                className="px-8 py-3.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs uppercase tracking-wider rounded-xl transition-colors flex items-center gap-2 group shadow-lg shadow-[#36251D]/20 cursor-pointer"
              >
                <span>Start Free Trial</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </motion.div>

            <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/dashboard"
                className="px-7 py-3.5 bg-[#FBF8F2]/90 hover:bg-[#FFFDF9] text-[#36251D] font-semibold text-xs uppercase tracking-wider rounded-xl border border-[#D9C8B3] shadow-sm transition-colors flex items-center gap-2"
              >
                <span>Open Salon POS</span>
              </Link>
            </motion.div>

            <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/book"
                className="px-6 py-3.5 text-[#36251D] hover:bg-[#E8D8C4]/75 font-medium text-xs uppercase tracking-wider transition-colors flex items-center gap-2 rounded-xl border border-transparent hover:border-[#D9C8B3]"
              >
                <Globe className="w-3.5 h-3.5 text-[#9E7651]" />
                <span>Online Booking Link</span>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Studio Showcase & Preview Section */}
      <section className="relative px-4 sm:px-6 lg:px-8 pt-4 pb-20 bg-[#F2E7D5]">
        <div className="max-w-5xl mx-auto text-center space-y-8">
          {/* Interactive Studio Archetype Switcher */}
          <EditorialReveal className="max-w-4xl mx-auto">
            <div id="studio-selector" className="scroll-mt-24">
              <div className="text-xs font-mono uppercase tracking-[0.2em] text-[#756257] mb-4">
                Choose your salon type:
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 sm:gap-6 border-b border-[#D9C8B3] pb-3">
                {(Object.keys(STUDIO_PROFILES) as StudioType[]).map((key) => {
                  const item = STUDIO_PROFILES[key];
                  const isSelected = activeStudio === key;
                  return (
                    <button
                      key={key}
                      onClick={() => setActiveStudio(key)}
                      className={`relative pb-2 text-xs tracking-wider transition-colors cursor-pointer flex items-center gap-2 ${
                        isSelected
                          ? "text-[#36251D] font-semibold"
                          : "text-[#756257] hover:text-[#36251D]"
                      }`}
                    >
                      <span className="font-mono text-[10px] text-[#756257]">{item.index}</span>
                      <span className="uppercase tracking-widest">{item.label}</span>
                      {isSelected && (
                        <motion.span
                          layoutId="studio-active-tab"
                          transition={{ type: "spring", stiffness: 360, damping: 32 }}
                          className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#9E7651]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </EditorialReveal>

          {/* Hero Visual Mockup Frame */}
          <EditorialReveal delay={0.1} className="pt-6 max-w-5xl mx-auto text-left">
            <div className="rounded-2xl overflow-hidden border border-[#D9C8B3] bg-[#F2E7D5] shadow-2xl">
              {/* Minimal Top Studio Bar */}
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D9C8B3] text-xs">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={studio.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 8 }}
                    transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                    className="flex items-center gap-3"
                  >
                    <div className="font-serif italic text-base text-[#36251D]">{studio.salonName}</div>
                    <span className="text-[#36251D]/20">/</span>
                    <div className="font-mono text-[11px] text-[#756257]">{studio.location}</div>
                  </motion.div>
                </AnimatePresence>
                <div className="font-mono text-[11px] text-[#756257] hidden sm:block">
                  {studio.chairs} Styling Chairs Active
                </div>
              </div>

              {/* Main Showcase Image */}
              <div className="relative aspect-[16/9] sm:aspect-[21/10] bg-[#E8D8C4] overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={studio.id}
                    src={studio.image}
                    alt={studio.salonName}
                    initial={{ opacity: 0, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.985 }}
                    transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
                    className="w-full h-full object-cover object-center"
                    loading="lazy"
                    decoding="async"
                  />
                </AnimatePresence>
                <div className="absolute inset-0 bg-gradient-to-t from-[#241710]/70 via-[#241710]/15 to-transparent pointer-events-none" />

                {/* Minimalist Understated Operational Strip */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={studio.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
                    className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 bg-[#F2E7D5]/95 backdrop-blur-xl border border-[#D9C8B3] p-4 rounded-xl flex flex-wrap items-center justify-between gap-4 shadow-lg"
                  >
                    <div className="space-y-0.5">
                      <div className="text-[10px] font-mono uppercase tracking-widest text-[#756257]">Current Service</div>
                      <div className="text-sm font-medium text-[#36251D]">{studio.activeService}</div>
                      <div className="text-xs text-[#756257]">{studio.stylist} · {studio.duration}</div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div>
                        <div className="text-[10px] font-mono uppercase tracking-widest text-[#756257]">Bill Amount</div>
                        <div className="font-mono text-base font-semibold text-[#36251D]">{formatCurrency(studio.amount)}</div>
                      </div>
                      <div className="hidden md:block">
                        <div className="text-[10px] font-mono uppercase tracking-widest text-[#756257]">Retail Product</div>
                        <div className="text-xs text-[#36251D]">{studio.retailItem}</div>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </EditorialReveal>

          {/* Metrics Row in Simple Words */}
          <EditorialStagger className="pt-6 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto text-left border-t border-[#D9C8B3]">
            <EditorialStaggerItem hoverLift className="space-y-1 p-2 rounded-lg transition-colors hover:bg-[#FBF8F2]/60">
              <div className="font-serif text-3xl font-normal text-[#36251D]">0%</div>
              <div className="text-xs text-[#756257] font-light">Zero commission. You keep 100% of your sales.</div>
            </EditorialStaggerItem>
            <EditorialStaggerItem hoverLift className="space-y-1 p-2 rounded-lg transition-colors hover:bg-[#FBF8F2]/60">
              <div className="font-serif text-3xl font-normal text-[#36251D]">5 Sec</div>
              <div className="text-xs text-[#756257] font-light">Fast checkout. Ring up bills in 5 seconds.</div>
            </EditorialStaggerItem>
            <EditorialStaggerItem hoverLift className="space-y-1 p-2 rounded-lg transition-colors hover:bg-[#FBF8F2]/60">
              <div className="font-serif text-3xl font-normal text-[#36251D]">100%</div>
              <div className="text-xs text-[#756257] font-light">Your client list stays private to your salon.</div>
            </EditorialStaggerItem>
            <EditorialStaggerItem hoverLift className="space-y-1 p-2 rounded-lg transition-colors hover:bg-[#FBF8F2]/60">
              <div className="font-serif text-3xl font-normal text-[#36251D]">WhatsApp</div>
              <div className="text-xs text-[#756257] font-light">Digital bills and appointment reminders.</div>
            </EditorialStaggerItem>
          </EditorialStagger>
        </div>
      </section>

      <HospitalityMarqueeBanner />

      {/* Interactive Operational Sandbox */}
      <section id="sandbox" className="scroll-mt-20 py-24 md:py-32 px-4 sm:px-6 lg:px-8 border-b border-[#D9C8B3] bg-[#FBF8F2]">
        <div className="max-w-6xl mx-auto space-y-12">
          <EditorialReveal className="text-center max-w-2xl mx-auto space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#9E7651] font-medium">
              01 / Operational Sandbox
            </div>
            <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#36251D] tracking-tight">
              Test core front-desk mechanics
            </h2>
            <p className="text-sm text-[#756257] font-light">
              Interact with real checkout calculations, chair scheduling matrices, and automated retention dispatches.
            </p>
          </EditorialReveal>

          {/* Sandbox Frame */}
          <EditorialReveal delay={0.1} className="bg-[#F2E7D5] border border-[#D9C8B3] rounded-2xl shadow-2xl overflow-hidden">
            {/* Minimalist Tab Bar */}
            <div className="flex flex-wrap items-center justify-between border-b border-[#D9C8B3] px-4 py-3 bg-[#F2E7D5] gap-3">
              <div className="flex items-center gap-2 overflow-x-auto">
                {[
                  { id: "pos" as const, label: "01. POS Billing" },
                  { id: "calendar" as const, label: "02. Chair Schedule" },
                  { id: "whatsapp" as const, label: "03. WhatsApp Pass" },
                  { id: "formula" as const, label: "04. Formula Vault" },
                ].map((tab) => {
                  const isActive = activePreviewTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActivePreviewTab(tab.id)}
                      className={`relative px-3.5 py-1.5 text-xs font-mono tracking-wider transition-colors cursor-pointer rounded whitespace-nowrap ${
                        isActive ? "text-[#36251D] font-medium" : "text-[#756257] hover:text-[#36251D]"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="sandbox-tab-pill"
                          transition={{ type: "spring", stiffness: 360, damping: 32 }}
                          className="absolute inset-0 bg-[#E8D8C4] rounded -z-0"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <div>
                <Link
                  href="/dashboard"
                  className="text-xs font-mono tracking-wider text-[#756257] hover:text-[#36251D] flex items-center gap-1.5 group"
                >
                  <span>Launch Live Terminal</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </div>

            {/* Tab Contents */}
            <div className="p-6 sm:p-8">
              <AnimatePresence mode="wait">
              {/* TAB 1: POS Billing */}
              {activePreviewTab === "pos" && (
                <motion.div
                  key="tab-pos"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-8"
                >
                  <div className="lg:col-span-7 space-y-5">
                    <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
                      <div>
                        <h3 className="font-serif text-lg text-[#36251D] font-normal">Active Checkout Folio</h3>
                        <p className="text-xs text-[#756257] font-mono mt-0.5">Station 01 · Client: Ananya Deshmukh</p>
                      </div>
                      <span className="font-mono text-[10px] uppercase tracking-widest text-[#756257]">
                        Live Transaction
                      </span>
                    </div>

                    {/* Cart Items */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between bg-[#FBF8F2] p-3.5 rounded-lg border border-[#D9C8B3]/70">
                        <div className="flex items-center gap-3">
                          <Scissors className="w-4 h-4 text-[#756257] shrink-0" />
                          <div>
                            <div className="text-xs font-medium text-[#36251D]">Signature Balayage & Olaplex Gloss</div>
                            <div className="text-[11px] text-[#756257]">Stylist: Priya Sharma · 90 min</div>
                          </div>
                        </div>
                        <div className="font-mono text-xs text-[#36251D]">₹6,500</div>
                      </div>

                      <div className="flex items-center justify-between bg-[#FBF8F2] p-3.5 rounded-lg border border-[#D9C8B3]/70">
                        <div className="flex items-center gap-3">
                          <Boxes className="w-4 h-4 text-[#756257] shrink-0" />
                          <div>
                            <div className="text-xs font-medium text-[#36251D]">Moroccanoil Treatment Original (100ml)</div>
                            <div className="text-[11px] text-[#756257]">Retail Take-home · Qty: 1</div>
                          </div>
                        </div>
                        <div className="font-mono text-xs text-[#36251D]">₹3,400</div>
                      </div>
                    </div>

                    {/* Discount Selector */}
                    <div className="bg-[#FBF8F2] p-3.5 rounded-lg border border-[#D9C8B3]/70 space-y-2">
                      <div className="flex items-center justify-between text-xs text-[#756257]">
                        <span>VIP Membership Privilege</span>
                        <span className="font-mono text-[#9E7651] font-semibold">{posDiscount}% applied</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {[0, 10, 15, 20].map((d) => (
                          <button
                            key={d}
                            onClick={() => setPosDiscount(d)}
                            className={`flex-1 py-1.5 rounded font-mono text-xs transition-all cursor-pointer ${
                              posDiscount === d
                                ? "bg-[#36251D] text-[#F2E7D5] font-bold"
                                : "bg-[#FFFDF9] text-[#756257] hover:bg-[#E8D8C4]"
                            }`}
                          >
                            {d === 0 ? "None" : `${d}%`}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Payment Tender */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-mono uppercase tracking-wider text-[#756257]">Tender Rail</label>
                      <div className="grid grid-cols-3 gap-2">
                        {(["UPI", "Card", "Cash"] as const).map((method) => (
                          <button
                            key={method}
                            onClick={() => setPosPaymentMethod(method)}
                            className={`py-2 px-3 rounded text-xs font-mono transition-all border cursor-pointer ${
                              posPaymentMethod === method
                                ? "border-[#9E7651] bg-[#E8D8C4] text-[#36251D] font-semibold"
                                : "border-[#D9C8B3] bg-[#FFFDF9] text-[#756257] hover:text-[#36251D]"
                            }`}
                          >
                            {method === "UPI" && "Dynamic UPI QR"}
                            {method === "Card" && "POS Card Terminal"}
                            {method === "Cash" && "Cash Tender"}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Receipt & Total */}
                  <div className="lg:col-span-5 bg-[#FFFDF9] p-5 rounded-xl border border-[#D9C8B3] flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
                        <span className="text-[11px] font-mono text-[#756257]">INVOICE BREAKDOWN</span>
                        <span className="text-[10px] font-mono text-[#756257]">GST 18% INCLUSIVE</span>
                      </div>

                      {(() => {
                        const sub = 9900;
                        const disc = Math.round((sub * posDiscount) / 100);
                        const taxable = sub - disc;
                        const gst = Math.round(taxable * 0.18);
                        const total = taxable + gst;

                        return (
                          <div className="py-4 space-y-2 text-xs font-light">
                            <div className="flex justify-between text-[#756257]">
                              <span>Service & Retail Gross</span>
                              <span className="font-mono text-[#36251D]">{formatCurrency(sub)}</span>
                            </div>
                            <div className="flex justify-between text-[#9E7651] font-medium">
                              <span>Privilege Reduction ({posDiscount}%)</span>
                              <span className="font-mono">-{formatCurrency(disc)}</span>
                            </div>
                            <div className="flex justify-between text-[#756257]">
                              <span>GST @ 18%</span>
                              <span className="font-mono text-[#36251D]">+{formatCurrency(gst)}</span>
                            </div>
                            <div className="h-px bg-[#D9C8B3] my-2"></div>
                            <div className="flex justify-between items-baseline pt-1">
                              <span className="text-sm font-medium text-[#36251D]">Net Settled</span>
                              <span className="font-serif text-2xl text-[#36251D]">
                                {formatCurrency(total)}
                              </span>
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    <div className="space-y-3 pt-4 border-t border-[#D9C8B3]">
                      <button
                        onClick={() => {
                          setPosReceiptShown(true);
                          showToast("Payment recorded. Paperless invoice dispatched via WhatsApp.");
                        }}
                        className="w-full py-3 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-medium text-xs uppercase tracking-wider rounded transition-all cursor-pointer"
                      >
                        Complete Settlement ({posPaymentMethod})
                      </button>

                      {posReceiptShown && (
                        <div className="p-2.5 rounded bg-[#FFFDF9] border border-[#D9C8B3] text-[#756257] text-xs font-mono flex items-center gap-2 animate-in fade-in duration-150">
                          <Check className="w-3.5 h-3.5 text-[#526B55] font-medium" />
                          <span>Digital tax invoice delivered to client WhatsApp</span>
                        </div>
                      )}
                    </div>

                    {/* Front Desk Snapshot */}
                    <div className="mt-4 rounded-lg overflow-hidden border border-[#D9C8B3] relative aspect-[16/9]">
                      <img
                        src="/images/checkout-pos.webp"
                        alt="Front Desk Checkout & WhatsApp E-Receipt"
                        className="w-full h-full object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB 2: Calendar Matrix */}
              {activePreviewTab === "calendar" && (
                <motion.div
                  key="tab-calendar"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                  className="space-y-5"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
                    <div>
                      <h3 className="font-serif text-lg text-[#36251D] font-normal">Station Schedule Matrix</h3>
                      <p className="text-xs text-[#756257] font-mono mt-0.5">Concurrency lock prevents duplicate chair allocations</p>
                    </div>
                    <span className="font-mono text-[11px] text-[#756257]">
                      SCHEDULE: 10:00 - 20:00
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {/* Chair 1 */}
                    <div className="bg-[#FFFDF9] p-4 rounded-lg border border-[#D9C8B3] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs text-[#9E7651] font-semibold">STATION 01</span>
                        <span className="text-[10px] font-mono text-[#756257]">OCCUPIED</span>
                      </div>
                      <div className="text-xs text-[#756257]">Priya Sharma · Creative Director</div>

                      <div className="p-3 bg-[#FFFDF9] border border-[#D9C8B3] rounded space-y-1">
                        <div className="font-mono text-[10px] text-[#9E7651]">11:00 - 12:30</div>
                        <div className="text-xs font-medium text-[#36251D]">Balayage & Olaplex Gloss</div>
                        <div className="text-[11px] text-[#756257]">Ananya D. · ₹6,500</div>
                      </div>

                      <div className="p-3 bg-[#FFFDF9] border border-[#D9C8B3]/70 rounded space-y-1">
                        <div className="font-mono text-[10px] text-[#756257]">14:00 - 15:00</div>
                        <div className="text-xs font-medium text-[#36251D]">K-Gloss Smoothing</div>
                        <div className="text-[11px] text-[#756257]">Rhea Sen · ₹4,200</div>
                      </div>
                    </div>

                    {/* Chair 2 */}
                    <div className="bg-[#FFFDF9] p-4 rounded-lg border border-[#D9C8B3] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs text-[#9E7651] font-semibold">STATION 02</span>
                        <span className="text-[10px] font-mono text-[#756257]">COMPLETED</span>
                      </div>
                      <div className="text-xs text-[#756257]">Rahul M. · Master Colorist</div>

                      <div className="p-3 bg-[#FFFDF9] border border-[#D9C8B3] rounded space-y-1">
                        <div className="font-mono text-[10px] text-[#756257]">10:30 - 11:45</div>
                        <div className="text-xs font-medium text-[#36251D]">Root Retouch & Cut</div>
                        <div className="text-[11px] text-[#756257]">Kavita S. · ₹3,200</div>
                      </div>

                      <div className="p-3 border border-dashed border-[#D9C8B3] rounded text-center py-4">
                        <span className="font-mono text-[11px] text-[#756257]">Available · 13:15</span>
                      </div>
                    </div>

                    {/* Chair 3 */}
                    <div className="bg-[#FFFDF9] p-4 rounded-lg border border-[#D9C8B3] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs text-[#9E7651] font-semibold">SUITE 03</span>
                        <span className="text-[10px] font-mono text-[#756257]">ACTIVE</span>
                      </div>
                      <div className="text-xs text-[#756257]">Sunita V. · Master Therapist</div>

                      <div className="p-3 bg-[#FFFDF9] border border-[#D9C8B3] rounded space-y-1">
                        <div className="font-mono text-[10px] text-[#756257]">11:00 - 12:15</div>
                        <div className="text-xs font-medium text-[#36251D]">Hydra-Infusion Facial</div>
                        <div className="text-[11px] text-[#756257]">Meera K. · ₹3,800</div>
                      </div>

                      <div className="p-3 border border-dashed border-[#D9C8B3] rounded text-center py-4">
                        <span className="font-mono text-[11px] text-[#756257]">Available · 13:00</span>
                      </div>
                    </div>

                    {/* Chair 4 */}
                    <div className="bg-[#FFFDF9] p-4 rounded-lg border border-[#D9C8B3] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs text-[#9E7651] font-semibold">STATION 04</span>
                        <span className="text-[10px] font-mono text-[#756257]">OCCUPIED</span>
                      </div>
                      <div className="text-xs text-[#756257]">Rohit M. · Nail Artist</div>

                      <div className="p-3 bg-[#FFFDF9] border border-[#D9C8B3] rounded space-y-1">
                        <div className="font-mono text-[10px] text-[#9E7651]">11:00 - 12:00</div>
                        <div className="text-xs font-medium text-[#36251D]">Sculpted Extensions</div>
                        <div className="text-[11px] text-[#756257]">Divya Sen · ₹2,400</div>
                      </div>

                      <div className="p-3 border border-dashed border-[#D9C8B3] rounded text-center py-4">
                        <span className="font-mono text-[11px] text-[#756257]">Available · 14:30</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB 3: WhatsApp Retention */}
              {activePreviewTab === "whatsapp" && (
                <motion.div
                  key="tab-whatsapp"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                  className="grid grid-cols-1 md:grid-cols-12 gap-8"
                >
                  <div className="md:col-span-5 space-y-5">
                    <div className="pb-3 border-b border-[#D9C8B3]">
                      <h3 className="font-serif text-lg text-[#36251D] font-normal">Automated Client Retention</h3>
                      <p className="text-xs text-[#756257] font-mono mt-0.5">Meta Cloud API · 0 manual intervention</p>
                    </div>

                    <div className="bg-[#FFFDF9] p-4 rounded-lg border border-[#D9C8B3] space-y-2.5 text-xs font-mono">
                      <div className="flex justify-between items-center text-[#756257]">
                        <span>Trigger Cadence</span>
                        <span className="text-[#36251D]">28 Days Post-Color</span>
                      </div>
                      <div className="flex justify-between items-center text-[#756257]">
                        <span>Client</span>
                        <span className="text-[#36251D]">Ananya Deshmukh</span>
                      </div>
                      <div className="flex justify-between items-center text-[#756257]">
                        <span>Stylist</span>
                        <span className="text-[#36251D]">Priya Sharma</span>
                      </div>
                      <div className="flex justify-between items-center text-[#756257]">
                        <span>Pass Code</span>
                        <span className="text-[#9E7651] font-semibold">GLOW15 (15% Privileged)</span>
                      </div>
                    </div>

                    <button
                      onClick={handleSendWhatsAppTest}
                      className="w-full py-3 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-medium text-xs uppercase tracking-wider rounded transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{waSent ? "Dispatched Successfully" : "Trigger Simulated Notification"}</span>
                    </button>
                  </div>

                  {/* Clean WhatsApp Mockup */}
                  <div className="md:col-span-7 bg-[#241710] text-[#F2E7D5] p-5 rounded-xl border border-[#4A352A] flex flex-col justify-between">
                    <div className="flex items-center justify-between pb-3 border-b border-[#4A352A]">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#36251D] border border-[#9E7651]/40 flex items-center justify-center text-[#F2E7D5] font-serif text-sm">
                          {salon.name.charAt(0)}
                        </div>
                        <div>
                          <div className="text-xs font-medium text-[#F2E7D5]">{salon.name}</div>
                          <div className="text-[10px] font-mono text-[#C8B49E]">Official Business Verification</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-[#C8B49E]">Delivered</span>
                    </div>

                    {/* Chat Bubble */}
                    <div className="py-6">
                      <div className="max-w-[85%] bg-[#36251D] text-[#F2E7D5] p-4 rounded-xl border border-[#4A352A] text-xs space-y-2 leading-relaxed font-light">
                        <p>
                          Good morning Ananya, it has been 4 weeks since your signature Balayage and Olaplex treatment with Priya at {salon.name}.
                        </p>
                        <p className="text-[#C8B49E]">
                          To maintain your blonde gloss without brassiness, your root retouch is recommended this week.
                        </p>
                        <div className="p-2.5 bg-[#241710] rounded border border-[#4A352A] font-mono text-[11px] text-[#E4CFB7] flex items-center justify-between">
                          <span>VIP Pass: GLOW15</span>
                          <span>15% SAVINGS</span>
                        </div>
                        <div className="pt-1 flex items-center justify-between text-[10px] text-[#C8B49E] font-mono">
                          <Link href="/book" className="text-[#E4CFB7] underline hover:text-[#F2E7D5]">
                            Reserve Preferred Station →
                          </Link>
                          <span>10:30</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-[10px] font-mono text-[#C8B49E] text-center border-t border-[#4A352A] pt-2">
                      Official Meta Cloud Infrastructure · Zero Spam Architecture
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB 4: Formula Vault */}
              {activePreviewTab === "formula" && (
                <motion.div
                  key="tab-formula"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                  className="space-y-5"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
                    <div>
                      <h3 className="font-serif text-lg text-[#36251D] font-normal">Technical Formulation History</h3>
                      <p className="text-xs text-[#756257] font-mono mt-0.5">Gram-level tint records · Patch-test validity ledger</p>
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-widest text-[#756257]">
                      SAFETY RECORD VERIFIED
                    </span>
                  </div>

                  <div className="bg-[#FFFDF9] p-5 rounded-lg border border-[#D9C8B3] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="font-serif text-base text-[#36251D]">Meera Kapoor</h4>
                        <p className="text-xs text-[#756257] font-mono mt-0.5">Client #1042 · 18 Lifetime Visits · Total Spend: ₹48,500</p>
                      </div>
                      <div className="font-mono text-xs text-[#756257]">
                        Patch Test: Valid (Oct 2026)
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                      <div className="bg-[#FBF8F2] p-4 rounded border border-[#D9C8B3] space-y-2">
                        <div className="text-xs font-mono uppercase tracking-wider text-[#9E7651] font-semibold">Formulation Entry:</div>
                        <div className="font-mono text-xs text-[#36251D] bg-[#FFFDF9] p-3 rounded border border-[#D9C8B3] leading-relaxed">
                          Schwarzkopf Igora 7-1 (30g) + 8-4 (15g)<br />
                          + 20 Vol Developer (45g)<br />
                          Gloss: Olaplex 4-in-1 (15 min)
                        </div>
                        <div className="text-[10px] font-mono text-[#756257]">Logged by Priya Sharma on 18 Sep 2026</div>
                      </div>

                      <div className="bg-[#FBF8F2] p-4 rounded border border-[#D9C8B3] space-y-2">
                        <div className="text-xs font-mono uppercase tracking-wider text-[#9E7651] font-semibold">Technical Notes:</div>
                        <p className="text-xs text-[#756257] leading-relaxed font-light">
                          Scalp sensitivity to high volume bleach. Prefers low-heat blowout with Moroccan Argan oil.
                          Cold brew coffee during extended foils.
                        </p>
                        <div className="pt-2 text-[10px] font-mono text-[#756257]">
                          Revisit Cycle: Every 28 Days
                        </div>
                      </div>

                      <div className="rounded overflow-hidden border border-[#D9C8B3] relative min-h-[140px] md:min-h-full">
                        <img
                          src="/images/stylist-consultation.webp"
                          alt="Stylist table-side consultation"
                          className="w-full h-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
              </AnimatePresence>
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* Visual Workflow Stories */}
      <section id="workflows" className="scroll-mt-20 py-24 md:py-36 px-4 sm:px-6 lg:px-8 border-b border-[#D9C8B3] bg-[#F2E7D5]">
        <div className="max-w-6xl mx-auto space-y-28">
          <EditorialReveal className="text-center max-w-2xl mx-auto space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#9E7651] font-medium">
              02 / Workflows
            </div>
            <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#36251D] tracking-tight">
              Built for salon precision
            </h2>
            <p className="text-sm text-[#756257] font-light">
              Eliminate front-desk bottlenecks, protect custom color formulas, and maximize chair utilization.
            </p>
          </EditorialReveal>

          {/* Story 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            <EditorialReveal xOffset={-20} yOffset={12} className="lg:col-span-6">
              <div className="group rounded-2xl overflow-hidden border border-[#D9C8B3] shadow-2xl bg-[#E8D8C4]">
                <img
                  src="/images/checkout-pos.webp"
                  alt="Modern salon front-desk checkout and WhatsApp receipt dispatch"
                  className="w-full h-[380px] object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </EditorialReveal>

            <EditorialReveal xOffset={20} yOffset={12} delay={0.08} className="lg:col-span-6 space-y-5">
              <div className="text-xs font-mono uppercase tracking-widest text-[#756257]">
                Front-Desk Velocity
              </div>
              <h3 className="font-serif text-3xl sm:text-4xl font-normal text-[#36251D] tracking-tight leading-snug">
                Five-second checkout. Zero paper friction.
              </h3>
              <p className="text-sm text-[#756257] font-light leading-relaxed">
                Eliminate paper slip jams, misplaced tax invoices, and manual billing calculations. Receptionists ring up services, scan retail items, apply tier perks, and accept dynamic UPI QR or split payments in seconds.
              </p>
              <div className="space-y-3 pt-2 text-xs font-light text-[#756257]">
                <div className="flex items-start gap-3">
                  <span className="font-mono text-[#756257]">01</span>
                  <span><strong className="text-[#36251D] font-medium">Dynamic UPI QR & Card Split:</strong> Split tenders across cash, card, and UPI without arithmetic errors.</span>
                </div>
                <div className="flex items-start gap-3">
                  <span className="font-mono text-[#756257]">02</span>
                  <span><strong className="text-[#36251D] font-medium">Paperless WhatsApp GST Invoices:</strong> Dispatches official PDF invoices directly to clients' phones, saving thousands in thermal paper rolls.</span>
                </div>
                <div className="flex items-start gap-3">
                  <span className="font-mono text-[#756257]">03</span>
                  <span><strong className="text-[#36251D] font-medium">Real-Time Cloud Sync:</strong> Ring up sales, update chairs, and reconcile GST invoices directly against your live salon database.</span>
                </div>
              </div>
            </EditorialReveal>
          </div>

          {/* Story 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            <EditorialReveal xOffset={-20} yOffset={12} delay={0.08} className="lg:col-span-6 space-y-5 order-2 lg:order-1">
              <div className="text-xs font-mono uppercase tracking-widest text-[#756257]">
                Technical Mastery
              </div>
              <h3 className="font-serif text-3xl sm:text-4xl font-normal text-[#36251D] tracking-tight leading-snug">
                Never lose a shade formula, developer volume, or allergy note.
              </h3>
              <p className="text-sm text-[#756257] font-light leading-relaxed">
                Retain client loyalty to your salon brand, not individual staff. Every shade recipe, balayage toner ratio, and patch-test countdown is securely stored in your private cloud vault. Stylists review formulas table-side on any tablet.
              </p>
              <div className="space-y-3 pt-2 text-xs font-light text-[#756257]">
                <div className="flex items-start gap-3">
                  <span className="font-mono text-[#756257]">01</span>
                  <span><strong className="text-[#36251D] font-medium">Gram-Level Precision:</strong> Exact tint and developer measurements with stylist timestamps ensure repeatable results.</span>
                </div>
                <div className="flex items-start gap-3">
                  <span className="font-mono text-[#756257]">02</span>
                  <span><strong className="text-[#36251D] font-medium">Allergy Patch-Test Expiry:</strong> Automated alerts ensure staff re-test sensitive clients prior to high-volume chemical treatments.</span>
                </div>
                <div className="flex items-start gap-3">
                  <span className="font-mono text-[#756257]">03</span>
                  <span><strong className="text-[#36251D] font-medium">Zero Stylist Dependency:</strong> When a stylist is away, colleagues can recreate exact client recipes with complete confidence.</span>
                </div>
              </div>
            </EditorialReveal>

            <EditorialReveal xOffset={20} yOffset={12} className="lg:col-span-6 order-1 lg:order-2">
              <div className="group rounded-2xl overflow-hidden border border-[#D9C8B3] shadow-2xl bg-[#E8D8C4]">
                <img
                  src="/images/stylist-consultation.webp"
                  alt="Stylist consulting with client in salon chair"
                  className="w-full h-[380px] object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </EditorialReveal>
          </div>

          {/* Story 3 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            <EditorialReveal xOffset={-20} yOffset={12} className="lg:col-span-6">
              <div className="group rounded-2xl overflow-hidden border border-[#D9C8B3] shadow-2xl bg-[#E8D8C4]">
                <img
                  src="/images/spa-wellness.webp"
                  alt="Luxury day spa treatment suite"
                  className="w-full h-[380px] object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </EditorialReveal>

            <EditorialReveal xOffset={20} yOffset={12} delay={0.08} className="lg:col-span-6 space-y-5">
              <div className="text-xs font-mono uppercase tracking-widest text-[#756257]">
                Facility Concurrency
              </div>
              <h3 className="font-serif text-3xl sm:text-4xl font-normal text-[#36251D] tracking-tight leading-snug">
                Every styling station and therapy suite at maximum yield.
              </h3>
              <p className="text-sm text-[#756257] font-light leading-relaxed">
                A multi-station visual diary giving reception complete clarity. Seat walk-in guests effortlessly, assign specialist therapists based on certification, and schedule multi-hour ritual packages without collisions.
              </p>
              <div className="space-y-3 pt-2 text-xs font-light text-[#756257]">
                <div className="flex items-start gap-3">
                  <span className="font-mono text-[#756257]">01</span>
                  <span><strong className="text-[#36251D] font-medium">Concurrency Lock:</strong> Guarantees that two receptionists cannot book the same station or therapist simultaneously.</span>
                </div>
                <div className="flex items-start gap-3">
                  <span className="font-mono text-[#756257]">02</span>
                  <span><strong className="text-[#36251D] font-medium">Turnover Signals:</strong> Notifies housekeeping when a treatment suite is vacated and ready for reset.</span>
                </div>
                <div className="flex items-start gap-3">
                  <span className="font-mono text-[#756257]">03</span>
                  <span><strong className="text-[#36251D] font-medium">Direct Booking:</strong> Your booking portal promotes only your salon — never featuring competitor discounts.</span>
                </div>
              </div>
            </EditorialReveal>
          </div>
        </div>
      </section>

      {/* Bento Grid: 6 Core Platform Pillars */}
      <section id="features" className="scroll-mt-20 py-24 md:py-32 px-4 sm:px-6 lg:px-8 border-b border-[#D9C8B3] bg-[#FBF8F2]">
        <div className="max-w-6xl mx-auto space-y-16">
          <EditorialReveal className="text-center max-w-2xl mx-auto space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#9E7651] font-medium">
              03 / Capabilities
            </div>
            <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#36251D] tracking-tight">
              Architected for high-volume studios
            </h2>
            <p className="text-sm text-[#756257] font-light">
              Intuitive interfaces that receptionists and stylists master within their first shift.
            </p>
          </EditorialReveal>

          <EditorialStagger className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <EditorialStaggerItem hoverLift className="p-7 rounded-xl border border-[#D9C8B3] hover:border-[#9E7651] bg-[#FFFDF9] space-y-4 transition-colors shadow-sm hover:shadow-lg">
              <div className="font-mono text-xs text-[#9E7651]">01 / TENDER</div>
              <h3 className="font-serif text-xl font-normal text-[#36251D]">Rapid POS & E-Billing</h3>
              <p className="text-xs text-[#756257] font-light leading-relaxed">
                Accept cash, UPI, or cards on a unified folio. Apply privilege discounts and deliver digital GST invoices directly via WhatsApp.
              </p>
            </EditorialStaggerItem>

            <EditorialStaggerItem hoverLift className="p-7 rounded-xl border border-[#D9C8B3] hover:border-[#9E7651] bg-[#FFFDF9] space-y-4 transition-colors shadow-sm hover:shadow-lg">
              <div className="font-mono text-xs text-[#9E7651]">02 / CALENDAR</div>
              <h3 className="font-serif text-xl font-normal text-[#36251D]">Chair Schedule Matrix</h3>
              <p className="text-xs text-[#756257] font-light leading-relaxed">
                Clear daily planner displaying station occupancy. Drag-and-drop service adjustments, seat walk-ins, and prevent double bookings.
              </p>
            </EditorialStaggerItem>

            <EditorialStaggerItem hoverLift className="p-7 rounded-xl border border-[#D9C8B3] hover:border-[#9E7651] bg-[#FFFDF9] space-y-4 transition-colors shadow-sm hover:shadow-lg">
              <div className="font-mono text-xs text-[#9E7651]">03 / RETENTION</div>
              <h3 className="font-serif text-xl font-normal text-[#36251D]">Meta WhatsApp Cloud</h3>
              <p className="text-xs text-[#756257] font-light leading-relaxed">
                Automated 24h appointment reminders, birthday passes, and 28-day color refresh prompts that maintain steady repeat visits.
              </p>
            </EditorialStaggerItem>

            <EditorialStaggerItem hoverLift className="p-7 rounded-xl border border-[#D9C8B3] hover:border-[#9E7651] bg-[#FFFDF9] space-y-4 transition-colors shadow-sm hover:shadow-lg">
              <div className="font-mono text-xs text-[#9E7651]">04 / PERSONNEL</div>
              <h3 className="font-serif text-xl font-normal text-[#36251D]">Attendance & Commissions</h3>
              <p className="text-xs text-[#756257] font-light leading-relaxed">
                One-tap staff clock-in with transparent calculation of service splits, retail incentives, and gratuities for payroll clarity.
              </p>
            </EditorialStaggerItem>

            <EditorialStaggerItem hoverLift className="p-7 rounded-xl border border-[#D9C8B3] hover:border-[#9E7651] bg-[#FFFDF9] space-y-4 transition-colors shadow-sm hover:shadow-lg">
              <div className="font-mono text-xs text-[#9E7651]">05 / SALON PRODUCTS</div>
              <h3 className="font-serif text-xl font-normal text-[#36251D]">Salon &amp; Homecare Ledger</h3>
              <p className="text-xs text-[#756257] font-light leading-relaxed">
                Differentiate in-salon product consumption from take-home homecare stock. Depletes automatically at checkout with threshold reorder alerts.
              </p>
            </EditorialStaggerItem>

            <EditorialStaggerItem hoverLift className="p-7 rounded-xl border border-[#D9C8B3] hover:border-[#9E7651] bg-[#FFFDF9] space-y-4 transition-colors shadow-sm hover:shadow-lg">
              <div className="font-mono text-xs text-[#9E7651]">06 / DOMAIN</div>
              <h3 className="font-serif text-xl font-normal text-[#36251D]">Sovereign Booking Portal</h3>
              <p className="text-xs text-[#756257] font-light leading-relaxed">
                Custom booking URL under your salon brand. Zero marketplace commissions and zero rival advertisements.
              </p>
            </EditorialStaggerItem>
          </EditorialStagger>
        </div>
      </section>

      {/* Comparison Matrix */}
      <section id="comparison" className="scroll-mt-20 py-24 md:py-32 px-4 sm:px-6 lg:px-8 border-b border-[#D9C8B3] bg-[#F2E7D5]">
        <div className="max-w-5xl mx-auto space-y-12">
          <EditorialReveal className="text-center max-w-2xl mx-auto space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#9E7651] font-medium">
              04 / Sovereignty
            </div>
            <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#36251D] tracking-tight">
              Sovereign software vs aggregators
            </h2>
            <p className="text-sm text-[#756257] font-light">
              Why leading studios avoid giving away 20% of customer lifetime value.
            </p>
          </EditorialReveal>

          <EditorialReveal delay={0.08} className="overflow-x-auto rounded-xl border border-[#D9C8B3] bg-[#F2E7D5] shadow-md">
            <table className="w-full text-left text-xs border-collapse font-light">
              <thead>
                <tr className="border-b border-[#D9C8B3] text-[#756257] font-mono text-[11px]">
                  <th className="py-4 px-5">CAPABILITY</th>
                  <th className="py-4 px-5 text-[#36251D] bg-[#FBF8F2]">Ruvexi</th>
                  <th className="py-4 px-5">FRESHA</th>
                  <th className="py-4 px-5">ZENOTI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9C8B3]/70">
                <tr>
                  <td className="py-4 px-5 text-[#36251D] font-medium">New Client Booking Fee</td>
                  <td className="py-4 px-5 text-[#526B55] font-medium font-mono bg-[#FBF8F2]">0% Free</td>
                  <td className="py-4 px-5 text-[#756257]">20% per booking</td>
                  <td className="py-4 px-5 text-[#756257]">Custom gateway cuts</td>
                </tr>
                <tr>
                  <td className="py-4 px-5 text-[#36251D] font-medium">Competitor Ads on Booking Link</td>
                  <td className="py-4 px-5 text-[#526B55] font-medium font-mono bg-[#FBF8F2]">Zero (Private)</td>
                  <td className="py-4 px-5 text-[#756257]">Yes (Promotes rivals)</td>
                  <td className="py-4 px-5 text-[#756257]">No</td>
                </tr>
                <tr>
                  <td className="py-4 px-5 text-[#36251D] font-medium">WhatsApp Cloud API Automation</td>
                  <td className="py-4 px-5 text-[#526B55] font-medium font-mono bg-[#FBF8F2]">Included</td>
                  <td className="py-4 px-5 text-[#756257]">SMS with surcharge</td>
                  <td className="py-4 px-5 text-[#756257]">Paid enterprise add-on</td>
                </tr>
                <tr>
                  <td className="py-4 px-5 text-[#36251D] font-medium">Gram Formulation & Patch-Test Ledger</td>
                  <td className="py-4 px-5 text-[#526B55] font-medium font-mono bg-[#FBF8F2]">Included</td>
                  <td className="py-4 px-5 text-[#756257]">Basic freeform note</td>
                  <td className="py-4 px-5 text-[#756257]">Yes</td>
                </tr>
                <tr>
                  <td className="py-4 px-5 text-[#36251D] font-medium">Customer Database Ownership</td>
                  <td className="py-4 px-5 text-[#526B55] font-medium font-mono bg-[#FBF8F2]">100% Sovereign</td>
                  <td className="py-4 px-5 text-[#756257]">Shared marketplace pool</td>
                  <td className="py-4 px-5 text-[#756257]">Private enterprise</td>
                </tr>
              </tbody>
            </table>
          </EditorialReveal>
        </div>
      </section>

      {/* Plans & Pricing */}
      <section id="pricing" className="scroll-mt-20 py-24 md:py-32 px-4 sm:px-6 lg:px-8 border-b border-[#D9C8B3] bg-[#FBF8F2]">
        <div className="max-w-5xl mx-auto space-y-12">
          <EditorialReveal className="text-center max-w-2xl mx-auto space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#9E7651] font-medium">
              05 / Pricing
            </div>
            <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#36251D] tracking-tight">
              Transparent monthly plans
            </h2>
            <p className="text-sm text-[#756257] font-light">
              Zero transaction cuts. Zero commission lock-ins.
            </p>

            <div className="inline-flex items-center border border-[#D9C8B3] p-1 rounded bg-[#F2E7D5] font-mono text-xs mt-2">
              <button
                onClick={() => setBillingCycle("monthly")}
                className={`relative px-3.5 py-1.5 rounded transition-colors cursor-pointer ${
                  billingCycle === "monthly" ? "text-[#36251D] font-medium" : "text-[#756257] hover:text-[#36251D]"
                }`}
              >
                {billingCycle === "monthly" && (
                  <motion.span
                    layoutId="billing-cycle-pill"
                    transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    className="absolute inset-0 bg-[#E8D8C4] rounded"
                  />
                )}
                <span className="relative z-10">Monthly</span>
              </button>
              <button
                onClick={() => setBillingCycle("annual")}
                className={`relative px-3.5 py-1.5 rounded transition-colors cursor-pointer flex items-center gap-1.5 ${
                  billingCycle === "annual" ? "text-[#36251D] font-medium" : "text-[#756257] hover:text-[#36251D]"
                }`}
              >
                {billingCycle === "annual" && (
                  <motion.span
                    layoutId="billing-cycle-pill"
                    transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    className="absolute inset-0 bg-[#E8D8C4] rounded"
                  />
                )}
                <span className="relative z-10">Annual</span>
                <span className="relative z-10 text-[10px] text-[#9E7651] font-bold">Up to -20%</span>
              </button>
            </div>
          </EditorialReveal>

          <EditorialStagger className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Plan 1 */}
            <EditorialStaggerItem hoverLift className="p-7 rounded-xl border border-[#D9C8B3] bg-[#FFFDF9] space-y-6 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-[#9E7651] font-semibold">Web + Mobile App</div>
                  <div className="font-serif text-xl text-[#36251D]">Starter Studio</div>
                  <div className="text-xs text-[#756257] font-light">1 branch, up to 3 chairs &amp; 6 staff.</div>
                </div>
                <div className="pt-2">
                  <span className="font-serif text-3xl text-[#36251D]">
                    {billingCycle === "annual" ? "₹1,499" : "₹1,799"}
                  </span>
                  <span className="text-xs text-[#756257] font-mono"> / month</span>
                </div>
                <div className="space-y-2 text-xs font-light text-[#756257] pt-3 border-t border-[#D9C8B3]">
                  <div>· Combined Web Dashboard + Mobile App</div>
                  <div>· Staff Self-Billing &amp; POS (Pending + Tips)</div>
                  <div>· Appointments, Customer CRM &amp; Edit Details</div>
                  <div>· Salon &amp; Homecare Stock (30% Alerts)</div>
                  <div>· Public Online Booking Link &amp; Basic Reports</div>
                </div>
              </div>
              <Link
                href="/signup"
                className="w-full py-2.5 border border-[#D9C8B3] text-[#36251D] hover:bg-[#E8D8C4]/70 font-medium text-xs uppercase tracking-wider rounded text-center block transition-all"
              >
                Begin Trial
              </Link>
            </EditorialStaggerItem>

            {/* Plan 2 - Featured Espresso Card */}
            <EditorialStaggerItem hoverLift className="p-7 rounded-xl border border-[#36251D] bg-[#241710] text-[#F2E7D5] space-y-6 flex flex-col justify-between relative shadow-2xl">
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-[#E4CFB7] font-semibold">Web + Mobile App · Most Popular</div>
                  <div className="font-serif text-xl text-[#F2E7D5]">Growth Studio</div>
                  <div className="text-xs text-[#E4CFB7] font-light">Up to 2 branches, 10 chairs &amp; 20 staff.</div>
                </div>
                <div className="pt-2">
                  <span className="font-serif text-3xl text-[#E4CFB7]">
                    {billingCycle === "annual" ? "₹4,799" : "₹5,999"}
                  </span>
                  <span className="text-xs text-[#9A8678] font-mono"> / month</span>
                </div>
                <div className="space-y-2 text-xs font-light text-[#F2E7D5] pt-3 border-t border-[#36251D]">
                  <div>· Everything in Starter (Web + App)</div>
                  <div>· Receptionist &amp; Staff Dual Billing Mode</div>
                  <div>· AI Suite (Assistant, Insights, Marketing &amp; Receptionist)</div>
                  <div>· GPS Geofenced Check-In &amp; Live Presence</div>
                  <div>· Memberships, Loyalty Cards, Bill Editing &amp; Payroll</div>
                  <div>· Meta WhatsApp Cloud API &amp; Campaigns</div>
                </div>
              </div>
              <Link
                href="/signup"
                className="w-full py-2.5 bg-[#F2E7D5] hover:bg-[#FFFDF9] text-[#36251D] font-bold text-xs uppercase tracking-wider rounded text-center block transition-all shadow-md"
              >
                Begin Trial
              </Link>
            </EditorialStaggerItem>

            {/* Plan 3 */}
            <EditorialStaggerItem hoverLift className="p-7 rounded-xl border border-[#D9C8B3] bg-[#FFFDF9] space-y-6 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-[#9E7651] font-semibold">Web + Mobile App · Unlimited</div>
                  <div className="font-serif text-xl text-[#36251D]">Multi-Branch Chain</div>
                  <div className="text-xs text-[#756257] font-light">Franchise groups and multi-location brands.</div>
                </div>
                <div className="pt-2">
                  <span className="font-serif text-3xl text-[#36251D]">
                    {billingCycle === "annual" ? "₹10,399" : "₹12,999"}
                  </span>
                  <span className="text-xs text-[#756257] font-mono"> / month</span>
                </div>
                <div className="space-y-2 text-xs font-light text-[#756257] pt-3 border-t border-[#D9C8B3]">
                  <div>· Everything in Growth (Web + App)</div>
                  <div>· Unlimited Branches, Chairs &amp; Staff</div>
                  <div>· Multi-Branch Consolidation &amp; Loyalty Sync</div>
                  <div>· AI Style Studio Virtual Try-On</div>
                  <div>· Custom Domain &amp; White-Label Booking</div>
                  <div>· Dedicated Concierge &amp; Priority SLA</div>
                </div>
              </div>
              <Link
                href="/support"
                className="w-full py-2.5 border border-[#D9C8B3] text-[#36251D] hover:bg-[#E8D8C4]/70 font-medium text-xs uppercase tracking-wider rounded text-center block transition-all"
              >
                Contact Concierge
              </Link>
            </EditorialStaggerItem>
          </EditorialStagger>

          {/* Deep Feature Comparison Matrix */}
          <div className="pt-8 space-y-6">
            <div className="flex items-center justify-between border-t border-[#D9C8B3] pt-8">
              <div>
                <h3 className="font-serif text-xl text-[#36251D] font-medium">Detailed Feature Comparison</h3>
                <p className="text-xs text-[#756257] font-light mt-0.5">
                  See exactly what capabilities are unlocked in each edition.
                </p>
              </div>
              <button
                onClick={() => setShowFeatureTable(!showFeatureTable)}
                className="text-xs font-mono uppercase tracking-wider text-[#36251D] hover:underline cursor-pointer flex items-center gap-1"
              >
                {showFeatureTable ? "Hide Matrix" : "View Matrix"}
                <motion.span animate={{ rotate: showFeatureTable ? 180 : 0 }} transition={{ duration: 0.25 }}>
                  <ChevronDown className="w-3.5 h-3.5" />
                </motion.span>
              </button>
            </div>

            <AnimatePresence initial={false}>
            {showFeatureTable && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
                className="overflow-hidden"
              >
              <div className="overflow-x-auto rounded-xl border border-[#D9C8B3] bg-[#F2E7D5]">
                <table className="w-full text-left text-xs border-collapse font-light">
                  <thead>
                    <tr className="border-b border-[#D9C8B3] text-[#756257] font-mono text-[11px]">
                      <th className="py-3.5 px-5">CAPABILITY</th>
                      <th className="py-3.5 px-5 text-[#756257]">STARTER</th>
                      <th className="py-3.5 px-5 text-[#36251D] bg-[#FBF8F2]">GROWTH</th>
                      <th className="py-3.5 px-5 text-[#756257]">MULTI-BRANCH</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D9C8B3]/70">
                    <tr>
                      <td className="py-3 px-5 text-[#36251D] font-medium">Web Dashboard + Mobile App Included</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium">Combined</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium bg-[#FBF8F2]">Combined</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium">Combined</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-5 text-[#36251D] font-medium">Branches / Chairs / Staff Limits</td>
                      <td className="py-3 px-5 text-[#756257] font-mono">1 / 3 / 6</td>
                      <td className="py-3 px-5 text-[#36251D] font-mono bg-[#FBF8F2]">2 / 10 / 20</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium font-mono">Unlimited</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-5 text-[#36251D] font-medium">Billing Modes (Staff vs Receptionist)</td>
                      <td className="py-3 px-5 text-[#756257]">Staff Self-Billing</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium bg-[#FBF8F2]">Receptionist + Staff Dual Mode</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium">Dual Mode Per Branch</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-5 text-[#36251D] font-medium">AI Suite (Assistant, Insights, Marketing &amp; Receptionist)</td>
                      <td className="py-3 px-5 text-[#9A8678]">Add-on available</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium bg-[#FBF8F2]">Included</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium">Included + Style Studio Try-On</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-5 text-[#36251D] font-medium">GPS Geofenced Check-In &amp; Live Presence</td>
                      <td className="py-3 px-5 text-[#9A8678]">Add-on available</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium bg-[#FBF8F2]">Included (100m default)</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium">Multi-Branch Geofence</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-5 text-[#36251D] font-medium">Memberships, Loyalty Cards &amp; Bill Editing</td>
                      <td className="py-3 px-5 text-[#9A8678]">Upgrade to Growth</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium bg-[#FBF8F2]">Included</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium">Cross-Branch Sync</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-5 text-[#36251D] font-medium">POS Billing (Pending Bills, Stylist Tips &amp; UPI)</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium">Included</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium bg-[#FBF8F2]">Included</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium">Included</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-5 text-[#36251D] font-medium">Automated Meta WhatsApp Dispatches</td>
                      <td className="py-3 px-5 text-[#9A8678]">Manual Web links</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium bg-[#FBF8F2]">Official Meta API</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium">Dedicated WABA + Green Tick</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-5 text-[#36251D] font-medium">Client Formulation & Chemical Vault</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium">Basic Notes</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium bg-[#FBF8F2]">Full Gram Ledger</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium">Cross-branch Formula Sync</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-5 text-[#36251D] font-medium">Staff Split Commission & Attendance Engine</td>
                      <td className="py-3 px-5 text-[#9A8678]">Basic</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium bg-[#FBF8F2]">Dynamic Tiers + Tips</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium">Multi-branch Payroll Sync</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-5 text-[#36251D] font-medium">Salon &amp; Homecare Stock Ledger</td>
                      <td className="py-3 px-5 text-[#9A8678]">Basic Stock List</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium bg-[#FBF8F2]">Automated Alerts</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium">Inter-Branch Stock Transfer</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-5 text-[#36251D] font-medium">Sovereign Branded Online Booking Portal</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium">Standard URL</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium bg-[#FBF8F2]">Custom Subdomain</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium">White-label Custom Domain</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-5 text-[#36251D] font-medium">Zero Marketplace Transaction Fees</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium font-mono">0% Forever</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium font-mono bg-[#FBF8F2]">0% Forever</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium font-mono">0% Forever</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-5 text-[#36251D] font-medium">White-Glove Migration from Zenoti / Fresha</td>
                      <td className="py-3 px-5 text-[#9A8678]">Self-serve CSV</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium bg-[#FBF8F2]">Guided Concierge</td>
                      <td className="py-3 px-5 text-[#526B55] font-medium">Dedicated Account Manager</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              </motion.div>
            )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id="faq" className="scroll-mt-20 py-24 md:py-32 px-4 sm:px-6 lg:px-8 border-b border-[#D9C8B3] bg-[#F2E7D5]">
        <div className="max-w-3xl mx-auto space-y-10">
          <EditorialReveal className="text-center space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#9E7651] font-medium">
              06 / Frequently Asked Questions
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#36251D] tracking-tight">
              Frequently asked questions
            </h2>
          </EditorialReveal>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="border border-[#D9C8B3] rounded-lg overflow-hidden bg-[#FFFDF9] transition-colors hover:border-[#9E7651]/70"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full py-4 px-5 text-left text-sm font-medium text-[#36251D] flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.25, ease: EDITORIAL_EASE }}>
                      <ChevronDown className={`w-4 h-4 shrink-0 ${isOpen ? "text-[#36251D]" : "text-[#756257]"}`} />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-5 pt-2 text-xs text-[#756257] font-light leading-relaxed border-t border-[#D9C8B3]/70">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Editorial Final Callout */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-[#FBF8F2] text-center border-b border-[#D9C8B3]">
        <EditorialReveal className="max-w-3xl mx-auto space-y-6">
          <div className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#9E7651] font-medium">
            Deployment
          </div>
          <h2 className="font-serif text-4xl sm:text-5xl font-normal text-[#36251D] tracking-tight">
            Run your salon. Build your business. Leave the complexity to RUVEXI.
          </h2>
          <p className="max-w-xl mx-auto text-sm text-[#756257] font-light leading-relaxed">
            Seven days complimentary trial access. Zero commission lock-ins. Seamless data migration from existing spreadsheets or aggregators.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <motion.div whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/signup"
                className="inline-block px-8 py-3.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs uppercase tracking-wider rounded transition-colors shadow-xl"
              >
                Start 7-Day Free Trial
              </Link>
            </motion.div>
            <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/dashboard"
                className="inline-block px-8 py-3.5 bg-transparent hover:bg-[#E8D8C4] text-[#36251D] font-medium text-xs uppercase tracking-wider rounded border border-[#36251D] transition-colors"
              >
                Open Reception Terminal
              </Link>
            </motion.div>
          </div>
        </EditorialReveal>
      </section>

      {/* Comprehensive Editorial Footer */}
      <footer className="bg-[#241710] py-20 px-4 sm:px-6 lg:px-8 text-xs text-[#E4CFB7] border-t border-[#36251D]">
        <div className="max-w-7xl mx-auto space-y-14">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-10">
            {/* Brand Column */}
            <div className="col-span-2 space-y-4">
              <RuvexiLogo size="md" variant="light" showSubtitle={true} />
              <p className="text-[#C8B49E] text-xs max-w-sm font-light leading-relaxed">
                The sovereign management operating system for high-volume hair salons, master barber clubs, and luxury aesthetic wellness clinics.
              </p>
            </div>

            {/* Front Desk & Operations */}
            <div className="space-y-3">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#F2E7D5]">Operations</div>
              <ul className="space-y-2 text-[#C8B49E] font-light">
                <li><Link href="/front-desk" className="hover:text-[#F2E7D5] transition-colors">Front Desk Counter</Link></li>
                <li><Link href="/pos" className="hover:text-[#F2E7D5] transition-colors">POS & Digital Invoicing</Link></li>
                <li><Link href="/calendar" className="hover:text-[#F2E7D5] transition-colors">Chair Scheduler Matrix</Link></li>
                <li><Link href="/staff" className="hover:text-[#F2E7D5] transition-colors">Staff Clock-In & Tips</Link></li>
                <li><Link href="/inventory" className="hover:text-[#F2E7D5] transition-colors">Backbar & Stock Ledger</Link></li>
              </ul>
            </div>

            {/* Growth & Retention */}
            <div className="space-y-3">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#F2E7D5]">Client Growth</div>
              <ul className="space-y-2 text-[#C8B49E] font-light">
                <li><Link href="/customers" className="hover:text-[#F2E7D5] transition-colors">Client CRM & Formulas</Link></li>
                <li><Link href="/whatsapp" className="hover:text-[#F2E7D5] transition-colors">WhatsApp Dispatches</Link></li>
                <li><Link href="/book" className="hover:text-[#F2E7D5] transition-colors">Online Booking Link</Link></li>
                <li><Link href="/owner" className="hover:text-[#F2E7D5] transition-colors">Owner Analytics & BI</Link></li>
                <li><Link href="/reports" className="hover:text-[#F2E7D5] transition-colors">GST Tax & Sales Reports</Link></li>
              </ul>
            </div>

            {/* Compliance & Trust */}
            <div className="space-y-3">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#F2E7D5]">Enterprise Trust</div>
              <ul className="space-y-2 text-[#C8B49E] font-light">
                <li className="flex items-center gap-1.5 text-[#E4CFB7]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#526B55] font-medium shrink-0" />
                  <span>GST E-Invoicing Ready</span>
                </li>
                <li className="flex items-center gap-1.5 text-[#E4CFB7]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#526B55] font-medium shrink-0" />
                  <span>Meta Cloud API Partner</span>
                </li>
                <li className="flex items-center gap-1.5 text-[#E4CFB7]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#526B55] font-medium shrink-0" />
                  <span>Zero Marketplace Cuts</span>
                </li>
                <li className="flex items-center gap-1.5 text-[#E4CFB7]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#526B55] font-medium shrink-0" />
                  <span>256-Bit TLS Encryption</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Copyright & Legal Links */}
          <div className="pt-8 border-t border-[#36251D] flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] font-mono text-[#9A8678]">
            <div>
              © {new Date().getFullYear()} RUVEXI Solutions. Built for independent salons across India.
            </div>
            <div className="flex items-center gap-6">
              <Link href="/login" className="hover:text-[#F2E7D5] transition-colors">Staff Login</Link>
              <Link href="/signup" className="hover:text-[#F2E7D5] transition-colors">Start Free Trial</Link>
              <span className="text-[#756257]">·</span>
              <Link href="/privacy" className="hover:text-[#F2E7D5] transition-colors">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-[#F2E7D5] transition-colors">Terms of Service</Link>
              <Link href="/support" className="hover:text-[#F2E7D5] transition-colors">Support</Link>
              <span className="text-[#756257]">·</span>
              <span>v2.8 Enterprise</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
    </MotionConfig>
  );
}
