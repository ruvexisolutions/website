"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRuvexi } from "@/lib/ruvexi-context";
import { useBranchScope } from "@/lib/branch-scope";
import { formatCurrency } from "@/lib/utils";
import { RuvexiLogo } from "./brand/ruvexi-logo";
import {
  formatRunningOutOfStockMessage,
  getStockPercentage,
  isInventoryRunningOutOfStock,
} from "@/lib/inventory-alerts";
import { FrontDeskView } from "./front-desk-view";
import { OverviewView } from "./overview-view";
import { PosView } from "./pos-view";
import { StaffView } from "./staff-view";
import { InventoryView } from "./inventory-view";
import { CrmFollowupsView } from "./crm-followups-view";
import { CalendarView } from "./calendar-view";
import { BookingPreviewView } from "./booking-preview-view";
import { CustomersView } from "./customers-view";
import { ServicesView } from "./services-view";
import { ReportsView } from "./reports-view";
import { SettingsView } from "./settings-view";
import { SubscriptionView } from "./subscription-view";
import { ZenotiEnterpriseModal } from "./zenoti-enterprise-modal";
import { OwnerOnboardingModal } from "./owner-onboarding-modal";
import { RoleSwitcher } from "./role-switcher";
import { RolePermissionGuard } from "./role-permission-guard";
import { StaffCheckInBanner } from "./staff/staff-checkin-banner";
import {
  canAccessTab,
  getRoleConfig,
  normalizeBillingMode,
  DashboardTab,
  UserRole,
} from "@/lib/role-permissions";
import {
  LayoutDashboard,
  Receipt,
  Users,
  Boxes,
  MessageSquare,
  Calendar,
  Globe,
  Building2,
  Menu,
  X,
  Clock,
  Scissors,
  BarChart3,
  Settings as SettingsIcon,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  LogOut,
  Plus,
  Lock,
  Search,
  Bell,
  PanelLeftClose,
  PanelLeft,
  AlertTriangle,
  ArrowUpRight,
  Command,
  ImagePlus,
} from "lucide-react";

export type TabType =
  | "frontdesk"
  | "overview"
  | "calendar"
  | "pos"
  | "customers"
  | "services"
  | "staff"
  | "inventory"
  | "followups"
  | "reports"
  | "booking"
  | "settings"
  | "subscription";

const tabToPathMap: Record<TabType, string> = {
  frontdesk: "/front-desk",
  overview: "/overview",
  calendar: "/calendar",
  pos: "/pos",
  customers: "/customers",
  services: "/services",
  staff: "/staff",
  inventory: "/inventory",
  followups: "/whatsapp",
  reports: "/reports",
  booking: "/book",
  settings: "/settings",
  subscription: "/subscription",
};

interface DemoShellProps {
  initialTab?: TabType;
  initialSubTab?: string;
}

export function DemoShell({ initialTab = "frontdesk", initialSubTab }: DemoShellProps) {
  const router = useRouter();
  const {
    user,
    salon,
    followUps,
    inventory,
    staff,
    invoices,
    customers,
    services,
    appointments,
    logout,
    isBackendConnected,
    syncStatus,
    showToast,
    isAuthHydrated,
    setActiveBranchId,
    refreshWorkspace,
  } = useRuvexi();

  const [selectedBranch, setSelectedBranch] = useState(salon.branch || salon.city || "Main Branch");
  const hasPickedBranchRef = useRef(false);
  const { branches: shellBranches, effectiveBranchId: shellBranchId } = useBranchScope(
    user,
    selectedBranch,
    salon.branch
  );
  const activeBranchObj = shellBranches.find((b: any) => b.id === shellBranchId) as any;
  const effectiveBillingMode = normalizeBillingMode(
    activeBranchObj?.effectiveBillingMode ||
      activeBranchObj?.billingMode ||
      (user as any)?.effectiveBillingMode ||
      (salon as any)?.effectiveBillingMode ||
      (salon as any)?.billingMode
  );

  const userRole = ((user?.role as UserRole) || "owner");
  const roleConfig = getRoleConfig(userRole, effectiveBillingMode);
  const canManageBranches = roleConfig.capabilities.canManageBranches;

  const [activeTab, setActiveTab] = useState<TabType>(() => {
    if (canAccessTab(user?.role, initialTab, effectiveBillingMode)) return initialTab;
    return roleConfig.defaultTab;
  });

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isZenotiModalOpen, setIsZenotiModalOpen] = useState(false);
  const [showOwnerOnboarding, setShowOwnerOnboarding] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>("");

  // Default multi-branch managers to consolidated view until a branch is chosen, and keep activeBranchId in sync
  useEffect(() => {
    if (
      canManageBranches &&
      shellBranches.length > 1 &&
      !hasPickedBranchRef.current &&
      selectedBranch !== "All Centers (Consolidated Enterprise Group)"
    ) {
      setSelectedBranch("All Centers (Consolidated Enterprise Group)");
      setActiveBranchId("");
      return;
    }
    if (!canManageBranches && (user as any)?.branchId) {
      setActiveBranchId(String((user as any).branchId));
    } else if (shellBranches.length > 1 && shellBranchId) {
      setActiveBranchId(shellBranchId);
    } else {
      setActiveBranchId("");
    }
  }, [canManageBranches, shellBranches.length, shellBranchId, selectedBranch, user, setActiveBranchId]);

  // Lock receptionist to their assigned branch
  useEffect(() => {
    if (!canManageBranches && ((user as any)?.branchId || (user as any)?.branch)) {
      setSelectedBranch((user as any).branchId || (user as any).branch);
    }
  }, [user, canManageBranches]);

  // Trigger first-time onboarding form for newly signed-up / Google-registered owners
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!user || !roleConfig.capabilities.canEditSalonSettings) {
      setShowOwnerOnboarding(false);
      return;
    }

    const onboardingDoneKey = salon?.id ? `Ruvexi_onboarded_${salon.id}` : "";
    const alreadyOnboarded = onboardingDoneKey
      ? localStorage.getItem(onboardingDoneKey) === "true"
      : false;

    if (alreadyOnboarded) {
      setShowOwnerOnboarding(false);
      return;
    }

    const flaggedNew = localStorage.getItem("Ruvexi_needs_onboarding") === "true";
    const hasMissingCoreProfile =
      Boolean(salon?.id) &&
      (!salon?.phone ||
        salon.phone === "+91 98000 00000" ||
        !salon?.address ||
        !salon?.upiId ||
        services.length === 0);

    if (flaggedNew || hasMissingCoreProfile) {
      setShowOwnerOnboarding(true);
    }
  }, [user, salon?.id, salon?.phone, salon?.address, salon?.upiId, services.length, roleConfig.capabilities.canEditSalonSettings]);

  // Search & Notifications Popover States
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  // Sync tab if user switches role or billing mode changes
  useEffect(() => {
    if (!canAccessTab(user?.role, activeTab, effectiveBillingMode)) {
      setActiveTab(roleConfig.defaultTab);
    }
  }, [user?.role, effectiveBillingMode, activeTab, roleConfig.defaultTab]);

  // Live IST Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Global Keyboard Shortcut: Ctrl+K / Cmd+K for command palette search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setIsSearchOpen(false);
        setIsNotificationsOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close notifications on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Strict Authentication Guard (wait for initial client storage hydration)
  useEffect(() => {
    if (isAuthHydrated && !user) {
      router.push("/login");
    }
  }, [isAuthHydrated, user, router]);

  const handleSelectTab = (tabId: TabType) => {
    const resolvedTab = canAccessTab(user?.role, tabId, effectiveBillingMode) ? tabId : roleConfig.defaultTab;
    setActiveTab(resolvedTab);
    setMobileMenuOpen(false);
    if (resolvedTab === "overview" || resolvedTab === "pos" || resolvedTab === "reports") {
      refreshWorkspace();
    }
    if (typeof window !== "undefined" && tabToPathMap[resolvedTab]) {
      const targetPath = tabToPathMap[resolvedTab];
      const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";
      if (currentPath !== targetPath) {
        const nextUrl = window.location.search ? `${targetPath}${window.location.search}` : targetPath;
        window.history.pushState({ tab: resolvedTab }, "", nextUrl);
      }
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const pathToTab = Object.fromEntries(
      Object.entries(tabToPathMap).map(([k, v]) => [v, k as TabType])
    );
    const onPopState = () => {
      const normalizedPath = window.location.pathname.replace(/\/+$/, "") || "/";
      const matched = normalizedPath === "/dashboard" ? roleConfig.defaultTab : pathToTab[normalizedPath];
      if (matched && canAccessTab(user?.role, matched, effectiveBillingMode)) {
        setActiveTab(matched);
      } else {
        setActiveTab(roleConfig.defaultTab);
      }
      setMobileMenuOpen(false);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [user?.role, roleConfig.defaultTab]);

  const totalTodayRevenue = invoices.reduce((acc, inv) => acc + (inv.total || inv.grandTotal || 0), 0);
  const clockedInStaffCount = staff.filter((s) => s.isClockedIn || s.status === "clocked_in").length;
  const pendingFollowUps = followUps.filter((f) => f.status === "pending" || f.status === "Pending").length;
  const lowStockItems = inventory.filter((i) => isInventoryRunningOutOfStock(i));
  const totalNotifications = lowStockItems.length + (pendingFollowUps > 0 ? 1 : 0);

  const handleGoToPosFromCalendar = (
    customerName: string,
    serviceName: string,
    staffName: string
  ) => {
    try {
      sessionStorage.setItem(
        "Ruvexi_pos_prefill",
        JSON.stringify({ customerName, serviceName, staffName })
      );
    } catch {}
    handleSelectTab("pos");
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const isManager = roleConfig.role === "SALON_MANAGER";
  const isStaffMember = roleConfig.role === "SALON_STAFF";

  const navSections = isManager
    ? [
        {
          title: "MANAGEMENT",
          items: [
            {
              id: "overview" as TabType,
              label: "Business Overview",
              icon: LayoutDashboard,
              badge: null,
            },
            {
              id: "reports" as TabType,
              label: "Reports & Analytics",
              icon: BarChart3,
              badge: "P&L",
              badgeColor: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
            },
          ],
        },
        {
          title: "SALON OPERATIONS",
          items: [
            {
              id: "frontdesk" as TabType,
              label: "Front Desk Counter",
              icon: CheckCircle2,
              badge: "Live",
              badgeColor: "bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30",
            },
            {
              id: "calendar" as TabType,
              label: "Appointment Calendar",
              icon: Calendar,
              badge: appointments.length > 0 ? `${appointments.length}` : null,
              badgeColor: "bg-[#60A5FA]/15 text-[#60A5FA] border-[#60A5FA]/30",
            },
            {
              id: "pos" as TabType,
              label: "POS Billing & Checkout",
              icon: Receipt,
              badge: "Quick",
              badgeColor: "bg-[#36251D]/15 text-[#36251D] border-[#36251D]/30",
            },
            {
              id: "customers" as TabType,
              label: "Customer CRM",
              icon: Users,
              badge: customers.length > 0 ? `${customers.length}` : null,
              badgeColor: "bg-purple-500/15 text-purple-400 border-purple-500/30",
            },
            {
              id: "services" as TabType,
              label: "Services & Pricing",
              icon: Scissors,
              badge: null,
            },
            {
              id: "staff" as TabType,
              label: "Staff & Schedules",
              icon: Users,
              badge: clockedInStaffCount > 0 ? `${clockedInStaffCount} In` : null,
              badgeColor: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
            },
            {
              id: "inventory" as TabType,
              label: "Salon Products",
              icon: Boxes,
              badge: lowStockItems.length > 0 ? `${lowStockItems.length} Low` : null,
              badgeColor: "bg-amber-500/15 text-amber-400 border-amber-500/30",
            },
            {
              id: "followups" as TabType,
              label: "WhatsApp & Notifications",
              icon: MessageSquare,
              badge: pendingFollowUps > 0 ? `${pendingFollowUps}` : null,
              badgeColor: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
            },
          ],
        },
        {
          title: "ADMINISTRATION",
          items: [
            {
              id: "settings" as TabType,
              label: "Salon Settings",
              icon: SettingsIcon,
              badge: null,
            },
            {
              id: "subscription" as TabType,
              label: "Subscription & Trial",
              icon: ShieldCheck,
              badge: salon.subscriptionStatus === "trial" ? "Trial" : "Pro",
              badgeColor: "bg-[#36251D]/15 text-[#36251D] border-[#36251D]/30",
            },
          ],
        },
      ]
    : isStaffMember
      ? [
          {
            title: effectiveBillingMode === "staff_self_billing" ? "MY CHAIR & SELF-BILLING" : "MY SALON WORKSPACE",
            items: [
              ...(effectiveBillingMode === "staff_self_billing"
                ? [
                    {
                      id: "pos" as TabType,
                      label: "Self-Billing POS",
                      icon: Receipt,
                      badge: "Self",
                      badgeColor: "bg-[#36251D]/15 text-[#36251D] border-[#36251D]/30",
                    },
                    {
                      id: "frontdesk" as TabType,
                      label: "My Chair Queue",
                      icon: CheckCircle2,
                      badge: "Live",
                      badgeColor: "bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30",
                    },
                  ]
                : []),
              {
                id: "customers" as TabType,
                label: "My Clients & CRM",
                icon: Users,
                badge: customers.length > 0 ? `${customers.length}` : null,
                badgeColor: "bg-purple-500/15 text-purple-400 border-purple-500/30",
              },
              {
                id: "calendar" as TabType,
                label: "My Appointments",
                icon: Calendar,
                badge: appointments.length > 0 ? `${appointments.length}` : null,
                badgeColor: "bg-[#60A5FA]/15 text-[#60A5FA] border-[#60A5FA]/30",
              },
              {
                id: "services" as TabType,
                label: "Services Catalog",
                icon: Scissors,
                badge: "View",
              },
            ],
          },
        ]
      : [
        {
          title: "FRONT DESK OPERATIONS",
          items: [
            {
              id: "frontdesk" as TabType,
              label: "Front Desk Counter",
              icon: CheckCircle2,
              badge: "Live",
              badgeColor: "bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30",
            },
            {
              id: "calendar" as TabType,
              label: "Appointment Calendar",
              icon: Calendar,
              badge: appointments.length > 0 ? `${appointments.length}` : null,
              badgeColor: "bg-[#60A5FA]/15 text-[#60A5FA] border-[#60A5FA]/30",
            },
            {
              id: "pos" as TabType,
              label: "POS Billing & Checkout",
              icon: Receipt,
              badge: "Quick",
              badgeColor: "bg-[#36251D]/15 text-[#36251D] border-[#36251D]/30",
            },
            {
              id: "customers" as TabType,
              label: "Customer CRM",
              icon: Users,
              badge: customers.length > 0 ? `${customers.length}` : null,
              badgeColor: "bg-purple-500/15 text-purple-400 border-purple-500/30",
            },
            {
              id: "services" as TabType,
              label: "Services Catalog",
              icon: Scissors,
              badge: "View",
            },
            {
              id: "staff" as TabType,
              label: "Staff Availability",
              icon: Users,
              badge: clockedInStaffCount > 0 ? `${clockedInStaffCount} In` : null,
              badgeColor: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
            },
          ],
        },
      ];

  const getActiveTabTitle = () => {
    for (const sec of navSections) {
      const found = sec.items.find((i) => i.id === activeTab);
      if (found) return found.label;
    }
    const tabTitles: Record<string, string> = {
      frontdesk: "Front Desk Counter",
      calendar: "Appointment Calendar",
      pos: "POS Billing & Checkout",
      customers: "Customer CRM",
      services: "Services & Pricing",
      staff: "Staff Availability",
      overview: "Daily Overview",
      owner: "Salon Owner View",
      inventory: "Salon Products",
      followups: "WhatsApp Retention",
      reports: "Sales & Tax Reports",
      booking: "Online Booking Site",
      settings: "Salon Settings",
    };
    return tabTitles[activeTab] || "Front Desk Counter";
  };

  // Filter items for command palette search
  const filteredCustomersSearch = searchQuery.trim()
    ? customers.filter((c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.phone.includes(searchQuery)
    ).slice(0, 4)
    : [];

  const filteredServicesSearch = searchQuery.trim()
    ? services.filter((s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.category.toLowerCase().includes(searchQuery.toLowerCase())
    ).slice(0, 4)
    : [];

  const filteredInventorySearch = searchQuery.trim()
    ? inventory.filter((i) =>
      i.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.sku.toLowerCase().includes(searchQuery.toLowerCase())
    ).slice(0, 4)
    : [];

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F2E7D5] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-[#E8D8C4] border border-[#D9C8B3] flex items-center justify-center text-[#36251D] mb-4 shadow-xl">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="font-serif text-xl font-bold text-[#36251D] mb-2">Access Restricted</h2>
        <p className="text-xs text-[#9A8678] max-w-sm mb-6 leading-relaxed">
          Authentication is required to access the Ruvexi management operating system. Please sign in with your credentials.
        </p>
        <Link
          href="/login"
          className="px-6 py-2.5 rounded-xl bg-[#36251D] text-[#F2E7D5] font-bold text-xs hover:bg-[#241710] transition-all shadow-md"
        >
          Proceed to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2E7D5] flex flex-col font-sans text-[#36251D] antialiased selection:bg-[#36251D]/30 selection:text-[#36251D]">
      <div className="flex-1 flex min-h-screen">
        {/* ============================================================ */}
        {/* DESKTOP SIDE NAVIGATION BAR */}
        {/* ============================================================ */}
        <aside
          className={`hidden lg:flex bg-[#FBF8F2] border-r border-[#D9C8B3] flex-col justify-between shrink-0 h-screen sticky top-0 z-30 shadow-2xl transition-all duration-200 ${isSidebarCollapsed ? "w-20" : "w-64 xl:w-72"
            }`}
        >
          {/* Top Brand & Branch Header */}
          <div className="p-4 border-b border-[#D9C8B3] space-y-3.5">
            {/* Salon Brand Title with Ruvexi Logo & Collapse Toggle */}
            <div className="flex items-center justify-between">
              <Link href="/" className="hover:opacity-90 transition-opacity">
                {isSidebarCollapsed ? (
                  (salon.logoUrl || salon.logo) ? (
                    <img
                      src={salon.logoUrl || salon.logo}
                      alt={salon.name}
                      className="w-9 h-9 rounded-xl object-cover border border-[#36251D]/40 shadow-sm"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] flex items-center justify-center text-[#36251D] font-black text-sm">
                      {salon.name ? salon.name.substring(0, 2).toUpperCase() : "BC"}
                    </div>
                  )
                ) : (
                  <RuvexiLogo size="sm" variant="dark" showSubtitle={true} />
                )}
              </Link>
              <button
                onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                className="p-1.5 rounded-lg text-[#9A8678] hover:text-[#36251D] hover:bg-[#E8D8C4] transition-colors"
                title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
              >
                {isSidebarCollapsed ? (
                  <PanelLeft className="w-4 h-4 text-[#36251D]" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Middle Nav Items (Receptionist Operations) */}
          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {navSections.map((section) => (
              <div key={section.title} className="space-y-1">
                {!isSidebarCollapsed && (
                  <div className="px-3 text-[10px] font-mono uppercase tracking-wider text-[#9A8678]">
                    {section.title}
                  </div>
                )}
                <nav className="space-y-0.5">
                  {section.items.map((item: any) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;

                    return (
                      <button
                        key={item.label}
                        onClick={() => handleSelectTab(item.id)}
                        className={`w-full flex items-center ${
                          isSidebarCollapsed ? "justify-center px-0 py-2.5" : "justify-between px-3 py-2"
                        } rounded-xl text-xs font-medium transition-all text-left cursor-pointer ${
                          isActive
                            ? "bg-[#36251D] text-[#F2E7D5] shadow-sm font-semibold"
                            : "text-[#756257] hover:text-[#36251D] hover:bg-[#E8D8C4]"
                        }`}
                        title={item.label}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              isActive ? "text-[#F2E7D5]" : "text-[#9A8678]"
                            }`}
                          />
                          {!isSidebarCollapsed && <span>{item.label}</span>}
                        </div>
                        {!isSidebarCollapsed && item.badge && (
                          <span
                            className={`text-[9px] font-mono px-1.5 py-0.5 rounded-full border ${
                              isActive
                                ? "bg-[#241710] text-[#F2E7D5] border-[#756257]/40"
                                : item.badgeColor || "bg-[#E8D8C4] text-[#756257] border-[#D9C8B3]"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>

          {/* Bottom Footer Info & Real Authenticated User Profile */}
          <div className="p-3 border-t border-[#D9C8B3] bg-[#F2E7D5] space-y-2">
            {/* Authenticated User Card */}
            <div
              className={`flex items-center ${
                isSidebarCollapsed ? "justify-center p-1.5" : "justify-between p-2.5"
              } bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl shadow-sm`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-[#36251D] text-[#F2E7D5] flex items-center justify-center text-xs font-black shrink-0 overflow-hidden">
                  {user?.avatar && (user.avatar.startsWith("http") || user.avatar.startsWith("/") || user.avatar.startsWith("data:")) ? (
                    <img
                      src={user.avatar}
                      alt={user?.name || "User"}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    (user?.avatar || user?.name || "R").charAt(0).toUpperCase()
                  )}
                </div>
                {!isSidebarCollapsed && (
                  <div className="min-w-0">
                    <div className="font-medium text-xs text-[#36251D] truncate">
                      {user?.name || roleConfig.shortTitle}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border ${roleConfig.badgeClasses}`}>
                        {roleConfig.shortTitle}
                      </span>
                    </div>
                  </div>
                )}
              </div>
              {!isSidebarCollapsed && (
                <button
                  onClick={handleLogout}
                  className="p-1.5 rounded-lg text-[#9A8678] hover:text-[#F87171] hover:bg-[#F87171]/10 transition-colors cursor-pointer"
                  title="Sign out of Ruvexi"
                  aria-label="Sign out of Ruvexi"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Quick Links (when expanded) */}
            {!isSidebarCollapsed && user?.role === "admin" && (
              <div className="flex items-center justify-end text-[11px] text-[#9A8678] font-medium px-1">
                <Link
                  href="/admin"
                  className="text-[#36251D] hover:text-[#EAB308] font-bold flex items-center gap-1 transition-colors"
                  title="Ruvexi Platform Super Admin Hub"
                >
                  <ShieldCheck className="w-3 h-3 text-[#36251D]" />
                  <span>Super Admin</span>
                </Link>
              </div>
            )}
          </div>
        </aside>

        {/* ============================================================ */}
        {/* MOBILE DRAWER NAVIGATION */}
        {/* ============================================================ */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex">
            <div className="bg-[#FBF8F2] border-r border-[#D9C8B3] text-[#36251D] w-72 max-w-[85vw] h-full flex flex-col justify-between p-4 shadow-2xl animate-in slide-in-from-left duration-200">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
                  <RuvexiLogo size="sm" variant="dark" showSubtitle={true} />
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1.5 rounded-lg text-[#9A8678] hover:text-[#36251D] hover:bg-[#E8D8C4] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Active Studio Card in Mobile Drawer */}
                <div className="bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl p-2.5 space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678]">
                    Active Studio
                  </span>
                  <div className="font-medium text-xs text-[#36251D] truncate font-sans">
                    {salon.name}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-[#756257] font-light">
                    <Building2 className="w-3 h-3 text-[#36251D] shrink-0" />
                    <span className="truncate">{salon.city || selectedBranch}</span>
                  </div>
                </div>

                {/* Quick POS Bill CTA in Mobile Drawer */}
                <button
                  onClick={() => {
                    handleSelectTab("pos");
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Receipt className="w-4 h-4 shrink-0" />
                  <span>Quick POS Bill</span>
                </button>

                {/* Mobile Receptionist Nav Items */}
                <div className="space-y-3 overflow-y-auto max-h-[50vh]">
                  {navSections.map((sec) => (
                    <div key={sec.title} className="space-y-1">
                      <div className="text-[10px] font-bold text-[#9A8678] uppercase tracking-wider font-mono">
                        {sec.title}
                      </div>
                      <div className="space-y-1">
                        {sec.items.map((item) => {
                          const Icon = item.icon;
                          const isActive = activeTab === item.id;

                          return (
                            <button
                              key={item.label}
                              onClick={() => {
                                handleSelectTab(item.id);
                                setMobileMenuOpen(false);
                              }}
                              className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                                isActive
                                  ? "bg-[#36251D] text-[#F2E7D5]"
                                  : "text-[#756257] hover:bg-[#E8D8C4] hover:text-[#36251D]"
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <Icon className={`w-4 h-4 ${isActive ? "text-[#F2E7D5]" : "text-[#9A8678]"}`} />
                                <span>{item.label}</span>
                              </div>
                              {item.badge && (
                                <span
                                  className={`text-[9px] font-mono px-1.5 py-0.5 rounded-full border ${
                                    isActive
                                      ? "bg-[#241710] text-[#F2E7D5] border-[#756257]/40"
                                      : "bg-[#E8D8C4] text-[#756257] border-[#D9C8B3]"
                                  }`}
                                >
                                  {item.badge}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom of Mobile Drawer */}
              <div className="pt-3 border-t border-[#D9C8B3] space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[#9A8678] px-1">
                  <span className="text-[#36251D] font-medium">{user?.name || "Receptionist"}</span>
                </div>

                <button
                  onClick={handleLogout}
                  className="w-full py-2 text-[#A64D42] hover:bg-[#A64D42]/10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* MAIN BODY AREA & TOP CONSOLE BAR */}
        {/* ============================================================ */}
        <div className="flex-1 flex flex-col min-w-0 bg-[#F2E7D5]">
          {/* Unified Cream & Espresso Application Header */}
          <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 lg:px-8 bg-[#FFFDF9]/65 backdrop-blur-xl backdrop-saturate-150 border-b border-[#D9C8B3]/75 shadow-[0_4px_20px_rgba(54,37,29,0.06)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg bg-[#FBF8F2] border border-[#D9C8B3] text-[#36251D] hover:border-[#36251D] transition-colors cursor-pointer"
                aria-label="Open navigation menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h1 className="font-serif text-lg sm:text-xl font-semibold text-[#36251D] truncate leading-tight">
                  {getActiveTabTitle()}
                </h1>
              </div>
              {canManageBranches ? (
                <button
                  type="button"
                  onClick={() => setIsZenotiModalOpen(true)}
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#FBF8F2] border border-[#D9C8B3] text-[#756257] hover:text-[#36251D] hover:border-[#36251D]/50 transition-colors cursor-pointer truncate max-w-[200px]"
                  title="Switch branch or view all branches"
                >
                  <Building2 className="w-3 h-3 shrink-0" />
                  <span className="truncate">{selectedBranch}</span>
                </button>
              ) : (
                <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#FBF8F2] border border-[#D9C8B3] text-[#756257] truncate max-w-[180px]">
                  {selectedBranch}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setIsNotificationsOpen((prev) => !prev)}
                  className="relative inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#FBF8F2] border border-[#D9C8B3] text-[#36251D] hover:border-[#36251D]/60 transition-colors cursor-pointer"
                  aria-label="Notifications"
                  title="Notifications & Stock Alerts"
                >
                  <Bell className="w-4 h-4" />
                  {totalNotifications > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center shadow-sm">
                      {totalNotifications}
                    </span>
                  )}
                </button>

                {isNotificationsOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-[#FFFDF9] border border-[#D9C8B3] shadow-2xl z-50 overflow-hidden">
                    <div className="px-4 py-3 bg-[#E8D8C4] border-b border-[#D9C8B3] flex items-center justify-between">
                      <span className="font-serif font-bold text-xs text-[#36251D]">
                        Notifications ({totalNotifications})
                      </span>
                      {lowStockItems.length > 0 && (
                        <span className="text-[10px] font-mono font-bold text-rose-700 bg-rose-500/15 px-2 py-0.5 rounded-full">
                          {lowStockItems.length} Running Out
                        </span>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#D9C8B3]/70">
                      {totalNotifications === 0 ? (
                        <div className="p-5 text-center text-xs text-[#9A8678]">
                          All salon &amp; homecare product levels look healthy right now.
                        </div>
                      ) : (
                        <>
                          {lowStockItems.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                handleSelectTab("inventory");
                                setIsNotificationsOpen(false);
                              }}
                              className="w-full px-4 py-3 text-left hover:bg-[#F2E7D5]/60 transition-colors flex items-start gap-2.5 cursor-pointer"
                            >
                              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold text-[#36251D]">
                                  {formatRunningOutOfStockMessage(item)}
                                </div>
                                <div className="text-[10px] font-mono text-[#756257] mt-0.5">
                                  {getStockPercentage(item)}% left • Click to restock in Salon Products
                                </div>
                              </div>
                            </button>
                          ))}
                          {pendingFollowUps > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                handleSelectTab("followups");
                                setIsNotificationsOpen(false);
                              }}
                              className="w-full px-4 py-3 text-left hover:bg-[#F2E7D5]/60 transition-colors flex items-start gap-2.5 cursor-pointer"
                            >
                              <MessageSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                              <div className="text-xs text-[#36251D]">
                                <strong>{pendingFollowUps}</strong> WhatsApp client follow-up{pendingFollowUps === 1 ? "" : "s"} pending.
                              </div>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                className="hidden sm:inline-flex items-center gap-2 h-8 px-3 rounded-lg bg-[#FBF8F2] border border-[#D9C8B3] text-xs text-[#756257] hover:text-[#36251D] hover:border-[#36251D]/60 transition-colors cursor-pointer"
                aria-label="Global search"
              >
                <Search className="w-3.5 h-3.5 text-[#36251D]" />
                <span>Search</span>
                <kbd className="text-[10px] font-mono text-[#9A8678] bg-[#FFFDF9] px-1.5 py-0.5 rounded">Ctrl+K</kbd>
              </button>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                  syncStatus === "synced" || isBackendConnected
                    ? "bg-[#526B55]/10 text-[#526B55] border-[#526B55]/25"
                    : syncStatus === "syncing"
                    ? "bg-[#36251D]/10 text-[#36251D] border-[#36251D]/25"
                    : "bg-[#A97843]/10 text-[#A97843] border-[#A97843]/25"
                }`}
                title="Backend synchronization status"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    syncStatus === "synced" || isBackendConnected
                      ? "bg-[#526B55]"
                      : syncStatus === "syncing"
                      ? "bg-[#36251D] animate-pulse"
                      : "bg-[#A97843]"
                  }`}
                />
                <span>
                  {syncStatus === "synced" || isBackendConnected
                    ? "Synced"
                    : syncStatus === "syncing"
                    ? "Syncing"
                    : "Offline"}
                </span>
              </span>
            </div>
          </header>

          {/* Main Module Content View guarded by Role-Based Feature Isolation */}
          <main className="flex-1 w-full max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 min-h-screen">
            {isStaffMember && activeTab !== "pos" && <StaffCheckInBanner />}
            {!canAccessTab(user?.role, activeTab, effectiveBillingMode) ? (
              <RolePermissionGuard
                tab={activeTab}
                tabLabel={getActiveTabTitle()}
                onNavigateToAllowedTab={(tab) => handleSelectTab(tab)}
              />
            ) : (
              <>
                {activeTab === "frontdesk" && (
                  <FrontDeskView
                    onNavigateTab={(tab) => handleSelectTab(tab as any)}
                    onGoToPosBilling={handleGoToPosFromCalendar}
                    activeBranch={selectedBranch}
                  />
                )}
                {activeTab === "overview" && (
                  <OverviewView
                    onNavigateTab={(tab) => handleSelectTab(tab as any)}
                    onOpenSwitchLocation={canManageBranches ? () => setIsZenotiModalOpen(true) : undefined}
                    activeBranch={selectedBranch}
                  />
                )}
                {activeTab === "calendar" && <CalendarView onGoToPosBilling={handleGoToPosFromCalendar} activeBranch={selectedBranch} />}
                {activeTab === "pos" && <PosView activeBranch={selectedBranch} />}
                {activeTab === "customers" && (
                  <CustomersView
                    onGoToPos={(cid) => {
                      const c = customers.find((x) => x.id === cid);
                      if (c) {
                        try {
                          sessionStorage.setItem("Ruvexi_pos_prefill", JSON.stringify({ customerName: c.name }));
                        } catch {}
                      }
                      handleSelectTab("pos");
                    }}
                    onGoToBooking={(name, phone) => {
                      try {
                        sessionStorage.setItem("Ruvexi_booking_prefill", JSON.stringify({ customerName: name, customerPhone: phone }));
                      } catch {}
                      handleSelectTab("calendar");
                    }}
                    activeBranch={selectedBranch}
                  />
                )}
                {activeTab === "services" && <ServicesView />}
                {activeTab === "staff" && <StaffView activeBranch={selectedBranch} />}
                {activeTab === "inventory" && <InventoryView />}
                {activeTab === "followups" && <CrmFollowupsView activeBranch={selectedBranch} />}
                {activeTab === "reports" && <ReportsView activeBranch={selectedBranch} />}
                {activeTab === "booking" && <BookingPreviewView />}
                {activeTab === "settings" && <SettingsView initialSubTab={(initialSubTab as any) || "general"} />}
                {activeTab === "subscription" && <SubscriptionView />}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Global Command Search Modal (Ctrl+K) */}
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-start justify-center pt-12 sm:pt-20 p-4">
          <div className="w-full max-w-xl max-h-[85vh] flex flex-col bg-[#E8D8C4] border border-[#D9C8B3] rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="p-3 border-b border-[#D9C8B3] flex items-center gap-3">
              <Search className="w-5 h-5 text-[#36251D]" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search customers, services, stock or jump to tabs..."
                className="flex-1 bg-transparent border-0 text-sm text-[#36251D] placeholder-[#9A8678] focus:outline-none"
              />
              <button
                onClick={() => setIsSearchOpen(false)}
                className="p-1 rounded-lg text-[#9A8678] hover:text-[#36251D] hover:bg-[#E8D8C4]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 space-y-3 max-h-96 overflow-y-auto text-xs">
              {searchQuery.trim() === "" ? (
                <div className="space-y-2">
                  <div className="text-[10px] font-mono uppercase text-[#9A8678] tracking-wider px-2">
                    Quick Navigation
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "pos", label: "POS Billing", icon: Receipt },
                      { id: "calendar", label: "Appointment Calendar", icon: Calendar },
                      { id: "customers", label: "Customer CRM", icon: Users },
                      { id: "inventory", label: "Salon Products", icon: Boxes },
                      { id: "reports", label: "Financial Reports", icon: BarChart3 },
                      { id: "followups", label: "WhatsApp Retention", icon: MessageSquare },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            handleSelectTab(item.id as TabType);
                            setIsSearchOpen(false);
                          }}
                          className="flex items-center gap-2 p-2 rounded-xl bg-[#E8D8C4] hover:bg-[#E8D8C4] border border-[#D9C8B3] text-left text-[#36251D] transition-colors"
                        >
                          <Icon className="w-4 h-4 text-[#36251D]" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredCustomersSearch.length > 0 && (
                    <div>
                      <div className="text-[10px] font-mono uppercase text-[#9A8678] tracking-wider px-2 mb-1">
                        Customers
                      </div>
                      {filteredCustomersSearch.map((c) => (
                        <div
                          key={c.id}
                          onClick={() => {
                            handleSelectTab("customers");
                            setIsSearchOpen(false);
                          }}
                          className="p-2 rounded-xl hover:bg-[#E8D8C4] cursor-pointer flex items-center justify-between text-[#36251D]"
                        >
                          <div>
                            <div className="font-semibold">{c.name}</div>
                            <div className="text-[11px] text-[#9A8678]">{c.phone}</div>
                          </div>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D]">
                            {c.vipTier || "Client"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {filteredServicesSearch.length > 0 && (
                    <div>
                      <div className="text-[10px] font-mono uppercase text-[#9A8678] tracking-wider px-2 mb-1">
                        Services
                      </div>
                      {filteredServicesSearch.map((s) => (
                        <div
                          key={s.id}
                          onClick={() => {
                            handleSelectTab("services");
                            setIsSearchOpen(false);
                          }}
                          className="p-2 rounded-xl hover:bg-[#E8D8C4] cursor-pointer flex items-center justify-between text-[#36251D]"
                        >
                          <div>
                            <div className="font-semibold">{s.name}</div>
                            <div className="text-[11px] text-[#9A8678]">{s.category} • {s.durationMinutes} mins</div>
                          </div>
                          <span className="font-mono text-[#36251D]">
                            {formatCurrency(s.price)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {filteredInventorySearch.length > 0 && (
                    <div>
                      <div className="text-[10px] font-mono uppercase text-[#9A8678] tracking-wider px-2 mb-1">
                        Salon Products
                      </div>
                      {filteredInventorySearch.map((i) => (
                        <div
                          key={i.id}
                          onClick={() => {
                            handleSelectTab("inventory");
                            setIsSearchOpen(false);
                          }}
                          className="p-2 rounded-xl hover:bg-[#E8D8C4] cursor-pointer flex items-center justify-between text-[#36251D]"
                        >
                          <div>
                            <div className="font-semibold">{i.name}</div>
                            <div className="text-[11px] text-[#9A8678]">SKU: {i.sku}</div>
                          </div>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#E8D8C4] border border-[#D9C8B3] text-[#10B981]">
                            {i.currentStock} in stock
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {filteredCustomersSearch.length === 0 &&
                    filteredServicesSearch.length === 0 &&
                    filteredInventorySearch.length === 0 && (
                      <div className="text-center py-6 text-[#9A8678]">
                        No matching results found for "{searchQuery}".
                      </div>
                    )}
                </div>
              )}
            </div>

            <div className="p-2.5 bg-[#FBF8F2] border-t border-[#D9C8B3] flex items-center justify-between text-[11px] text-[#9A8678] px-4 font-mono">
              <span>Press ESC to close</span>
              <span>Ruvexi Command Engine</span>
            </div>
          </div>
        </div>
      )}

      {/* First-Time Owner Studio Onboarding Form */}
      {showOwnerOnboarding && (
        <OwnerOnboardingModal
          onComplete={(action) => {
            setShowOwnerOnboarding(false);
            if (action === "register_customer") {
              setActiveTab("pos");
              showToast("🎉 Studio is live! Register your first customer to bill your first service.", "success");
            } else {
              showToast("🎉 Studio setup complete! Welcome to Ruvexi.", "success");
            }
          }}
        />
      )}

      {/* Zenoti Enterprise Multi-Center & Clinical Suite Modal (Manager / Owner only) */}
      {canManageBranches && (
        <ZenotiEnterpriseModal
          isOpen={isZenotiModalOpen}
          onClose={() => setIsZenotiModalOpen(false)}
          activeCenter={selectedBranch}
          onSelectCenter={(center) => {
            hasPickedBranchRef.current = true;
            setSelectedBranch(center);
          }}
        />
      )}
    </div>
  );
}

export const DashboardShell = DemoShell;
