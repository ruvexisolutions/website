"use client";

import React, { createContext, useContext, useState, useEffect, useRef, useMemo } from "react";
import { RuvexiApi } from "./api-client";
import { filterOutStaffCustomers } from "./customer-filters";
import { computePerStaffInvoiceCredits } from "./staff-attribution";
import {
  findCustomerByPhone,
  isPlaceholderCustomerName,
  phoneMatchKey,
  upsertCustomerList,
} from "./phone-utils";
import {
  formatRunningOutOfStockMessage,
  isInventoryRunningOutOfStock,
} from "./inventory-alerts";
import { getRoleConfig } from "./role-permissions";
import { createClient, isSupabaseConfigured, setDynamicSupabaseConfig } from "./supabase/client";
import {
  signUpWithSupabase,
  signInWithSupabasePassword,
  signOutWithSupabase,
  mapSupabaseUserToRuvexi,
} from "./supabase/auth";

// ============================================================================
// Types & Data Contracts (Modeled on Salonist.io architecture)
// ============================================================================

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "SALON_MANAGER" | "SALON_RECEPTIONIST" | "SALON_STAFF" | "owner" | "manager" | "receptionist" | "staff" | "stylist" | "admin" | string;
  salonId: string;
  branchId?: string;
  staffId?: string;
  staffName?: string;
  effectiveBillingMode?: string;
  avatar?: string;
}

export interface Salon {
  id: string;
  name: string;
  slug: string;
  branch: string;
  city: string;
  currency: string;
  chairs: number;
  category: string;
  logoUrl?: string;
  logo?: string;
  bannerPreset?: string;
  bannerUrl?: string;
  bannerGradient?: string;
  accentColor?: string;
  tagline?: string;
  badges?: string[];
  gstin: string;
  autoGst: boolean;
  phone: string;
  email: string;
  address: string;
  timing: string;
  rating?: number;
  reviewCount?: number;
  latitude?: number | null;
  longitude?: number | null;
  geofenceRadiusMeters?: number;
  geofenceEnabled?: boolean;
  fullAccessOverride?: boolean;
  giftWheelEnabled?: boolean;
  entitlements?: {
    plan: string;
    storedPlan?: string;
    planName?: string;
    effectiveStatus?: string;
    isTrialPreview?: boolean;
    fullAccessOverride?: boolean;
    gatingEnabled?: boolean;
    limits?: { maxBranches: number | null; maxChairs: number | null; maxStaff: number | null };
    features?: Record<string, boolean>;
    addons?: string[];
  };
  [key: string]: any;
}

export interface Customer {
  id: string;
  salonId: string;
  name: string;
  phone: string;
  email: string;
  gender: any;
  birthday?: string;
  totalVisits: number;
  visitsCount: number;
  totalSpend: number;
  totalSpent: number;
  loyaltyPoints: number;
  loyaltyCardNumber?: string;
  loyaltyStamps?: number;
  loyaltyLifetimePoints?: number;
  membershipPlanId?: string;
  membershipExpiresAt?: string | null;
  walletBalance?: number;
  lastVisitDate: string;
  tags: string[];
  notes?: string;
  lastService?: string;
  preferredStaff?: string;
  vipTier?: string;
  formulaNotes?: string;
  patchTestStatus?: string;
  patchTestDate?: string;
  allergies?: string;
  rebookingCadenceDays?: number;
  createdAt: string;
  [key: string]: any;
}

export interface Service {
  id: string;
  salonId: string;
  category: any;
  name: string;
  durationMinutes: number;
  bufferMinutes?: number;
  price: number;
  description: string;
  materialUsed?: string;
  materialItemId?: string;
  materialQuantity?: number;
  materialUnit?: string;
  averageMaterialUsed?: string;
  isOnlineBookable?: boolean;
  isActive?: boolean;
  popular?: boolean;
  [key: string]: any;
}

export interface Staff {
  id: string;
  salonId: string;
  name: string;
  phone: string;
  email: string;
  role: string;
  commissionRate: number; // e.g., 15 for 15%
  baseSalary?: number;
  salaryType?: "commission_only" | "base_plus_commission" | "fixed_salary" | string;
  payCycle?: "monthly" | "weekly" | string;
  payoutUpi?: string;
  systemRole?: string;
  isClockedIn: boolean;
  clockedInAt?: string;
  clockedOutAt?: string;
  isOnline?: boolean;
  presenceStatus?: "online" | "offline" | string;
  outOfBounds?: boolean;
  signalLost?: boolean;
  isWithinGeofence?: boolean;
  lastDistanceMeters?: number | null;
  lastSeenAt?: string | null;
  lastSeenLabel?: string;
  leftGeofenceAt?: string | null;
  leftGeofenceLabel?: string;
  presenceReason?: string;
  todayEarnings: number;
  totalServicesCompleted: number;
  isActive: boolean;
  avatar?: string;
  specialty?: string[];
  status?: "clocked_in" | "on_break" | "clocked_out" | "out_of_bounds";
  clockInTime?: string;
  todayRevenue?: number;
  todayCommission?: number;
  todayServicesCount?: number;
  rating?: number;
  [key: string]: any;
}

export interface InventoryItem {
  id: string;
  salonId: string;
  name: string;
  category: any;
  sku: string;
  currentStock: number;
  baselineStock?: number;
  minThreshold: number;
  costPrice: number;
  sellingPrice?: number;
  retailPrice?: number;
  brand?: string;
  usageType?: string;
  unit: string;
  supplier?: string;
  lastRestocked: string;
  [key: string]: any;
}

export interface VisitServiceItem {
  serviceId?: string;
  id?: string;
  name: string;
  price: number;
  durationMinutes?: number;
  staffId?: string;
  staffName?: string;
  status?: "confirmed" | "in_service" | "done" | string;
}

export interface Appointment {
  id: string;
  salonId: string;
  branchId?: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  staffId: string;
  staffName: string;
  serviceId: string;
  serviceName: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  time: string; // formatted time e.g. "11:00 AM"
  durationMinutes: number;
  price: number;
  chairNumber?: number;
  status: any;
  source?: string;
  notes?: string;
  createdAt: string;
  servicesList?: VisitServiceItem[];
  buzzedAt?: string;
}

export interface CashRegisterShift {
  id: string;
  salonId: string;
  openedByUserId?: string;
  openedByName?: string;
  closedByUserId?: string;
  closedByName?: string;
  openingFloat: number;
  expectedCash: number;
  countedCash?: number;
  cashVariance?: number;
  status: "open" | "closed";
  openedAt: string;
  closedAt?: string;
  notes?: string;
}

export interface InvoiceItem {
  id?: string;
  name: string;
  type: "service" | "product" | string;
  quantity: number;
  unitPrice?: number;
  price?: number;
  total?: number;
  staffId?: string;
  staffName?: string;
  [key: string]: any;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  salonId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  staffId?: string;
  staffName?: string;
  items: InvoiceItem[];
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  discount?: number;
  taxPercent: number;
  cgst: number;
  sgst: number;
  taxAmount: number;
  gstAmount?: number;
  grandTotal: number;
  total: number;
  paymentMethod: "UPI" | "Card" | "Cash" | "Split";
  paymentBreakdown?: { cash?: number; upi?: number; card?: number };
  splitDetails?: { cash?: number; upi?: number; card?: number };
  status: "paid" | "draft" | "refunded" | "pending" | "partially_paid";
  notes?: string;
  createdAt: string;
  date: string;
  [key: string]: any;
}

export interface FollowUp {
  id: string;
  salonId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  serviceName: string;
  triggerReason: string;
  suggestedMessage: string;
  status: any;
  dueDate: string;
  createdAt: string;
  campaignType?: any;
  scheduledFor?: string;
  serviceTrigger?: string;
  discountOffer?: string;
  [key: string]: any;
}

export interface ToastNotification {
  id: string;
  message: string;
  type?: "info" | "success" | "warning" | "error";
}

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

// ============================================================================
// Context Interface
// ============================================================================

interface RuvexiContextType {
  // Auth & Session
  user: User | null;
  salon: Salon;
  isAuthenticated: boolean;
  isBackendConnected: boolean;
  syncStatus: "idle" | "syncing" | "synced" | "error";
  lastSyncedAt: string | null;
  login: (email: string, password: string) => Promise<{ success: boolean; user?: User; error?: string }>;
  signup: (
    userData: { name: string; email: string; phone: string; password?: string },
    salonData: { name: string; city: string; category: string; chairs: number; currency?: string; gstin?: string }
  ) => Promise<{ success: boolean; error?: string; requiresEmailVerification?: boolean }>;
  logout: () => void;
  updateSalon: (data: Partial<Salon>) => Promise<{ success: boolean; error?: string }>;
  updateUser: (data: Partial<User>) => void;
  setSession: (user: User, salon: Salon, token?: string) => void;
  hasFeature: (featureKey: string) => boolean;
  refreshWorkspace: () => void;
  activeBranchId: string;
  setActiveBranchId: (branchId: string) => void;

  // Real Data Collections
  customers: Customer[];
  services: Service[];
  staff: Staff[];
  inventory: InventoryItem[];
  appointments: Appointment[];
  invoices: Invoice[];
  followUps: FollowUp[];
  membershipPlans: any[];
  activeMemberships: any[];
  loyaltyConfig: any;

  // CRUD Operations
  addCustomer: (data: any) => Customer;
  updateCustomer: (id: string, data: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;

  addService: (data: any) => Service;
  updateService: (id: string, data: Partial<Service>) => void;
  deleteService: (id: string) => void;

  addStaff: (data: any) => Staff;
  updateStaff: (id: string, data: Partial<Staff>) => Promise<boolean>;
  deleteStaff: (id: string) => void;
  toggleClockInOut: (staffId: string) => void;

  addInventoryItem: (data: any) => InventoryItem;
  updateInventoryItem: (id: string, data: Partial<InventoryItem>) => void;
  adjustStock: (id: string, change: number, reason?: string) => void;
  deleteInventoryItem: (id: string) => void;

  addAppointment: (data: any) => Appointment;
  updateAppointment: (id: string, data: Partial<Appointment>) => void;
  updateAppointmentStatus: (id: string, status: Appointment["status"], chairNumber?: number) => void;
  deleteAppointment: (id: string) => void;
  updateInvoiceLocally: (id: string, data: Partial<Invoice>) => void;
  editInvoice: (id: string, data: any) => Promise<{ success: boolean; invoice?: Invoice; message?: string; error?: string }>;
  refundInvoice: (id: string, data: { amount?: number; reason?: string; restockInventory?: boolean }) => Promise<{ success: boolean; invoice?: Invoice; error?: string }>;
  refreshMembershipAndLoyalty: () => Promise<void>;

  createInvoice: (data: {
    customerId?: string;
    customerName: string;
    customerPhone: string;
    staffId?: string;
    staffName?: string;
    items: InvoiceItem[];
    subtotal: number;
    discountPercent?: number;
    discountAmount?: number;
    discount?: number;
    taxPercent?: number;
    cgst?: number;
    sgst?: number;
    taxAmount?: number;
    gstAmount?: number;
    grandTotal?: number;
    total?: number;
    paymentMethod: "UPI" | "Card" | "Cash" | "Split" | "Wallet" | string;
    paymentBreakdown?: { cash?: number; upi?: number; card?: number; wallet?: number };
    splitDetails?: { cash?: number; upi?: number; card?: number; wallet?: number };
    notes?: string;
    [key: string]: any;
  }, onSaved?: (savedInvoice: Invoice) => void) => Invoice;

  topUpCustomerWallet: (customerId: string, amount: number) => Promise<{ success: boolean; message?: string }>;
  sendWhatsAppBill: (invoice: Invoice) => Promise<{ success: boolean; message?: string }>;
  sendWhatsAppReminder: (appointment: Appointment) => Promise<{ success: boolean; message?: string }>;

  // Receptionist & Front Desk Features
  currentShift: CashRegisterShift | null;
  openRegisterShift: (openingFloat: number, notes?: string) => Promise<{ success: boolean; shift?: CashRegisterShift; message?: string }>;
  closeRegisterShift: (countedCash: number, notes?: string) => Promise<{ success: boolean; shift?: CashRegisterShift; message?: string }>;
  appendServiceToAppointment: (
    appointmentId: string,
    serviceItem: {
      serviceId?: string;
      id?: string;
      name: string;
      price: number;
      durationMinutes?: number;
      staffId?: string;
      staffName?: string;
      markPreviousDone?: boolean;
      status?: string;
    }
  ) => void;
  sendChairReadyWhatsApp: (appointment: Appointment) => Promise<{ success: boolean; message?: string }>;

  addFollowUp: (data: any) => FollowUp;
  markFollowUpSent: (id: string) => void;

  // Utilities & Compatibility
  toasts: ToastNotification[];
  toast?: string;
  showToast: (message: string, type?: ToastNotification["type"]) => void;
  removeToast: (id: string) => void;

  // Compatibility Bridges for existing views
  updateSalonProfile: (data: Partial<Salon>) => Promise<{ success: boolean; error?: string }>;
  feedbacks: any[];
  addFeedback: (data: any) => void;
  bookAppointment: (data: any) => Appointment;
  sendFollowUp: (id: string) => void;
  createFollowUp: (data: any) => FollowUp;
  updateStock: (id: string, qty: number, reason?: string) => void;
  restockItem: (id: string, qty: number) => void;
  toggleStaffStatus: (staffId: string) => void;
  updateStaffCommission: (id: string, rate: number) => void;
  addStaffMember: (data: any) => Staff;
  resetDemoData: () => void;
  wipeAllData: () => void;
  currentPersona: { id: string; name: string; role: string; avatar: string; roleTitle: string };
  allPersonas: any[];
  switchPersona: (id: string) => void;
  loginAs: (role: string, name: string) => void;
  isAuthHydrated: boolean;
}

const RuvexiContext = createContext<RuvexiContextType | null>(null);

// ============================================================================
// Default Starter Blueprint Data
// ============================================================================

const DEFAULT_SALON: Salon = {
  id: "",
  name: "",
  slug: "",
  branch: "",
  city: "",
  currency: "₹",
  chairs: 0,
  category: "",
  logoUrl: "/logo.png",
  logo: "/logo.png",
  bannerPreset: "marble-showcase",
  bannerUrl: "",
  bannerGradient: "",
  accentColor: "#FACC15",
  tagline: "",
  badges: [],
  gstin: "",
  autoGst: false,
  phone: "",
  email: "",
  address: "",
  timing: "",
  rating: 0,
  reviewCount: 0,
  upiId: "",
  bankAccountName: "",
  bankAccountNumber: "",
  bankIfsc: "",
  bankName: "",
};

const INITIAL_SERVICES: Service[] = [];

const INITIAL_STAFF: Staff[] = [];

const INITIAL_CUSTOMERS: Customer[] = [];

const INITIAL_INVENTORY: InventoryItem[] = [];

const INITIAL_APPOINTMENTS: Appointment[] = [];

const INITIAL_INVOICES: Invoice[] = [];

const INITIAL_FOLLOWUPS: FollowUp[] = [];

const INITIAL_FEEDBACKS: any[] = [];

// ============================================================================
// Tenant-Scoped Cache Isolation Helpers
// ============================================================================

export const TENANT_COLLECTIONS = [
  "salon",
  "customers",
  "services",
  "staff",
  "inventory",
  "appointments",
  "invoices",
  "followups",
  "feedbacks",
  "current_shift",
] as const;

export type TenantCollection = (typeof TENANT_COLLECTIONS)[number];

export const LEGACY_UNSCOPED_TENANT_KEYS = [
  "Ruvexi_salon",
  "Ruvexi_customers",
  "Ruvexi_services",
  "Ruvexi_staff",
  "Ruvexi_inventory",
  "Ruvexi_appointments",
  "Ruvexi_invoices",
  "Ruvexi_followups",
  "Ruvexi_feedbacks",
  "Ruvexi_current_shift",
  "Ruvexi_needs_onboarding",
] as const;

const LEGACY_KEY_TO_COLLECTION: Record<string, TenantCollection> = {
  Ruvexi_salon: "salon",
  Ruvexi_customers: "customers",
  Ruvexi_services: "services",
  Ruvexi_staff: "staff",
  Ruvexi_inventory: "inventory",
  Ruvexi_appointments: "appointments",
  Ruvexi_invoices: "invoices",
  Ruvexi_followups: "followups",
  Ruvexi_feedbacks: "feedbacks",
  Ruvexi_current_shift: "current_shift",
};

const ACTIVE_SALON_ID_KEY = "Ruvexi_active_salon_id";

export function getTenantCacheKey(salonId: string, collection: TenantCollection | string): string {
  const normalized = String(salonId || "").trim();
  return `Ruvexi_${normalized}_${collection}`;
}

/**
 * Purge legacy unscoped localStorage keys without migrating unverified data into
 * any authenticated tenant namespace.
 */
export function purgeLegacyUnscopedTenantCache(): void {
  if (typeof window === "undefined") return;
  for (const key of LEGACY_UNSCOPED_TENANT_KEYS) {
    try {
      window.localStorage.removeItem(key);
    } catch {}
  }
}

function safeStorageGet(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch (e) {
    console.warn(`Ruvexi: Failed to persist ${key}`, e);
  }
}

function safeStorageRemove(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {}
}

function safeParseJSON<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(fallback)) {
      return (Array.isArray(parsed) ? parsed : fallback) as T;
    }
    if (parsed && typeof parsed === "object") {
      return parsed as T;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

// ============================================================================
// Ruvexi Provider Component
// ============================================================================

export function RuvexiProvider({ children }: { children: React.ReactNode }) {
  // Persistence state
  const [user, setUser] = useState<User | null>(null);
  const [salon, setSalon] = useState<Salon>(DEFAULT_SALON);
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [services, setServices] = useState<Service[]>(INITIAL_SERVICES);
  const [staff, setStaff] = useState<Staff[]>(INITIAL_STAFF);
  const [inventory, setInventory] = useState<InventoryItem[]>(INITIAL_INVENTORY);
  const [appointments, setAppointments] = useState<Appointment[]>(INITIAL_APPOINTMENTS);
  const [invoices, setInvoices] = useState<Invoice[]>(INITIAL_INVOICES);
  const [followUps, setFollowUps] = useState<FollowUp[]>(INITIAL_FOLLOWUPS);
  const [feedbacks, setFeedbacks] = useState<any[]>(INITIAL_FEEDBACKS);
  const [membershipPlans, setMembershipPlans] = useState<any[]>([]);
  const [activeMemberships, setActiveMemberships] = useState<any[]>([]);
  const [loyaltyConfig, setLoyaltyConfig] = useState<any>({
    isEnabled: true,
    cardTitle: "Privilege Loyalty Card",
    earnRatePercent: 5,
    pointValueInr: 1,
    minRedeemPoints: 100,
    maxRedeemPercent: 50,
    stampTarget: 10,
    stampRewardTitle: "Complimentary Signature Service",
    welcomeBonusPoints: 50,
  });
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<"idle" | "syncing" | "synced" | "error">("idle");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [currentShift, setCurrentShift] = useState<CashRegisterShift | null>(null);
  const [isAuthHydrated, setIsAuthHydrated] = useState<boolean>(false);
  const [activeBranchId, setActiveBranchIdState] = useState<string>("");
  const activeBranchIdRef = useRef<string>("");

  // Concurrency and tenant isolation guards
  const activeSalonIdRef = useRef<string>("");
  const syncSeqRef = useRef<number>(0);
  const syncAbortRef = useRef<AbortController | null>(null);
  const staffIdAliasRef = useRef<Record<string, string>>({});
  const lastSyncAtMsRef = useRef<number>(0);

  const resetInMemoryTenantData = (nextSalon: Salon = DEFAULT_SALON) => {
    const cleanSalon = nextSalon && nextSalon.id ? { ...DEFAULT_SALON, ...nextSalon } : DEFAULT_SALON;
    activeBranchIdRef.current = "";
    staffIdAliasRef.current = {};
    setActiveBranchIdState("");
    setSalon(cleanSalon);
    setCustomers([]);
    setServices([]);
    setStaff([]);
    setInventory([]);
    setAppointments([]);
    setInvoices([]);
    setFollowUps([]);
    setFeedbacks([]);
    setMembershipPlans([]);
    setActiveMemberships([]);
    setCurrentShift(null);
  };

  const clearTenantStorage = () => {
    purgeLegacyUnscopedTenantCache();
    safeStorageRemove(ACTIVE_SALON_ID_KEY);
  };

  // Persist data strictly under salon-scoped keys for tenant collections
  const persistForSalon = (salonId: string, collection: TenantCollection, data: any) => {
    const normalizedId = String(salonId || "").trim();
    if (!normalizedId) return;
    safeStorageSet(getTenantCacheKey(normalizedId, collection), JSON.stringify(data));
  };

  const persist = (key: string, data: any) => {
    const collection = LEGACY_KEY_TO_COLLECTION[key];
    if (collection) {
      const sid = activeSalonIdRef.current;
      if (!sid) return;
      persistForSalon(sid, collection, data);
      return;
    }
    safeStorageSet(key, JSON.stringify(data));
  };

  const hydrateTenantCacheFromStorage = (salonId: string, fallbackSalon?: Salon) => {
    const sid = String(salonId || "").trim();
    if (!sid) {
      resetInMemoryTenantData(fallbackSalon || DEFAULT_SALON);
      return;
    }

    const cleanFallback = fallbackSalon && fallbackSalon.id ? { ...DEFAULT_SALON, ...fallbackSalon } : DEFAULT_SALON;
    const cachedSalon = safeParseJSON<Salon>(safeStorageGet(getTenantCacheKey(sid, "salon")), cleanFallback);
    const mergedSalon =
      cachedSalon && cachedSalon.id === sid
        ? { ...DEFAULT_SALON, ...cachedSalon, ...(fallbackSalon && fallbackSalon.id === sid ? fallbackSalon : {}) }
        : cleanFallback;
    setSalon(mergedSalon);
    setCustomers(safeParseJSON<Customer[]>(safeStorageGet(getTenantCacheKey(sid, "customers")), []));
    setServices(safeParseJSON<Service[]>(safeStorageGet(getTenantCacheKey(sid, "services")), []));
    setStaff(safeParseJSON<Staff[]>(safeStorageGet(getTenantCacheKey(sid, "staff")), []));
    setInventory(safeParseJSON<InventoryItem[]>(safeStorageGet(getTenantCacheKey(sid, "inventory")), []));
    setAppointments(safeParseJSON<Appointment[]>(safeStorageGet(getTenantCacheKey(sid, "appointments")), []));
    setInvoices(safeParseJSON<Invoice[]>(safeStorageGet(getTenantCacheKey(sid, "invoices")), []));
    setFollowUps(safeParseJSON<FollowUp[]>(safeStorageGet(getTenantCacheKey(sid, "followups")), []));
    setFeedbacks(safeParseJSON<any[]>(safeStorageGet(getTenantCacheKey(sid, "feedbacks")), []));
    setCurrentShift(safeParseJSON<CashRegisterShift | null>(safeStorageGet(getTenantCacheKey(sid, "current_shift")), null));
  };

  const activateTenantSession = (
    nextUser: User,
    nextSalon: Salon | null | undefined,
    token?: string
  ) => {
    // Cancel any in-flight sync from the previous account or salon
    syncAbortRef.current?.abort();
    syncSeqRef.current += 1;

    const resolvedSalonId = String(nextSalon?.id || nextUser?.salonId || "").trim();
    activeSalonIdRef.current = resolvedSalonId;

    setUser(nextUser);
    safeStorageSet("Ruvexi_user", JSON.stringify(nextUser));
    if (token) {
      safeStorageSet("Ruvexi_token", token);
    }
    if (resolvedSalonId) {
      safeStorageSet(ACTIVE_SALON_ID_KEY, resolvedSalonId);
    } else {
      safeStorageRemove(ACTIVE_SALON_ID_KEY);
    }

    // Never allow unverified legacy unscoped keys into a tenant session
    purgeLegacyUnscopedTenantCache();

    // Clear previous tenant state synchronously before hydrating the new salon's scoped cache
    resetInMemoryTenantData(nextSalon || DEFAULT_SALON);
    if (resolvedSalonId) {
      hydrateTenantCacheFromStorage(resolvedSalonId, nextSalon || DEFAULT_SALON);
      if (nextSalon && nextSalon.id) {
        setSalon(nextSalon);
        persistForSalon(resolvedSalonId, "salon", nextSalon);
      }
    }
  };

  // Sync directly from the FastAPI backend database with tenant & sequence guards
  const hydrateFromBackend = (overrideSalonId?: string, overrideBranchId?: string) => {
    if (typeof window === "undefined") return;
    const token = safeStorageGet("Ruvexi_token");
    if (!token) {
      setSyncStatus("idle");
      return;
    }

    syncAbortRef.current?.abort();
    const controller = new AbortController();
    syncAbortRef.current = controller;
    syncSeqRef.current += 1;
    const seq = syncSeqRef.current;
    lastSyncAtMsRef.current = Date.now();
    const requestSalonId = String(overrideSalonId ?? activeSalonIdRef.current ?? "").trim();
    const targetBranchId = String(
      overrideBranchId !== undefined ? overrideBranchId : activeBranchIdRef.current || ""
    ).trim() || undefined;

    setSyncStatus("syncing");
    RuvexiApi
      .getBootstrap({ signal: controller.signal, branchId: targetBranchId })
      .then((data) => {
        if (!data) return;
        if (syncSeqRef.current !== seq) return;
        if (!safeStorageGet("Ruvexi_token")) return;

        const incomingSalonId = String(data.salon?.id || requestSalonId || activeSalonIdRef.current || "").trim();
        if (requestSalonId && incomingSalonId && requestSalonId !== incomingSalonId) {
          return;
        }
        if (activeSalonIdRef.current && incomingSalonId && activeSalonIdRef.current !== incomingSalonId) {
          return;
        }
        if (!incomingSalonId) return;

        activeSalonIdRef.current = incomingSalonId;
        safeStorageSet(ACTIVE_SALON_ID_KEY, incomingSalonId);
        setIsBackendConnected(true);
        setSyncStatus("synced");
        setLastSyncedAt(new Date().toISOString());

        if (data.user) {
          setUser((prev) => {
            const mergedUser = { ...(prev || {}), ...data.user };
            safeStorageSet("Ruvexi_user", JSON.stringify(mergedUser));
            return mergedUser;
          });
        }
        if (data.salon) {
          setSalon((prev) => {
            const customLogo =
              prev?.logoUrl?.startsWith("data:") && (!data.salon.logoUrl || data.salon.logoUrl === "/logo.png")
                ? { logoUrl: prev.logoUrl, logo: prev.logoUrl }
                : {};
            const preservedAppearance = {
              ...(prev?.bannerPreset && !data.salon.bannerPreset ? { bannerPreset: prev.bannerPreset } : {}),
              ...(prev?.bannerUrl && !data.salon.bannerUrl ? { bannerUrl: prev.bannerUrl } : {}),
              ...(prev?.bannerGradient && !data.salon.bannerGradient ? { bannerGradient: prev.bannerGradient } : {}),
              ...(prev?.accentColor && !data.salon.accentColor ? { accentColor: prev.accentColor } : {}),
              ...(prev?.tagline && !data.salon.tagline ? { tagline: prev.tagline } : {}),
            };
            const merged = { ...prev, ...data.salon, ...customLogo, ...preservedAppearance };
            persistForSalon(incomingSalonId, "salon", merged);
            return merged;
          });
        }
        if (Array.isArray(data.customers)) {
          setCustomers(data.customers);
          persistForSalon(incomingSalonId, "customers", data.customers);
        }
        if (Array.isArray(data.services)) {
          setServices(data.services);
          persistForSalon(incomingSalonId, "services", data.services);
        }
        if (Array.isArray(data.staff)) {
          setStaff(data.staff);
          persistForSalon(incomingSalonId, "staff", data.staff);
        }
        if (Array.isArray(data.inventory)) {
          setInventory(data.inventory);
          persistForSalon(incomingSalonId, "inventory", data.inventory);
        }
        if (Array.isArray(data.appointments)) {
          setAppointments(data.appointments);
          persistForSalon(incomingSalonId, "appointments", data.appointments);
        }
        if (Array.isArray(data.invoices)) {
          setInvoices(data.invoices);
          persistForSalon(incomingSalonId, "invoices", data.invoices);
        }
        if (Array.isArray(data.followUps)) {
          setFollowUps(data.followUps);
          persistForSalon(incomingSalonId, "followups", data.followUps);
        }
        if (Array.isArray(data.feedbacks)) {
          setFeedbacks(data.feedbacks);
          persistForSalon(incomingSalonId, "feedbacks", data.feedbacks);
        }
        if (Array.isArray(data.membershipPlans)) {
          setMembershipPlans(data.membershipPlans);
        }
        if (Array.isArray(data.activeMemberships)) {
          setActiveMemberships(data.activeMemberships);
        }
        if (data.loyaltyConfig) {
          setLoyaltyConfig(data.loyaltyConfig);
        }
      })
      .catch((err) => {
        if (err?.name === "AbortError" || syncSeqRef.current !== seq) return;
        setIsBackendConnected(false);
        setSyncStatus("error");
        console.info("Ruvexi: Backend sync unavailable:", err?.message || err);
      });

    RuvexiApi
      .getCurrentShift({ signal: controller.signal, branchId: targetBranchId })
      .then((data) => {
        if (syncSeqRef.current !== seq) return;
        const sid = activeSalonIdRef.current || requestSalonId;
        if (!sid) return;
        if (data && data.hasOpenShift && data.shift) {
          setCurrentShift(data.shift);
          persistForSalon(sid, "current_shift", data.shift);
        } else {
          setCurrentShift(null);
        }
      })
      .catch(() => {});
  };

  const setActiveBranchId = (nextBranchId: string) => {
    const cleanId = String(nextBranchId || "").trim();
    if (cleanId === activeBranchIdRef.current) return;
    activeBranchIdRef.current = cleanId;
    setActiveBranchIdState(cleanId);
    hydrateFromBackend(undefined, cleanId);
  };

  useEffect(() => {
    try {
      // Purge any legacy unscoped keys immediately — never migrate unverified legacy data into a tenant
      purgeLegacyUnscopedTenantCache();
      if (typeof window !== "undefined") {
        safeStorageSet("Ruvexi_clean_slate_zero_hardcode_2026", "true");
      }

      const rawUser = safeStorageGet("Ruvexi_user");
      const storedToken = safeStorageGet("Ruvexi_token");
      const parsedUser = safeParseJSON<User | null>(rawUser, null);

      // Hydration is strictly blocked until an authenticated user, token, and salon identity are established
      if (parsedUser && parsedUser.id && storedToken) {
        const resolvedSalonId = String(parsedUser.salonId || safeStorageGet(ACTIVE_SALON_ID_KEY) || "").trim();
        setUser(parsedUser);
        if (resolvedSalonId) {
          activeSalonIdRef.current = resolvedSalonId;
          safeStorageSet(ACTIVE_SALON_ID_KEY, resolvedSalonId);
          hydrateTenantCacheFromStorage(resolvedSalonId);
        } else {
          activeSalonIdRef.current = "";
          resetInMemoryTenantData(DEFAULT_SALON);
        }
      } else {
        safeStorageRemove("Ruvexi_user");
        safeStorageRemove("Ruvexi_token");
        safeStorageRemove(ACTIVE_SALON_ID_KEY);
        activeSalonIdRef.current = "";
        setUser(null);
        resetInMemoryTenantData(DEFAULT_SALON);
      }
    } catch (e) {
      console.warn("Ruvexi: Storage hydration warning", e);
      activeSalonIdRef.current = "";
      setUser(null);
      resetInMemoryTenantData(DEFAULT_SALON);
    } finally {
      setIsAuthHydrated(true);
    }

    // Load live public config from backend (e.g. Supabase Anon key and Google Client ID)
    RuvexiApi.getPublicAuthConfig()
      .then((cfg: any) => {
        if (cfg?.supabaseUrl && cfg?.supabaseAnonKey) {
          setDynamicSupabaseConfig(cfg.supabaseUrl, cfg.supabaseAnonKey);
        }
      })
      .catch(() => {});

    // Hydrate from active Supabase Session if available
    if (typeof window !== "undefined" && isSupabaseConfigured()) {
      const supabase = createClient();
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          const mapped = mapSupabaseUserToRuvexi(session.user, session);
          setUser(mapped.user);
          persist("Ruvexi_user", mapped.user);
          if (mapped.token) persist("Ruvexi_token", mapped.token);
        }
      }).catch((e) => console.warn("Supabase session check:", e));

      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        if (session?.user) {
          const mapped = mapSupabaseUserToRuvexi(session.user, session);
          const nextSalonId = String(mapped.user?.salonId || activeSalonIdRef.current || "").trim();
          activeSalonIdRef.current = nextSalonId;
          setUser(mapped.user);
          persist("Ruvexi_user", mapped.user);
          if (mapped.token) persist("Ruvexi_token", mapped.token);
          if (nextSalonId) safeStorageSet(ACTIVE_SALON_ID_KEY, nextSalonId);
        } else if (event === "SIGNED_OUT") {
          syncAbortRef.current?.abort();
          syncSeqRef.current += 1;
          activeSalonIdRef.current = "";
          setUser(null);
          resetInMemoryTenantData(DEFAULT_SALON);
          setIsBackendConnected(false);
          setSyncStatus("idle");
          setLastSyncedAt(null);
          safeStorageRemove("Ruvexi_user");
          safeStorageRemove("Ruvexi_token");
          clearTenantStorage();
        }
      });
    }

    // Connect and synchronize from live backend database only when authenticated
    hydrateFromBackend();

    if (typeof window !== "undefined") {
      const syncIfStale = () => {
        if (!safeStorageGet("Ruvexi_token")) return;
        if (Date.now() - lastSyncAtMsRef.current < 4000) return;
        hydrateFromBackend(undefined, activeBranchIdRef.current || undefined);
      };
      const onVisibilityChange = () => {
        if (document.visibilityState === "visible") {
          syncIfStale();
        }
      };
      window.addEventListener("focus", syncIfStale);
      document.addEventListener("visibilitychange", onVisibilityChange);
      const pollId = window.setInterval(() => {
        if (document.visibilityState === "visible") {
          syncIfStale();
        }
      }, 30000);
      return () => {
        window.removeEventListener("focus", syncIfStale);
        document.removeEventListener("visibilitychange", onVisibilityChange);
        window.clearInterval(pollId);
      };
    }
  }, []);

  // Toast Notification handler
  const showToast = (message: string, type: ToastNotification["type"] = "success") => {
    const id = "toast_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      removeToast(id);
    }, 4500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const notifySyncError = (actionLabel: string, err: any) => {
    const msg = err?.message || "";
    console.warn(`Sync notice ${actionLabel}:`, msg);
    if (msg && !msg.toLowerCase().includes("failed to fetch") && !msg.toLowerCase().includes("network")) {
      showToast(`${actionLabel}: ${msg}`, "error");
    }
  };

  // --------------------------------------------------------------------------
  // Authentication Actions (Supabase Complete Auth)
  // --------------------------------------------------------------------------
  const login = async (email: string, password: string = "") => {
    const normalizedIdentifier = email.toLowerCase().trim();
    if (!normalizedIdentifier) {
      return { success: false, error: "Please enter your work email address or mobile number." };
    }
    if (!password) {
      return { success: false, error: "Please enter your password." };
    }

    try {
      // 1. PRIMARY: Authenticate against Supabase Auth first when configured (uses auth.users & Resend SMTP)
      if (isSupabaseConfigured() && normalizedIdentifier.includes("@")) {
        const supaRes = await signInWithSupabasePassword(normalizedIdentifier, password);
        if (supaRes.success && supaRes.user) {
          // Sync with Ruvexi backend API to load PostgreSQL salon workspace
          try {
            const apiRes = await RuvexiApi.login({ email: normalizedIdentifier, password });
            if (apiRes && apiRes.user) {
              activateTenantSession(apiRes.user, apiRes.salon, apiRes.token || supaRes.token);
              hydrateFromBackend(apiRes.salon?.id || apiRes.user?.salonId);
              showToast(`Welcome back to Ruvexi, ${apiRes.user.name}!`);
              return { success: true, user: apiRes.user };
            }
          } catch {
            // Use Supabase profile if backend sync was bypassed
            activateTenantSession(supaRes.user as any, supaRes.salon as any, supaRes.token);
            hydrateFromBackend((supaRes.salon as any)?.id || (supaRes.user as any)?.salonId);
            showToast(`Welcome back to Ruvexi, ${supaRes.user.name}!`);
            return { success: true, user: supaRes.user };
          }
        }
        if (supaRes.error) {
          if (supaRes.error.toLowerCase().includes("email not confirmed")) {
            return { success: false, error: "Please confirm your email address. A confirmation link was sent via Resend SMTP." };
          }
          console.warn("[Supabase Auth check]:", supaRes.error);
        }
      }

      // 2. Direct backend login (supports phone numbers and direct master admin accounts)
      const res = await RuvexiApi.login({ email: normalizedIdentifier, password });
      if (res && res.user) {
        activateTenantSession(res.user, res.salon, res.token);
        hydrateFromBackend(res.salon?.id || res.user?.salonId);
        showToast(`Welcome back to Ruvexi, ${res.user.name}!`);
        return { success: true, user: res.user };
      }

      return { success: false, error: "Invalid email/phone or password." };
    } catch (err: any) {
      console.warn("Auth failed:", err.message);
      return { success: false, error: err.message || "Invalid email or password." };
    }
  };

  const signup = async (
    userData: { name: string; email: string; phone: string; password?: string },
    salonData: { name: string; city: string; category: string; chairs: number; currency?: string; gstin?: string }
  ) => {
    if (!userData.name || !userData.email || !salonData.name) {
      return { success: false, error: "Please fill in all required fields." };
    }
    if (!userData.password || userData.password.length < 6) {
      return { success: false, error: "Password must be at least 6 characters." };
    }

    try {
      // 1. PRIMARY: Register via Supabase Auth so Resend SMTP sends the verification email!
      if (isSupabaseConfigured()) {
        try {
          const supaSignup = await signUpWithSupabase({
            email: userData.email,
            password: userData.password,
            name: userData.name,
            phone: userData.phone,
            salonName: salonData.name,
            city: salonData.city,
            category: salonData.category,
            chairs: salonData.chairs,
          });

          // Mirror into FastAPI backend PostgreSQL database
          try {
            await RuvexiApi.signup({ user: userData, salon: salonData });
          } catch (_) {}

          if (supaSignup.requiresEmailVerification) {
            return {
              success: true,
              requiresEmailVerification: true,
              message: `Verification link sent to ${userData.email} via Resend SMTP. Please check your inbox to confirm your account.`
            };
          }

          if (supaSignup.success && supaSignup.user) {
            activateTenantSession(supaSignup.user as any, supaSignup.salon as any, supaSignup.token);
            hydrateFromBackend((supaSignup.salon as any)?.id || (supaSignup.user as any)?.salonId);
            showToast(`Welcome to Ruvexi! Your workspace for "${salonData.name}" is ready.`);
            return { success: true };
          }
        } catch (supaErr: any) {
          console.warn("[Supabase Signup warning]:", supaErr?.message);
        }
      }

      // 2. Direct backend signup fallback
      const res = await RuvexiApi.signup({
        user: userData,
        salon: salonData,
      });

      if (res && res.user && res.salon) {
        activateTenantSession(res.user, res.salon, res.token);
        hydrateFromBackend(res.salon?.id || res.user?.salonId);
        showToast(`Welcome to Ruvexi! Your workspace for "${res.salon.name}" is ready.`);
        return { success: true };
      }
      return { success: false, error: "Failed to create salon account." };
    } catch (err: any) {
      console.warn("Signup failed:", err.message);
      return { success: false, error: err.message || "Failed to create salon account." };
    }
  };

  const logout = () => {
    syncAbortRef.current?.abort();
    syncSeqRef.current += 1;
    activeSalonIdRef.current = "";

    setUser(null);
    resetInMemoryTenantData(DEFAULT_SALON);
    setIsBackendConnected(false);
    setSyncStatus("idle");
    setLastSyncedAt(null);
    signOutWithSupabase().catch(() => { });
    safeStorageRemove("Ruvexi_user");
    safeStorageRemove("Ruvexi_token");
    clearTenantStorage();
    showToast("Signed out successfully from Ruvexi.", "info");
  };

  const updateSalon = async (data: Partial<Salon>): Promise<{ success: boolean; error?: string }> => {
    setSalon((prev) => {
      const updated = { ...prev, ...data };
      persist("Ruvexi_salon", updated);
      return updated;
    });
    const backendPayload: Partial<Salon> = { ...data };
    try {
      const res = await RuvexiApi.updateSalon(backendPayload);
      if (res && res.id) {
        setSalon((prev) => {
          const synced = { ...prev, ...res };
          persist("Ruvexi_salon", synced);
          return synced;
        });
      }
      showToast("Salon settings updated successfully.");
      return { success: true };
    } catch (err: any) {
      const msg = err?.message || "Failed to sync salon settings with server.";
      console.warn("Backend sync notice:", msg);
      showToast(msg, "error");
      return { success: false, error: msg };
    }
  };

  const updateUser = (data: Partial<User>) => {
    if (!user) return;
    setUser((prev) => {
      if (!prev) return null;
      const updated = { ...prev, ...data };
      persist("Ruvexi_user", updated);
      return updated;
    });
    showToast("Profile credentials updated.");
  };

  const setSession = (newUser: User, newSalon: Salon, token?: string) => {
    activateTenantSession(newUser, newSalon, token);
    if (token && typeof window !== "undefined") {
      hydrateFromBackend(newSalon?.id || newUser?.salonId);
    }
  };

  const switchPersona = (_personaId: string) => {
    console.warn("Security Alert: Client-side role switching is permanently disabled in production. Authentication must be verified via backend JWT.");
  };

  const loginAs = (_role: string, _name?: string) => {
    console.warn("Security Alert: Client-side loginAs is permanently disabled in production. Please sign in via /login.");
  };

  // --------------------------------------------------------------------------
  // Customer CRUD & Deduplicated Capture
  // --------------------------------------------------------------------------
  const captureCustomerLocally = (data: {
    id?: string;
    branchId?: string;
    name?: string;
    phone?: string;
    email?: string;
    gender?: string;
    notes?: string;
    preferredStaff?: string;
    tags?: string[];
    lastService?: string;
    lastVisitDate?: string;
  }): Customer | null => {
    const cleanName = String(data.name || "").trim();
    const cleanPhone = String(data.phone || "").trim();
    if (isPlaceholderCustomerName(cleanName) || !phoneMatchKey(cleanPhone)) {
      return null;
    }
    const candidate: Customer = {
      id: data.id || `cst_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      salonId: salon.id,
      ...(data.branchId || activeBranchIdRef.current
        ? { branchId: data.branchId || activeBranchIdRef.current }
        : {}),
      name: cleanName,
      phone: cleanPhone,
      email: data.email || "",
      gender: data.gender || "female",
      tags: data.tags || ["Client"],
      totalVisits: 0,
      visitsCount: 0,
      totalSpend: 0,
      totalSpent: 0,
      loyaltyPoints: 50,
      lastVisitDate: data.lastVisitDate || new Date().toISOString().split("T")[0],
      notes: data.notes || "",
      lastService: data.lastService || "",
      preferredStaff: data.preferredStaff || "",
      createdAt: new Date().toISOString(),
    };
    let resolved: Customer = candidate;
    setCustomers((prev) => {
      const res = upsertCustomerList(prev, candidate);
      resolved = res.matched;
      persist("Ruvexi_customers", res.list);
      return res.list;
    });
    return resolved;
  };

  const reconcileServerCustomer = (savedCustomer: any, replaceTempId?: string) => {
    if (!savedCustomer?.id) return;
    setCustomers((prev) => {
      const { list } = upsertCustomerList(prev, savedCustomer as Customer, {
        replaceId: replaceTempId,
        preferCandidateValues: true,
      });
      persist("Ruvexi_customers", list);
      return list;
    });
  };

  const addCustomer = (data: any): Customer => {
    const existingByPhone = findCustomerByPhone(customers, data.phone);
    if (existingByPhone) {
      const mergedCandidate: Customer = {
        ...existingByPhone,
        name:
          !isPlaceholderCustomerName(data.name) && isPlaceholderCustomerName(existingByPhone.name)
            ? String(data.name).trim()
            : existingByPhone.name,
        email: existingByPhone.email || data.email || "",
        notes: existingByPhone.notes || data.notes || "",
        formulaNotes: existingByPhone.formulaNotes || data.formulaNotes || "",
        preferredStaff: existingByPhone.preferredStaff || data.preferredStaff || "",
      };
      setCustomers((prev) => {
        const { list } = upsertCustomerList(prev, mergedCandidate, {
          preferCandidateValues: false,
        });
        persist("Ruvexi_customers", list);
        return list;
      });
      RuvexiApi.createCustomer({ ...mergedCandidate, ...data, merge: true })
        .then((saved) => reconcileServerCustomer(saved, existingByPhone.id))
        .catch((err) => notifySyncError("Customer sync", err));
      showToast(`Linked existing customer ${existingByPhone.name} (no duplicate added)`);
      return mergedCandidate;
    }

    const tempId = "cst_" + Date.now();
    const newCustomer: Customer = {
      id: tempId,
      salonId: salon.id,
      ...(activeBranchIdRef.current ? { branchId: activeBranchIdRef.current } : {}),
      name: data.name,
      phone: data.phone,
      email: data.email || "",
      gender: data.gender || "female",
      tags: data.tags || [],
      totalVisits: 0,
      visitsCount: 0,
      totalSpend: 0,
      totalSpent: 0,
      loyaltyPoints: 50,
      lastVisitDate: new Date().toISOString().split("T")[0],
      notes: data.notes || "",
      createdAt: new Date().toISOString(),
      ...data,
    };

    setCustomers((prev) => {
      const { list } = upsertCustomerList(prev, newCustomer);
      persist("Ruvexi_customers", list);
      return list;
    });

    RuvexiApi.createCustomer({ ...newCustomer, merge: true })
      .then((saved) => {
        reconcileServerCustomer(saved, tempId);
      })
      .catch((err) => {
        const msg = err?.message || "";
        if (!msg.toLowerCase().includes("failed to fetch") && !msg.toLowerCase().includes("network")) {
          setCustomers((prev) => {
            const updated = prev.filter((c) => c.id !== tempId);
            persist("Ruvexi_customers", updated);
            return updated;
          });
        }
        notifySyncError("Customer save", err);
      });
    showToast(`Added customer ${newCustomer.name} to CRM`);
    return newCustomer;
  };

  const updateCustomer = (id: string, data: Partial<Customer>) => {
    setCustomers((prev) => {
      const updated = prev.map((c) => (c.id === id ? { ...c, ...data } : c));
      persist("Ruvexi_customers", updated);
      return updated;
    });
    RuvexiApi.updateCustomer(id, data).catch((err) => notifySyncError("Customer update", err));
    showToast("Customer record updated.");
  };

  const deleteCustomer = (id: string) => {
    setCustomers((prev) => {
      const updated = prev.filter((c) => c.id !== id);
      persist("Ruvexi_customers", updated);
      return updated;
    });
    RuvexiApi.deleteCustomer(id).catch((err) => notifySyncError("Customer delete", err));
    showToast("Customer profile deleted from database.", "info");
  };

  // --------------------------------------------------------------------------
  // Service CRUD
  // --------------------------------------------------------------------------
  const addService = (data: any): Service => {
    const tempId = "srv_" + Date.now();
    const newService: Service = {
      id: tempId,
      salonId: salon.id,
      name: data.name,
      category: data.category || "General",
      durationMinutes: data.durationMinutes || 45,
      bufferMinutes: data.bufferMinutes ?? 5,
      price: data.price || 0,
      description: data.description || "",
      isOnlineBookable: data.isOnlineBookable ?? true,
      isActive: data.isActive ?? true,
      ...data,
    };
    setServices((prev) => {
      const updated = [...prev, newService];
      persist("Ruvexi_services", updated);
      return updated;
    });
    RuvexiApi.createService(newService)
      .then((saved) => {
        if (saved?.id) {
          setServices((prev) => {
            const updated = prev.map((s) => (s.id === tempId ? { ...s, ...saved } : s));
            persist("Ruvexi_services", updated);
            return updated;
          });
        }
      })
      .catch((err) => {
        const msg = err?.message || "Network error";
        setServices((prev) => {
          const updated = prev.filter((s) => s.id !== tempId);
          persist("Ruvexi_services", updated);
          return updated;
        });
        showToast(`Failed to save "${newService.name}": ${msg}`, "error");
      });
    showToast(`Service "${newService.name}" published to menu.`);
    return newService;
  };

  const updateService = (id: string, data: Partial<Service>) => {
    setServices((prev) => {
      const updated = prev.map((s) => (s.id === id ? { ...s, ...data } : s));
      persist("Ruvexi_services", updated);
      return updated;
    });
    RuvexiApi.updateService(id, data).catch((err) => notifySyncError("Service update", err));
    showToast("Service details saved.");
  };

  const deleteService = (id: string) => {
    setServices((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      persist("Ruvexi_services", updated);
      return updated;
    });
    RuvexiApi.deleteService(id).catch((err) => notifySyncError("Service delete", err));
    showToast("Service archived from menu.", "info");
  };

  // --------------------------------------------------------------------------
  // Staff CRUD & Attendance
  // --------------------------------------------------------------------------
  const addStaff = (data: any): Staff => {
    const tempId = "stf_" + Date.now();
    const newStaff: Staff = {
      id: tempId,
      salonId: salon.id,
      ...(activeBranchIdRef.current ? { branchId: activeBranchIdRef.current } : {}),
      name: data.name,
      phone: data.phone || "",
      email: data.email || "",
      role: data.role || "Stylist",
      commissionRate: data.commissionRate ?? 15,
      isClockedIn: true,
      clockedInAt: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      todayEarnings: 0,
      todayCommission: 0,
      todayRevenue: 0,
      todayServicesCount: 0,
      totalServicesCompleted: 0,
      isActive: true,
      specialty: data.specialty || ["Hair Specialist"],
      status: "clocked_in",
      ...data,
    };
    setStaff((prev) => {
      const updated = [...prev, newStaff];
      persist("Ruvexi_staff", updated);
      return updated;
    });
    RuvexiApi.createStaff(newStaff)
      .then((saved) => {
        if (saved?.id) {
          staffIdAliasRef.current[tempId] = saved.id;
          setStaff((prev) => {
            const updated = prev.map((s) => (s.id === tempId ? { ...s, ...saved } : s));
            persist("Ruvexi_staff", updated);
            return updated;
          });
        }
      })
      .catch((err) => {
        const msg = err?.message || "";
        if (!msg.toLowerCase().includes("failed to fetch") && !msg.toLowerCase().includes("network")) {
          setStaff((prev) => {
            const updated = prev.filter((s) => s.id !== tempId);
            persist("Ruvexi_staff", updated);
            return updated;
          });
        }
        notifySyncError("Staff save", err);
      });
    showToast(`Added team member ${newStaff.name}`);
    return newStaff;
  };

  const updateStaff = async (id: string, data: Partial<Staff>): Promise<boolean> => {
    const realId = staffIdAliasRef.current[id] || id;
    let previousSnapshot: Staff | undefined;
    setStaff((prev) => {
      previousSnapshot = prev.find((s) => s.id === id || s.id === realId);
      const updated = prev.map((s) =>
        s.id === id || s.id === realId ? { ...s, ...data } : s
      );
      persist("Ruvexi_staff", updated);
      return updated;
    });
    try {
      const saved = await RuvexiApi.updateStaff(realId, data);
      if (saved?.id) {
        setStaff((prev) => {
          const updated = prev.map((s) =>
            s.id === id || s.id === realId || s.id === saved.id ? { ...s, ...saved } : s
          );
          persist("Ruvexi_staff", updated);
          return updated;
        });
      }
      showToast("Staff profile updated.");
      return true;
    } catch (err: any) {
      if (previousSnapshot) {
        const snap = previousSnapshot;
        setStaff((prev) => {
          const updated = prev.map((s) => (s.id === id || s.id === realId ? snap : s));
          persist("Ruvexi_staff", updated);
          return updated;
        });
      }
      notifySyncError("Staff update", err);
      return false;
    }
  };

  const deleteStaff = (id: string) => {
    const realId = staffIdAliasRef.current[id] || id;
    setStaff((prev) => {
      const updated = prev.filter((s) => s.id !== id && s.id !== realId);
      persist("Ruvexi_staff", updated);
      return updated;
    });
    RuvexiApi.deleteStaff(realId).catch((err) => notifySyncError("Staff delete", err));
    showToast("Staff member removed from roster.", "info");
  };

  const toggleClockInOut = (staffId: string) => {
    setStaff((prev) => {
      const updated = prev.map((s) => {
        if (s.id === staffId) {
          const nextState = !s.isClockedIn;
          showToast(
            `${s.name} clocked ${nextState ? "IN" : "OUT"} at ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
            nextState ? "success" : "info"
          );
          return {
            ...s,
            isClockedIn: nextState,
            status: (nextState ? "clocked_in" : "clocked_out") as Staff["status"],
            clockedInAt: nextState
              ? new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : undefined,
          };
        }
        return s;
      });
      persist("Ruvexi_staff", updated);
      return updated;
    });
    RuvexiApi.toggleClock(staffId).catch((err) => notifySyncError("Clock toggle", err));
  };

  // --------------------------------------------------------------------------
  // Inventory Management
  // --------------------------------------------------------------------------
  const addInventoryItem = (data: any): InventoryItem => {
    const tempId = "inv_" + Date.now();
    const initCurr = Number(data.currentStock || 0);
    const initBaseline = Math.max(Number(data.baselineStock ?? data.initialStock ?? 0), initCurr);
    const newItem: InventoryItem = {
      id: tempId,
      salonId: salon.id,
      name: data.name,
      category: data.category || "General",
      sku: data.sku || `SKU-${Date.now().toString().slice(-6)}`,
      currentStock: initCurr,
      baselineStock: initBaseline,
      minThreshold: data.minThreshold ?? Math.max(1, Math.floor(initBaseline * 0.25)),
      costPrice: data.costPrice || 0,
      sellingPrice: data.sellingPrice ?? data.retailPrice ?? 0,
      unit: data.unit || "unit",
      supplier: data.supplier || "",
      lastRestocked: new Date().toISOString().split("T")[0],
      ...data,
    };
    setInventory((prev) => {
      const updated = [newItem, ...prev];
      persist("Ruvexi_inventory", updated);
      return updated;
    });
    RuvexiApi.createInventory(newItem)
      .then((saved) => {
        if (saved?.id) {
          setInventory((prev) => {
            const updated = prev.map((item) => (item.id === tempId ? { ...item, ...saved } : item));
            persist("Ruvexi_inventory", updated);
            return updated;
          });
        }
      })
      .catch((err) => {
        const msg = err?.message || "";
        if (!msg.toLowerCase().includes("failed to fetch") && !msg.toLowerCase().includes("network")) {
          setInventory((prev) => {
            const updated = prev.filter((item) => item.id !== tempId);
            persist("Ruvexi_inventory", updated);
            return updated;
          });
        }
        notifySyncError("Inventory save", err);
      });
    showToast(`Added product "${newItem.name}" to inventory.`);
    return newItem;
  };

  const updateInventoryItem = (id: string, data: Partial<InventoryItem>) => {
    setInventory((prev) => {
      const updated = prev.map((item) => {
        if (item.id !== id) return item;
        const nextCurr = data.currentStock !== undefined ? Number(data.currentStock) : item.currentStock;
        const nextBase =
          data.baselineStock !== undefined
            ? Number(data.baselineStock)
            : Math.max(Number(item.baselineStock ?? item.currentStock ?? 0), nextCurr);
        return { ...item, ...data, currentStock: nextCurr, baselineStock: nextBase };
      });
      persist("Ruvexi_inventory", updated);
      return updated;
    });
    RuvexiApi.updateInventory(id, data).catch((err) => notifySyncError("Inventory update", err));
    showToast("Salon product updated.");
  };

  const adjustStock = (id: string, change: number, reason = "Stock Adjustment") => {
    const todayIso = new Date().toISOString().split("T")[0];
    let crossingAlertMsg: string | null = null;
    setInventory((prev) => {
      const updated = prev.map((item) => {
        if (item.id === id) {
          const prevBase = Number(item.baselineStock ?? 0);
          const effectiveBase =
            prevBase > 0
              ? change > 0
                ? Math.max(prevBase, Math.max(0, item.currentStock + change))
                : prevBase
              : item.currentStock;
          const newQty = Math.max(0, item.currentStock + change);
          const nextItem: InventoryItem = {
            ...item,
            currentStock: newQty,
            baselineStock: Math.max(effectiveBase, change > 0 ? newQty : 0),
            ...(change > 0 ? { lastRestocked: todayIso } : {}),
          };
          showToast(`Adjusted ${item.name} stock (${change > 0 ? "+" + change : change}) - ${reason}`);
          if (change < 0 && isInventoryRunningOutOfStock(nextItem)) {
            crossingAlertMsg = formatRunningOutOfStockMessage(nextItem);
          }
          return nextItem;
        }
        return item;
      });
      persist("Ruvexi_inventory", updated);
      return updated;
    });
    if (crossingAlertMsg) {
      showToast(crossingAlertMsg, "warning");
    }
    RuvexiApi.adjustStock(id, change, reason).catch((err) => notifySyncError("Stock adjustment", err));
  };

  const deleteInventoryItem = (id: string) => {
    setInventory((prev) => {
      const updated = prev.filter((i) => i.id !== id);
      persist("Ruvexi_inventory", updated);
      return updated;
    });
    RuvexiApi.deleteInventory(id).catch((err) => notifySyncError("Inventory delete", err));
    showToast("Product deleted from inventory.", "info");
  };

  // --------------------------------------------------------------------------
  // Appointments Management
  // --------------------------------------------------------------------------
  const addAppointment = (data: any): Appointment => {
    const tempId = "apt_" + Date.now();
    const isBlock =
      String(data.status || "").toLowerCase() === "blocked" ||
      String(data.type || "").toLowerCase() === "block";
    const matchedPhoneCust = !isBlock ? findCustomerByPhone(customers, data.customerPhone) : undefined;
    const capturedCust =
      !isBlock && !matchedPhoneCust
        ? captureCustomerLocally({
            branchId: data.branchId,
            name: data.customerName,
            phone: data.customerPhone,
            email: data.customerEmail,
            gender: data.gender,
            notes: data.notes,
            preferredStaff: data.staffName,
            lastService: data.serviceName,
            lastVisitDate: data.date,
            tags: ["Appointment"],
          })
        : matchedPhoneCust || null;
    const tempCustId = capturedCust && !matchedPhoneCust ? capturedCust.id : undefined;

    const resolvedCustomerId =
      (data.customerId && !String(data.customerId).startsWith("tmp_") && data.customerId !== "cst_walkin"
        ? data.customerId
        : matchedPhoneCust?.id || tempCustId) || "";

    const newApt: Appointment = {
      ...data,
      id: tempId,
      salonId: salon.id,
      ...(activeBranchIdRef.current ? { branchId: activeBranchIdRef.current } : {}),
      customerId: resolvedCustomerId,
      customerName: data.customerName || matchedPhoneCust?.name || "Walk-in Guest",
      customerPhone: data.customerPhone || matchedPhoneCust?.phone || "",
      staffId: data.staffId || staff[0]?.id || "",
      staffName: data.staffName || staff[0]?.name || "",
      serviceId: data.serviceId || services[0]?.id || "",
      serviceName: data.serviceName || services[0]?.name || "",
      date: data.date || new Date().toISOString().split("T")[0],
      startTime: data.startTime || data.time || "11:00",
      endTime: data.endTime || "11:45",
      time: data.time || data.startTime || "11:00 AM",
      durationMinutes: data.durationMinutes || 45,
      price: Number(data.price ?? 0),
      status: data.status || "confirmed",
      createdAt: new Date().toISOString(),
    };
    setAppointments((prev) => {
      const updated = [newApt, ...prev];
      persist("Ruvexi_appointments", updated);
      return updated;
    });
    RuvexiApi.createAppointment(newApt)
      .then((saved) => {
        if (saved?.customer?.id) {
          reconcileServerCustomer(saved.customer, tempCustId);
        }
        if (saved?.id) {
          const { customer: _ignoredCust, ...savedApt } = saved;
          setAppointments((prev) => {
            const updated = prev.map((a) => (a.id === tempId ? { ...a, ...savedApt } : a));
            persist("Ruvexi_appointments", updated);
            return updated;
          });
        }
      })
      .catch((err) => {
        const msg = err?.message || "";
        if (!msg.toLowerCase().includes("failed to fetch") && !msg.toLowerCase().includes("network")) {
          setAppointments((prev) => {
            const updated = prev.filter((a) => a.id !== tempId);
            persist("Ruvexi_appointments", updated);
            return updated;
          });
          if (tempCustId) {
            setCustomers((prev) => {
              const updated = prev.filter((c) => c.id !== tempCustId);
              persist("Ruvexi_customers", updated);
              return updated;
            });
          }
        }
        notifySyncError("Appointment save", err);
      });
    showToast(`Booked appointment for ${newApt.customerName} at ${newApt.startTime}`);
    return newApt;
  };

  const updateAppointment = (id: string, data: Partial<Appointment>) => {
    setAppointments((prev) => {
      const updated = prev.map((a) => (a.id === id ? { ...a, ...data } : a));
      persist("Ruvexi_appointments", updated);
      return updated;
    });
    RuvexiApi.updateAppointment(id, data).catch((err) => notifySyncError("Appointment update", err));
  };

  const updateAppointmentStatus = (id: string, status: Appointment["status"], chairNumber?: number) => {
    setAppointments((prev) => {
      const updated = prev.map((a) =>
        a.id === id
          ? { ...a, status, ...(chairNumber !== undefined ? { chairNumber } : {}) }
          : a
      );
      persist("Ruvexi_appointments", updated);
      return updated;
    });
    RuvexiApi.updateAppointmentStatus(id, status, chairNumber).catch((err) => notifySyncError("Appointment status", err));
    showToast(`Appointment status changed to "${status.toUpperCase()}"`);
  };

  const updateInvoiceLocally = (id: string, data: Partial<Invoice>) => {
    setInvoices((prev) => {
      const updated = prev.map((inv) => (inv.id === id ? { ...inv, ...data } : inv));
      persist("Ruvexi_invoices", updated);
      return updated;
    });
  };

  const editInvoice = async (
    id: string,
    data: any
  ): Promise<{ success: boolean; invoice?: Invoice; message?: string; error?: string }> => {
    try {
      const res = await RuvexiApi.updateInvoice(id, data);
      if (res?.invoice) {
        setInvoices((prev) => {
          const updated = prev.map((inv) => (inv.id === id ? { ...inv, ...res.invoice } : inv));
          persist("Ruvexi_invoices", updated);
          return updated;
        });
      }
      if (res?.customer?.id) {
        reconcileServerCustomer(res.customer);
      }
      hydrateFromBackend(undefined, activeBranchIdRef.current || undefined);
      showToast(res?.message || "Invoice updated successfully.");
      return { success: true, invoice: res?.invoice, message: res?.message };
    } catch (err: any) {
      const msg = err?.message || "Failed to update invoice.";
      showToast(msg, "error");
      return { success: false, error: msg };
    }
  };

  const refundInvoice = async (
    id: string,
    data: { amount?: number; reason?: string; restockInventory?: boolean }
  ): Promise<{ success: boolean; invoice?: Invoice; error?: string }> => {
    try {
      const res = await RuvexiApi.refundInvoice(id, data);
      if (res?.invoice) {
        setInvoices((prev) => {
          const updated = prev.map((inv) => (inv.id === id ? { ...inv, ...res.invoice } : inv));
          persist("Ruvexi_invoices", updated);
          return updated;
        });
      }
      hydrateFromBackend(undefined, activeBranchIdRef.current || undefined);
      showToast(res?.message || "Refund processed cleanly.");
      return { success: true, invoice: res?.invoice };
    } catch (err: any) {
      const msg = err?.message || "Failed to refund invoice.";
      showToast(msg, "error");
      return { success: false, error: msg };
    }
  };

  const refreshMembershipAndLoyalty = async () => {
    hydrateFromBackend(undefined, activeBranchIdRef.current || undefined);
  };

  const deleteAppointment = (id: string) => {
    setAppointments((prev) => {
      const updated = prev.filter((a) => a.id !== id);
      persist("Ruvexi_appointments", updated);
      return updated;
    });
    RuvexiApi.deleteAppointment(id).catch((err) => notifySyncError("Appointment delete", err));
    showToast("Appointment removed.", "info");
  };

  // --------------------------------------------------------------------------
  // POS Checkout & Invoicing Engine
  // --------------------------------------------------------------------------
  const createInvoice = (data: {
    customerId?: string;
    customerName: string;
    customerPhone: string;
    staffId?: string;
    staffName?: string;
    items: InvoiceItem[];
    subtotal: number;
    discountPercent?: number;
    discountAmount?: number;
    discount?: number;
    taxPercent?: number;
    cgst?: number;
    sgst?: number;
    taxAmount?: number;
    gstAmount?: number;
    grandTotal?: number;
    total?: number;
    paymentMethod: "UPI" | "Card" | "Cash" | "Split" | string;
    paymentBreakdown?: { cash?: number; upi?: number; card?: number };
    splitDetails?: { cash?: number; upi?: number; card?: number };
    notes?: string;
    [key: string]: any;
  }, onSaved?: (savedInvoice: Invoice) => void): Invoice => {
    const grandTotalVal = data.grandTotal ?? data.total ?? data.subtotal;
    const cleanSlug = (salon.slug || salon.name || "MAIN").replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase() || "MAIN";
    const seq = 100 + invoices.length + 1;
    const invNumber = `RVX-${cleanSlug}-${new Date().getFullYear()}-${seq.toString().padStart(4, "0")}`;
    const tempId = "inv_" + Date.now();
    const resolvedStatus = (data.status || data.paymentStatus || "paid") as Invoice["status"];
    const pointsRedeemed = Number(data.loyaltyPointsRedeemed || data.pointsRedeemed || 0);

    const canManageBranches = getRoleConfig(user?.role).capabilities.canManageBranches;
    const resolvedBranchId = !canManageBranches && (user as any)?.branchId
      ? String((user as any).branchId)
      : data.branchId || activeBranchIdRef.current || undefined;

    const matchedByPhone = findCustomerByPhone(customers, data.customerPhone);
    const provisionalCust =
      !matchedByPhone && (!data.customerId || data.customerId === "cst_walkin" || String(data.customerId).startsWith("tmp_"))
        ? captureCustomerLocally({
            branchId: resolvedBranchId,
            name: data.customerName,
            phone: data.customerPhone,
            preferredStaff: data.staffName,
            tags: ["Client"],
          })
        : null;
    const targetCustomerId =
      (data.customerId && data.customerId !== "cst_walkin" && !String(data.customerId).startsWith("tmp_")
        ? data.customerId
        : matchedByPhone?.id || provisionalCust?.id) || "cst_walkin";
    const tempCustId = provisionalCust?.id;

    const newInvoice: Invoice = {
      ...data,
      id: tempId,
      invoiceNumber: invNumber,
      salonId: salon.id,
      ...(resolvedBranchId ? { branchId: resolvedBranchId } : {}),
      customerId: targetCustomerId,
      discountPercent: data.discountPercent ?? 0,
      discountAmount: data.discountAmount ?? data.discount ?? 0,
      discount: data.discount ?? data.discountAmount ?? 0,
      taxPercent: 0,
      cgst: 0,
      sgst: 0,
      taxAmount: 0,
      gstAmount: 0,
      grandTotal: grandTotalVal,
      total: grandTotalVal,
      paymentMethod: data.paymentMethod as any,
      status: resolvedStatus,
      createdAt: new Date().toISOString(),
      date: data.date || new Date().toISOString().split("T")[0],
    };

    const prevCustomers = [...customers];
    const prevInventory = [...inventory];
    const prevStaff = [...staff];
    const prevShift = currentShift ? { ...currentShift } : null;

    // 1. Add to invoices
    setInvoices((prev) => {
      const updated = [newInvoice, ...prev];
      persist("Ruvexi_invoices", updated);
      return updated;
    });

    // 2. Transmit to backend database & sync generated UUID + server-calculated totals
    RuvexiApi.createInvoice(newInvoice)
      .then((savedInv) => {
        if (savedInv?.customer?.id) {
          reconcileServerCustomer(savedInv.customer, tempCustId);
        }
        if (savedInv?.id) {
          const { customer: _ignoredInvCust, ...cleanSavedInv } = savedInv;
          setInvoices((prev) => {
            const updated = prev.map((inv) => (inv.id === tempId ? { ...inv, ...cleanSavedInv } : inv));
            persist("Ruvexi_invoices", updated);
            return updated;
          });
          onSaved?.(cleanSavedInv as Invoice);
        }
      })
      .catch((err) => {
        const msg = err?.message || "";
        if (!msg.toLowerCase().includes("failed to fetch") && !msg.toLowerCase().includes("network")) {
          setInvoices((prev) => {
            const updated = prev.filter((inv) => inv.id !== tempId);
            persist("Ruvexi_invoices", updated);
            return updated;
          });
          setCustomers(prevCustomers);
          persist("Ruvexi_customers", prevCustomers);
          setInventory(prevInventory);
          persist("Ruvexi_inventory", prevInventory);
          setStaff(prevStaff);
          persist("Ruvexi_staff", prevStaff);
          setCurrentShift(prevShift);
          if (prevShift) {
            persist("Ruvexi_current_shift", prevShift);
          } else {
            safeStorageRemove("Ruvexi_current_shift");
          }
        }
        notifySyncError("Invoice save", err);
      });

    // 3. Optimistically update local customer metrics, loyalty points & prepaid wallet (only when paid)
    if (targetCustomerId && targetCustomerId !== "cst_walkin" && resolvedStatus === "paid") {
      setCustomers((prev) => {
        const isWallet = String(data.paymentMethod).toUpperCase() === "WALLET";
        const phoneKey = phoneMatchKey(data.customerPhone);
        const updated = prev.map((c) => {
          if (c.id === targetCustomerId || (phoneKey && phoneMatchKey(c.phone) === phoneKey)) {
            const addedPoints = Math.round(grandTotalVal * 0.05);
            const currentWallet = c.walletBalance || 0;
            const currentPoints = c.loyaltyPoints || 0;
            return {
              ...c,
              totalVisits: (c.totalVisits || 0) + 1,
              visitsCount: (c.visitsCount || c.totalVisits || 0) + 1,
              totalSpend: (c.totalSpend || 0) + grandTotalVal,
              totalSpent: (c.totalSpent || c.totalSpend || 0) + grandTotalVal,
              loyaltyPoints: Math.max(0, currentPoints - pointsRedeemed) + addedPoints,
              walletBalance: isWallet ? Math.max(0, currentWallet - grandTotalVal) : currentWallet,
              lastVisitDate: new Date().toISOString().split("T")[0],
            };
          }
          return c;
        });
        persist("Ruvexi_customers", updated);
        return updated;
      });
    }

    // 4. Auto-deduct inventory for homecare products & salon consumable materials when paid
    if (resolvedStatus === "paid") {
      const lowStockWarnings: string[] = [];
      data.items.forEach((item) => {
        if (item.type === "product" && item.id) {
          setInventory((prev) => {
            const updated = prev.map((inv) => {
              if (inv.id !== item.id) return inv;
              const wasLow = isInventoryRunningOutOfStock(inv);
              const nextInv: InventoryItem = {
                ...inv,
                baselineStock: Number(inv.baselineStock ?? 0) > 0 ? inv.baselineStock : inv.currentStock,
                currentStock: Math.max(0, inv.currentStock - item.quantity),
              };
              if (!wasLow && isInventoryRunningOutOfStock(nextInv)) {
                lowStockWarnings.push(formatRunningOutOfStockMessage(nextInv));
              }
              return nextInv;
            });
            persist("Ruvexi_inventory", updated);
            return updated;
          });
        } else if (item.type !== "product") {
          const srv = services.find((s) => s.id === item.id || s.name === item.name);
          if (srv?.materialItemId) {
            const qty = Math.max(1, srv.materialQuantity || 1) * Math.max(1, item.quantity || 1);
            setInventory((prev) => {
              const updated = prev.map((inv) => {
                if (inv.id !== srv.materialItemId) return inv;
                const wasLow = isInventoryRunningOutOfStock(inv);
                const nextInv: InventoryItem = {
                  ...inv,
                  baselineStock: Number(inv.baselineStock ?? 0) > 0 ? inv.baselineStock : inv.currentStock,
                  currentStock: Math.max(0, inv.currentStock - qty),
                };
                if (!wasLow && isInventoryRunningOutOfStock(nextInv)) {
                  lowStockWarnings.push(formatRunningOutOfStockMessage(nextInv));
                }
                return nextInv;
              });
              persist("Ruvexi_inventory", updated);
              return updated;
            });
          }
        }
      });
      lowStockWarnings.forEach((msg) => showToast(msg, "warning"));

      // 5. Credit per-stylist revenue, services count & commission when settled
      if (resolvedStatus === "paid") {
        setStaff((prev) => {
          const credits = computePerStaffInvoiceCredits(prev, data.items, {
            subtotal: data.subtotal,
            grandTotal: grandTotalVal,
            fallbackStaffId: data.staffId,
            fallbackStaffName: data.staffName,
          });
          if (credits.size === 0) return prev;
          const updated = prev.map((st) => {
            const credit = credits.get(st.id);
            if (!credit) return st;
            const comm =
              Math.round(((credit.revenue * (st.commissionRate || 15)) / 100) * 100) / 100;
            return {
              ...st,
              todayRevenue: Math.round(((st.todayRevenue || 0) + credit.revenue) * 100) / 100,
              todayCommission: Math.round(((st.todayCommission || 0) + comm) * 100) / 100,
              todayEarnings: Math.round(((st.todayEarnings || 0) + comm) * 100) / 100,
              todayServicesCount: (st.todayServicesCount || 0) + credit.servicesCount,
              totalServicesCompleted: (st.totalServicesCompleted || 0) + credit.servicesCount,
            };
          });
          persist("Ruvexi_staff", updated);
          return updated;
        });
      }

      // 6. Update cash register shift expected cash if cash was received
      const cashPortion =
        String(data.paymentMethod).toUpperCase() === "CASH"
          ? grandTotalVal
          : Number(data.splitDetails?.cash || data.paymentBreakdown?.cash || 0);

      if (cashPortion > 0) {
        setCurrentShift((prev) => {
          if (!prev) return prev;
          const updated = {
            ...prev,
            expectedCash: prev.expectedCash + cashPortion,
          };
          persist("Ruvexi_current_shift", updated);
          return updated;
        });
      }
    }

    showToast(
      resolvedStatus === "pending"
        ? `Pending bill ${invNumber} saved for ${data.customerName}.`
        : `Invoice ${invNumber} generated for ${data.customerName}! Payment mode: ${data.paymentMethod}`
    );
    return newInvoice;
  };

  const topUpCustomerWallet = async (customerId: string, amount: number) => {
    setCustomers((prev) => {
      const updated = prev.map((c) =>
        c.id === customerId
          ? { ...c, walletBalance: (c.walletBalance || 0) + amount }
          : c
      );
      persist("Ruvexi_customers", updated);
      return updated;
    });
    showToast(`Added ₹${amount.toLocaleString()} wallet credit!`, "success");
    RuvexiApi.request(`/customers/${customerId}/wallet`, {
      method: "POST",
      body: JSON.stringify({ amount }),
    }).catch((e: any) => console.warn("Wallet topup sync notice:", e.message));
    return { success: true };
  };

  const sendWhatsAppBill = async (inv: Invoice) => {
    const rawPhone = (inv.customerPhone || "").replace(/[^0-9]/g, "");
    const cleanPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
    const feedbackBase =
      typeof window !== "undefined"
        ? window.location.origin
        : process.env.NEXT_PUBLIC_APP_URL || "";
    const feedbackLink =
      feedbackBase && salon.slug
        ? `\nShare your feedback: ${feedbackBase}/feedback?salon=${encodeURIComponent(salon.slug)}`
        : "";
    const text = encodeURIComponent(
      `*Ruvexi Receipt - ${salon.name}*\n` +
      `Invoice: ${inv.invoiceNumber}\n` +
      `Customer: ${inv.customerName}\n` +
      `Total: ₹${(inv.grandTotal || inv.total || 0).toLocaleString()}\n` +
      `Payment: ${inv.paymentMethod}\n\n` +
      `Thank you for visiting ${salon.name}!${feedbackLink}`
    );
    const waUrl = `https://wa.me/${cleanPhone}?text=${text}`;
    if (typeof window !== "undefined") {
      window.open(waUrl, "_blank");
    }
    showToast(`WhatsApp receipt link opened for ${inv.customerName}!`, "success");
    RuvexiApi.request("/whatsapp/send-bill", {
      method: "POST",
      body: JSON.stringify({
        to_phone: cleanPhone,
        customer_name: inv.customerName,
        invoice_number: inv.invoiceNumber,
        total_amount: inv.grandTotal || inv.total || 0,
        items: inv.items,
      }),
    }).catch(() => {});
    return { success: true };
  };

  const sendWhatsAppReminder = async (apt: Appointment) => {
    const rawPhone = (apt.customerPhone || "").replace(/[^0-9]/g, "");
    const cleanPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
    const text = encodeURIComponent(
      `*Appointment Reminder - ${salon.name}*\n` +
      `Hi ${apt.customerName}! Your appointment for *${apt.serviceName}* with stylist *${apt.staffName}* is scheduled for today at *${apt.time}*.\n\n` +
      `Address: ${salon.address}\n` +
      `Looking forward to seeing you!`
    );
    const waUrl = `https://wa.me/${cleanPhone}?text=${text}`;
    if (typeof window !== "undefined") {
      window.open(waUrl, "_blank");
    }
    showToast(`WhatsApp reminder dispatched to ${apt.customerName}!`, "info");
    RuvexiApi.sendWhatsAppReminder({
      customerPhone: cleanPhone,
      customerName: apt.customerName,
      serviceName: apt.serviceName,
      staffName: apt.staffName,
      dateTime: `${apt.date} at ${apt.time}`,
      appointmentId: apt.id,
    }).catch(() => {});
    return { success: true };
  };

  const openRegisterShift = async (openingFloat: number, notes?: string) => {
    const newShift: CashRegisterShift = {
      id: "shift_" + Date.now(),
      salonId: salon.id,
      openedByName: user?.name || "Front Desk Receptionist",
      openingFloat,
      expectedCash: openingFloat,
      status: "open",
      openedAt: new Date().toISOString(),
      notes: notes || "Shift opened at Front Desk",
    };
    setCurrentShift(newShift);
    persist("Ruvexi_current_shift", newShift);
    showToast(`Cash register opened with ₹${openingFloat.toLocaleString()} float!`, "success");
    RuvexiApi.openRegisterShift({
      openingFloat,
      notes,
      ...(activeBranchIdRef.current ? { branchId: activeBranchIdRef.current } : {}),
    }).catch(() => {});
    return { success: true, shift: newShift };
  };

  const closeRegisterShift = async (countedCash: number, notes?: string) => {
    if (!currentShift) return { success: false, message: "No open register shift found" };
    const variance = Math.round((countedCash - currentShift.expectedCash) * 100) / 100;
    const closedShift: CashRegisterShift = {
      ...currentShift,
      countedCash,
      cashVariance: variance,
      status: "closed",
      closedAt: new Date().toISOString(),
      closedByName: user?.name || "Front Desk Receptionist",
      notes: notes || `Shift closed with variance of ₹${variance}`,
    };
    setCurrentShift(null);
    safeStorageRemove(getTenantCacheKey(activeSalonIdRef.current || salon.id, "current_shift"));
    safeStorageRemove("Ruvexi_current_shift");
    showToast(`Register shift closed! Variance: ₹${variance}`, variance === 0 ? "success" : "warning");
    RuvexiApi.closeRegisterShift({
      countedCash,
      notes,
      ...(activeBranchIdRef.current ? { branchId: activeBranchIdRef.current } : {}),
    }).catch(() => {});
    return { success: true, shift: closedShift };
  };

  const appendServiceToAppointment = (
    appointmentId: string,
    item: {
      serviceId?: string;
      id?: string;
      name: string;
      price: number;
      durationMinutes?: number;
      staffId?: string;
      staffName?: string;
      markPreviousDone?: boolean;
      status?: string;
    }
  ) => {
    const resolvedServiceId = item.serviceId || item.id || "";
    const resolvedDuration = item.durationMinutes ?? 30;
    const markPrevDone = item.markPreviousDone ?? true;
    const nextItemStatus = item.status || "in_service";

    setAppointments((prev) => {
      const updated = prev.map((apt) => {
        if (apt.id !== appointmentId) return apt;
        const baseServices: VisitServiceItem[] =
          apt.servicesList && apt.servicesList.length > 0
            ? apt.servicesList.map((s) => ({ ...s }))
            : [
                {
                  serviceId: apt.serviceId,
                  name: apt.serviceName,
                  price: apt.price,
                  durationMinutes: apt.durationMinutes,
                  staffId: apt.staffId,
                  staffName: apt.staffName,
                  status: "in_service",
                },
              ];

        const updatedPrev = markPrevDone
          ? baseServices.map((s) => {
              const norm = String(s.status || "in_service").toLowerCase().replace(/[\s-]+/g, "_");
              if (["confirmed", "in_service", "scheduled", "waiting"].includes(norm)) {
                return { ...s, status: "done" };
              }
              return s;
            })
          : baseServices;

        const appendedEntry: VisitServiceItem = {
          ...(resolvedServiceId ? { serviceId: resolvedServiceId } : {}),
          name: item.name,
          price: item.price,
          durationMinutes: resolvedDuration,
          staffId: item.staffId || apt.staffId,
          staffName: item.staffName || apt.staffName,
          status: nextItemStatus,
        };
        const newServices = [...updatedPrev, appendedEntry];
        const combinedNames = newServices.map((s) => s.name).join(" + ");
        const combinedPrice = Math.round(newServices.reduce((acc, s) => acc + (s.price || 0), 0) * 100) / 100;
        const combinedDuration = newServices.reduce((acc, s) => acc + (s.durationMinutes || 30), 0);
        return {
          ...apt,
          serviceName: combinedNames,
          price: combinedPrice,
          durationMinutes: combinedDuration,
          status: apt.status === "Completed" ? apt.status : "In-Service",
          servicesList: newServices,
        };
      });
      persist("Ruvexi_appointments", updated);
      return updated;
    });

    RuvexiApi.appendAppointmentService(appointmentId, {
      ...(resolvedServiceId ? { serviceId: resolvedServiceId } : {}),
      name: item.name,
      price: item.price,
      durationMinutes: resolvedDuration,
      ...(item.staffId ? { staffId: item.staffId } : {}),
      ...(item.staffName ? { staffName: item.staffName } : {}),
      markPreviousDone: markPrevDone,
      status: nextItemStatus,
    })
      .then((savedApt) => {
        if (!savedApt?.id) return;
        setAppointments((prev) => {
          const synced = prev.map((a) => (a.id === savedApt.id ? { ...a, ...savedApt } : a));
          persist("Ruvexi_appointments", synced);
          return synced;
        });
      })
      .catch((err) => notifySyncError("In-chair service add-on", err));

    showToast(`Added "${item.name}" to in-chair visit!`, "success");
  };

  const sendChairReadyWhatsApp = async (apt: Appointment) => {
    const rawPhone = (apt.customerPhone || "").replace(/[^0-9]/g, "");
    const cleanPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
    const plainText = `Hi ${apt.customerName}! ✨ Good news from ${salon.name}: Your chair with stylist ${apt.staffName} is now ready for your ${apt.serviceName} session.\n\nPlease head over to the styling floor. We're ready for you!`;
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(plainText)}`;
    if (typeof window !== "undefined") {
      window.open(waUrl, "_blank");
    }
    setAppointments((prev) => {
      const updated = prev.map((a) =>
        a.id === apt.id ? { ...a, buzzedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) } : a
      );
      persist("Ruvexi_appointments", updated);
      return updated;
    });
    showToast(`Chair Ready buzz sent to ${apt.customerName}!`, "success");
    RuvexiApi
      .sendWhatsAppCampaign({
        customerPhone: cleanPhone,
        customerName: apt.customerName,
        message: plainText,
      })
      .catch(() => {});
    return { success: true };
  };

  // --------------------------------------------------------------------------
  // Marketing & Retention Follow-Ups
  // --------------------------------------------------------------------------
  const addFollowUp = (data: any): FollowUp => {
    const tempId = "flw_" + Date.now();
    const matchedCust = captureCustomerLocally({
      name: data.customerName,
      phone: data.customerPhone,
      lastService: data.serviceName || data.serviceTrigger,
      tags: ["Follow-Up"],
    });
    const newFlw: FollowUp = {
      id: tempId,
      salonId: salon.id,
      customerId: data.customerId || matchedCust?.id || "",
      customerName: data.customerName || "Valued Client",
      customerPhone: data.customerPhone || "",
      serviceName: data.serviceName || data.serviceTrigger || "Treatment",
      triggerReason: data.triggerReason || data.serviceTrigger || "Retention Check-In",
      suggestedMessage: data.suggestedMessage || "",
      status: (String(data.status || "pending").toLowerCase() === "sent" ? "sent" : "pending") as FollowUp["status"],
      dueDate: data.dueDate || data.scheduledFor || new Date().toISOString().split("T")[0],
      createdAt: new Date().toISOString(),
      ...data,
    };
    setFollowUps((prev) => {
      const updated = [newFlw, ...prev];
      persist("Ruvexi_followups", updated);
      return updated;
    });
    RuvexiApi.createFollowUp(newFlw)
      .then((saved) => {
        if (saved?.id) {
          setFollowUps((prev) => {
            const updated = prev.map((f) => (f.id === tempId ? { ...f, ...saved } : f));
            persist("Ruvexi_followups", updated);
            return updated;
          });
        }
      })
      .catch((err) => notifySyncError("Follow-up save", err));
    return newFlw;
  };

  const markFollowUpSent = (id: string) => {
    setFollowUps((prev) => {
      const updated = prev.map((f) => (f.id === id ? { ...f, status: "sent" as const } : f));
      persist("Ruvexi_followups", updated);
      return updated;
    });
    RuvexiApi.markFollowUpSent(id).catch((err) => notifySyncError("Follow-up update", err));
    showToast("Follow-up marked as sent.");
  };

  const addFeedback = (data: any) => {
    captureCustomerLocally({
      name: data.customerName,
      phone: data.customerPhone,
      preferredStaff: data.staffName,
      lastService: data.serviceName,
      tags: ["Feedback Client"],
    });
    const newFb = {
      id: "fb_" + Date.now(),
      salonId: salon.id,
      customerName: data.customerName || "Valued Guest",
      staffName: data.staffName || "Stylist",
      serviceName: data.serviceName || "Service",
      rating: Number(data.rating ?? 0),
      comment: data.comment || "",
      date: "Just now",
      tags: Array.isArray(data.tags) ? data.tags : [],
      ...data,
    };
    setFeedbacks((prev) => {
      const updated = [newFb, ...prev];
      persist("Ruvexi_feedbacks", updated);
      return updated;
    });
    RuvexiApi.createFeedback(newFb).catch((err) => notifySyncError("Feedback save", err));
    showToast("Feedback recorded. Thank you!");
  };

  const visibleCustomers = useMemo(
    () => filterOutStaffCustomers(customers, staff, user),
    [customers, staff, user]
  );

  return (
    <RuvexiContext.Provider
      value={{
        user,
        salon,
        isAuthenticated: !!user,
        isBackendConnected,
        syncStatus,
        lastSyncedAt,
        login,
        signup,
        logout,
        updateSalon,
        updateUser,

        customers: visibleCustomers,
        services,
        staff,
        inventory,
        appointments,
        invoices,
        followUps,
        membershipPlans,
        activeMemberships,
        loyaltyConfig,

        addCustomer,
        updateCustomer,
        deleteCustomer,

        addService,
        updateService,
        deleteService,

        addStaff,
        updateStaff,
        deleteStaff,
        toggleClockInOut,

        addInventoryItem,
        updateInventoryItem,
        adjustStock,
        deleteInventoryItem,

        addAppointment,
        updateAppointment,
        updateAppointmentStatus,
        deleteAppointment,
        updateInvoiceLocally,
        editInvoice,
        refundInvoice,
        refreshMembershipAndLoyalty,
        refreshWorkspace: () => hydrateFromBackend(undefined, activeBranchIdRef.current || undefined),
        activeBranchId,
        setActiveBranchId,

        createInvoice,
        topUpCustomerWallet,
        sendWhatsAppBill,
        sendWhatsAppReminder,

        currentShift,
        openRegisterShift,
        closeRegisterShift,
        appendServiceToAppointment,
        sendChairReadyWhatsApp,

        addFollowUp,
        markFollowUpSent,

        toasts,
        toast: toasts[0]?.message,
        showToast,
        removeToast,

        updateSalonProfile: updateSalon,
        feedbacks,
        addFeedback,
          bookAppointment: (data: any) =>
          addAppointment({
            ...data,
            customerId: data.customerId || "",
            customerName: data.customerName,
            customerPhone: data.customerPhone,
            serviceId: data.serviceId || services.find((s) => s.name === data.serviceName)?.id || services[0]?.id || "",
            serviceName: data.serviceName,
            staffId: data.staffId || staff[0]?.id || "",
            staffName: data.staffName || staff[0]?.name || "",
            date: data.date || new Date().toISOString().split("T")[0],
            startTime: data.startTime || data.time || "11:00",
            endTime: data.endTime || "11:45",
            durationMinutes: data.durationMinutes || 45,
            price: Number(data.price ?? 0),
            status: data.status || "confirmed",
            notes: data.notes || "",
          }),
        sendFollowUp: markFollowUpSent,
        createFollowUp: addFollowUp,
        updateStock: (id: string, qty: number, reason?: string) => adjustStock(id, qty, reason || "Stock update"),
        restockItem: (id: string, qty: number) => adjustStock(id, qty, "Restock order"),
        toggleStaffStatus: toggleClockInOut,
        updateStaffCommission: (id: string, rate: number) => updateStaff(id, { commissionRate: rate }),
        addStaffMember: addStaff,
        wipeAllData: () => {
          const sid = activeSalonIdRef.current;
          setCustomers([]);
          setServices([]);
          setStaff([]);
          setInventory([]);
          setAppointments([]);
          setInvoices([]);
          setFollowUps([]);
          setFeedbacks([]);
          setCurrentShift(null);
          purgeLegacyUnscopedTenantCache();
          if (sid) {
            for (const col of TENANT_COLLECTIONS) {
              if (col !== "salon") {
                safeStorageRemove(getTenantCacheKey(sid, col));
              }
            }
          }
          showToast("Workspace wiped completely clean. Ready for your fresh data!");
        },
        resetDemoData: () => {
          const sid = activeSalonIdRef.current;
          setCustomers([]);
          setServices([]);
          setStaff([]);
          setInventory([]);
          setAppointments([]);
          setInvoices([]);
          setFollowUps([]);
          setFeedbacks([]);
          setCurrentShift(null);
          purgeLegacyUnscopedTenantCache();
          if (sid) {
            for (const col of TENANT_COLLECTIONS) {
              if (col !== "salon") {
                safeStorageRemove(getTenantCacheKey(sid, col));
              }
            }
          }
          showToast("Workspace wiped completely clean. Ready for your fresh data!");
        },
        currentPersona: {
          id: user?.id || "usr_owner",
          name: user?.name || (user?.email ? user.email.split("@")[0] : "Salon Partner"),
          role: user?.role || "owner",
          avatar: user?.avatar || (user?.name ? user.name.charAt(0).toUpperCase() : (user?.email ? user.email.charAt(0).toUpperCase() : "R")),
          roleTitle: getRoleConfig(user?.role).label,
        },
        allPersonas: [],
        switchPersona,
        loginAs,
        setSession,
        hasFeature: (featureKey: string) => {
          const ent = (salon as any)?.entitlements;
          if (!ent) return true;
          if (ent.fullAccessOverride) return true;
          if (ent.gatingEnabled === false) return true;
          const features = ent.features;
          if (!features || typeof features !== "object") return true;
          if (!(featureKey in features)) return true;
          return Boolean(features[featureKey]);
        },
        isAuthHydrated,
      }}
    >
      {children}

      {/* Floating Modern Toast Stack */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between p-3.5 rounded-xl shadow-lg border text-xs font-semibold backdrop-blur-md transition-all animate-in slide-in-from-bottom-2 ${toast.type === "error"
                ? "bg-rose-950/90 text-rose-100 border-rose-800"
                : toast.type === "warning"
                  ? "bg-amber-950/90 text-amber-100 border-amber-800"
                  : toast.type === "info"
                    ? "bg-slate-900/90 text-slate-100 border-slate-700"
                    : "bg-emerald-950/95 text-emerald-100 border-emerald-800"
              }`}
          >
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>{toast.message}</span>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-[#9A8678] hover:text-[#36251D] ml-2 text-xs font-bold"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </RuvexiContext.Provider>
  );
}

// Hook to access Ruvexi Context
export function useRuvexi() {
  const context = useContext(RuvexiContext);
  if (!context) {
    throw new Error("useRuvexi must be used within a RuvexiProvider");
  }
  return context;
}

// Backward compatibility alias for any existing code using useDemo
export const useDemo = useRuvexi;
export const DemoProvider = RuvexiProvider;
