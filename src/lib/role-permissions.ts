export type UserRole =
  | "SALON_RECEPTIONIST"
  | "SALON_MANAGER"
  | "SALON_STAFF"
  | "MASTER_ADMIN"
  | "receptionist"
  | "manager"
  | "staff"
  | "stylist"
  | "owner"
  | "admin";

export type CanonicalRole = "SALON_RECEPTIONIST" | "SALON_MANAGER" | "SALON_STAFF";
export type BillingMode = "receptionist" | "staff_self_billing";

export type DashboardTab =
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

export interface RoleConfig {
  role: CanonicalRole;
  label: string;
  shortTitle: string;
  badge: string;
  badgeClasses: string;
  iconName: string;
  description: string;
  defaultTab: DashboardTab;
  allowedTabs: DashboardTab[];
  capabilities: {
    canViewBusinessAnalytics: boolean;
    canViewFinancialMargins: boolean;
    canViewTaxReports: boolean;
    canEditSalonSettings: boolean;
    canEditSalonProfile: boolean;
    canEditStaffCommissions: boolean;
    canManageStaffAttendance: boolean;
    canManageInventoryStock: boolean;
    canViewInventoryCost: boolean;
    canEditServices: boolean;
    canSendWhatsAppMarketing: boolean;
    canExportCrm: boolean;
    canCreateBilling: boolean;
    canManageBranches: boolean;
    canManageSubscription: boolean;
  };
}

export function normalizeBillingMode(raw?: string | null): BillingMode {
  const val = String(raw || "").trim().toLowerCase();
  if (val === "staff_self_billing" || val === "staff" || val === "self_billing") {
    return "staff_self_billing";
  }
  return "receptionist";
}

export const ROLE_CONFIGS: Record<CanonicalRole, RoleConfig> = {
  SALON_STAFF: {
    role: "SALON_STAFF",
    label: "Salon Stylist",
    shortTitle: "Stylist",
    badge: "Stylist Self-Billing",
    badgeClasses: "bg-amber-500/15 text-amber-800 border-amber-500/30",
    iconName: "Scissors",
    description:
      "Branch-isolated stylist account with personal client CRM, personal appointments, and direct self-checkout when Staff Self-Billing mode is enabled.",
    defaultTab: "pos",
    allowedTabs: ["pos", "frontdesk", "calendar", "customers", "services"],
    capabilities: {
      canViewBusinessAnalytics: false,
      canViewFinancialMargins: false,
      canViewTaxReports: false,
      canEditSalonSettings: false,
      canEditSalonProfile: false,
      canEditStaffCommissions: false,
      canManageStaffAttendance: false,
      canManageInventoryStock: false,
      canViewInventoryCost: false,
      canEditServices: false,
      canSendWhatsAppMarketing: false,
      canExportCrm: false,
      canCreateBilling: true,
      canManageBranches: false,
      canManageSubscription: false,
    },
  },

  SALON_RECEPTIONIST: {
    role: "SALON_RECEPTIONIST",
    label: "Salon Receptionist",
    shortTitle: "Receptionist",
    badge: "Front Desk Operations",
    badgeClasses: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    iconName: "Headphones",
    description:
      "Handles customer intake, appointment scheduling, chair assignment, service selection, and POS checkout. Branch management, GST configuration, and WhatsApp credentials are restricted.",
    defaultTab: "frontdesk",
    allowedTabs: [
      "frontdesk",
      "calendar",
      "pos",
      "customers",
      "services",
      "staff",
      "booking",
    ],
    capabilities: {
      canViewBusinessAnalytics: false,
      canViewFinancialMargins: false,
      canViewTaxReports: false,
      canEditSalonSettings: false,
      canEditSalonProfile: false,
      canEditStaffCommissions: false,
      canManageStaffAttendance: false,
      canManageInventoryStock: false,
      canViewInventoryCost: false,
      canEditServices: false,
      canSendWhatsAppMarketing: false,
      canExportCrm: false,
      canCreateBilling: true,
      canManageBranches: false,
      canManageSubscription: false,
    },
  },

  SALON_MANAGER: {
    role: "SALON_MANAGER",
    label: "Salon Manager",
    shortTitle: "Manager",
    badge: "Salon Management",
    badgeClasses: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    iconName: "Crown",
    description:
      "Full salon management including services and pricing, staff schedules, branch configuration, inventory stock movements, GST settings, WhatsApp notifications, and business reports.",
    defaultTab: "overview",
    allowedTabs: [
      "overview",
      "frontdesk",
      "calendar",
      "pos",
      "customers",
      "services",
      "staff",
      "inventory",
      "followups",
      "reports",
      "booking",
      "settings",
      "subscription",
    ],
    capabilities: {
      canViewBusinessAnalytics: true,
      canViewFinancialMargins: true,
      canViewTaxReports: true,
      canEditSalonSettings: true,
      canEditSalonProfile: true,
      canEditStaffCommissions: true,
      canManageStaffAttendance: true,
      canManageInventoryStock: true,
      canViewInventoryCost: true,
      canEditServices: true,
      canSendWhatsAppMarketing: true,
      canExportCrm: true,
      canCreateBilling: true,
      canManageBranches: true,
      canManageSubscription: true,
    },
  },
};

export function normalizeRole(role?: string): CanonicalRole {
  const r = (role || "").trim().toUpperCase();
  if (r === "SALON_MANAGER" || r === "OWNER" || r === "MANAGER" || r === "ADMIN" || r === "MASTER_ADMIN") {
    return "SALON_MANAGER";
  }
  if (r === "SALON_STAFF" || r === "STAFF" || r === "STYLIST") {
    return "SALON_STAFF";
  }
  // Fail closed to least privilege when role is missing or unrecognized
  return "SALON_RECEPTIONIST";
}

export function getRoleConfig(role?: string, billingMode?: string | null): RoleConfig {
  const normalized = normalizeRole(role);
  const base = ROLE_CONFIGS[normalized];
  if (normalized === "SALON_STAFF") {
    const mode = normalizeBillingMode(billingMode);
    if (mode !== "staff_self_billing") {
      return {
        ...base,
        badge: "Front Desk Managed",
        description:
          "Checkout at this branch is handled by Front Desk Reception. You can manage your own clients, formulas, and appointments.",
        defaultTab: "customers",
        allowedTabs: ["customers", "calendar", "services"],
        capabilities: {
          ...base.capabilities,
          canCreateBilling: false,
        },
      };
    }
  }
  return base;
}

export function canAccessTab(
  role: string | undefined,
  tab: DashboardTab,
  billingMode?: string | null
): boolean {
  const config = getRoleConfig(role, billingMode);
  return config.allowedTabs.includes(tab);
}

export function getRequiredRoleForTab(tab: DashboardTab): string {
  switch (tab) {
    case "overview":
    case "reports":
    case "inventory":
    case "followups":
    case "settings":
    case "subscription":
      return "Salon Manager";
    default:
      return "Salon Receptionist or Manager";
  }
}
