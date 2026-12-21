/**
 * Ruvexi Solutions Platform API Client
 * Seamlessly connects Next.js frontend to FastAPI backend API
 */

const LIVE_BACKEND_URL = "https://api.ruvexisolutions.com/api/v1";
const PROD_BACKEND_HOST = "api.ruvexisolutions.com";
const APP_ENV = (process.env.NEXT_PUBLIC_APP_ENV || "").trim().toLowerCase();

/**
 * Normalizes a configured client API base URL so requests always target `/api/v1`.
 */
export function normalizeApiBaseUrl(rawUrl: string): string {
  const clean = rawUrl.trim().replace(/\/+$/, "");
  if (!clean) return "";
  return /\/api\/v1$/i.test(clean) ? clean : `${clean}/api/v1`;
}

export const API_BASE_URL =
  APP_ENV === "uat"
    ? normalizeApiBaseUrl(process.env.NEXT_PUBLIC_API_URL || "")
    : normalizeApiBaseUrl((process.env.NEXT_PUBLIC_API_URL || "").trim() || LIVE_BACKEND_URL);

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  if (APP_ENV === "uat" && (!API_BASE_URL || API_BASE_URL.includes(PROD_BACKEND_HOST))) {
    throw new Error("UAT_CONFIG_ERROR: NEXT_PUBLIC_API_URL is missing or points to production.");
  }
  const url = `${API_BASE_URL}${endpoint}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (typeof window !== "undefined") {
    try {
      const token = localStorage.getItem("Ruvexi_token");
      if (token && !headers["Authorization"]) {
        headers["Authorization"] = `Bearer ${token}`;
      }
    } catch {}
  }

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });

    if (!res.ok) {
      const errorText = await res.text();
      let errorJson;
      try {
        errorJson = JSON.parse(errorText);
      } catch {
        errorJson = { detail: errorText || `HTTP ${res.status}` };
      }
      throw new Error(errorJson.detail || `Request failed with status ${res.status}`);
    }

    return (await res.json()) as T;
  } catch (err: any) {
    // Return friendly error or propagate
    console.warn(`[Ruvexi API] ${options.method || "GET"} ${url} error:`, err.message);
    throw err;
  }
}

export const RuvexiApi = {
  // Bootstrap entire workspace state
  getBootstrap: (options?: { signal?: AbortSignal; branchId?: string }) =>
    request<any>(
      options?.branchId
        ? `/bootstrap?branch_id=${encodeURIComponent(options.branchId)}`
        : "/bootstrap",
      options?.signal ? { signal: options.signal } : {}
    ),
  getPublicAuthConfig: () => request<any>("/auth/public-config"),

  // Auth
  login: (credentials: { email: string; password?: string }) =>
    request<any>("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    }),

  signup: (payload: { user: any; salon: any }) =>
    request<any>("/auth/signup", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  forgotPassword: (email: string) =>
    request<any>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  resetPassword: (payload: { token: string; new_password: string }) =>
    request<any>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  requestEmailOtp: (email: string) =>
    request<{ success: boolean; message: string; dev_otp?: string }>("/auth/otp/request", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  verifyEmailOtp: (email: string, otp: string) =>
    request<any>("/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ email, otp }),
    }),

  // Salon Profile
  getSalon: () => request<any>("/salon"),
  updateSalon: (data: any) =>
    request<any>("/salon", {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  // Customers
  getCustomers: (branchId?: string) =>
    request<any[]>(branchId ? `/customers?branch_id=${encodeURIComponent(branchId)}` : "/customers"),
  createCustomer: (data: any) =>
    request<any>("/customers", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateCustomer: (id: string, data: any) =>
    request<any>(`/customers/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteCustomer: (id: string) =>
    request<{ success: boolean; id: string }>(`/customers/${id}`, {
      method: "DELETE",
    }),
  importCustomers: (customers: any[], duplicateStrategy: "merge" | "skip" = "merge", branchId?: string) =>
    request<{ success: boolean; imported: number; updated: number; skippedDuplicates: number; totalProcessed: number }>("/customers/import", {
      method: "POST",
      body: JSON.stringify({ customers, duplicateStrategy, ...(branchId ? { branchId } : {}) }),
    }),

  // Services
  getServices: (branchId?: string) =>
    request<any[]>(branchId ? `/services?branch_id=${encodeURIComponent(branchId)}` : "/services"),
  createService: (data: any) =>
    request<any>("/services", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateService: (id: string, data: any) =>
    request<any>(`/services/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteService: (id: string) =>
    request<{ success: boolean; id: string }>(`/services/${id}`, {
      method: "DELETE",
    }),

  // Staff
  getStaff: (branchId?: string) =>
    request<any[]>(branchId ? `/staff?branch_id=${encodeURIComponent(branchId)}` : "/staff"),
  createStaff: (data: any) =>
    request<any>("/staff", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateStaff: (id: string, data: any) =>
    request<any>(`/staff/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  toggleClock: (id: string, location?: { latitude?: number; longitude?: number; accuracyMeters?: number }) =>
    request<any>(`/staff/${id}/toggle-clock`, {
      method: "POST",
      body: JSON.stringify(location || {}),
    }),
  getStaffPresence: (branchId?: string) =>
    request<any>(branchId ? `/staff/presence?branchId=${encodeURIComponent(branchId)}` : "/staff/presence"),
  getMyGeofenceStatus: () =>
    request<any>("/staff/me/geofence-status"),
  staffCheckIn: (location?: { latitude?: number; longitude?: number; accuracyMeters?: number }) =>
    request<any>("/staff/me/check-in", {
      method: "POST",
      body: JSON.stringify(location || {}),
    }),
  staffLocationPing: (location: { latitude: number; longitude: number; accuracyMeters?: number }) =>
    request<any>("/staff/me/location-ping", {
      method: "POST",
      body: JSON.stringify(location),
    }),
  staffCheckOut: (location?: { latitude?: number; longitude?: number; accuracyMeters?: number }) =>
    request<any>("/staff/me/check-out", {
      method: "POST",
      body: JSON.stringify(location || {}),
    }),
  deleteStaff: (id: string) =>
    request<{ success: boolean; id: string }>(`/staff/${id}`, {
      method: "DELETE",
    }),

  // Staff & Receptionist Invitations
  createInvitation: (
    contact: string,
    branchId?: string,
    role: "SALON_RECEPTIONIST" | "SALON_STAFF" = "SALON_RECEPTIONIST"
  ) => {
    const trimmed = contact.trim();
    const payload = trimmed.includes("@")
      ? { email: trimmed.toLowerCase(), branchId, role }
      : { phone: trimmed, branchId, role };
    return request<{
      success: boolean;
      invitation: any;
      inviteUrl: string;
      inviteType?: "email" | "phone";
      role?: string;
      phone?: string | null;
      emailSent?: boolean;
      message: string;
    }>("/invitations", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  getInvitation: (token: string) =>
    request<any>(`/invitations/${token}`),
  requestInvitationOtp: (token: string, name?: string, email?: string) =>
    request<{ success: boolean; message: string; dev_otp?: string }>("/invitations/request-otp", {
      method: "POST",
      body: JSON.stringify({ token, name, email }),
    }),
  acceptInvitation: (data: { token: string; name?: string; phone?: string; password?: string; otp?: string; email?: string }) =>
    request<any>("/invitations/accept", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // Branches (Multi-Location Studios)
  getBranches: () => request<any[]>("/branches"),
  createBranch: (data: { name: string; city: string; address?: string; phone?: string; email?: string; chairs?: number; code?: string; upiId?: string; upiPayeeName?: string; upiEnabled?: boolean; billingMode?: string | null; latitude?: number | null; longitude?: number | null; geofenceRadiusMeters?: number | null; geofenceEnabled?: boolean | null }) =>
    request<any>("/branches", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateBranch: (id: string, data: { name?: string; city?: string; address?: string; phone?: string; email?: string; chairs?: number; isActive?: boolean; upiId?: string; upiPayeeName?: string; upiEnabled?: boolean; billingMode?: string | null; latitude?: number | null; longitude?: number | null; geofenceRadiusMeters?: number | null; geofenceEnabled?: boolean | null }) =>
    request<any>(`/branches/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteBranch: (id: string) =>
    request<{ success: boolean }>(`/branches/${id}`, {
      method: "DELETE",
    }),

  // Inventory
  getInventory: () => request<any[]>("/inventory"),
  createInventory: (data: any) =>
    request<any>("/inventory", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateInventory: (id: string, data: any) =>
    request<any>(`/inventory/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  adjustStock: (id: string, change: number, reason?: string) =>
    request<any>(`/inventory/${id}/adjust-stock`, {
      method: "POST",
      body: JSON.stringify({ change, reason }),
    }),
  deleteInventory: (id: string) =>
    request<{ success: boolean; id: string }>(`/inventory/${id}`, {
      method: "DELETE",
    }),

  // Appointments
  getAppointments: (branchId?: string) =>
    request<any[]>(branchId ? `/appointments?branch_id=${encodeURIComponent(branchId)}` : "/appointments"),
  createAppointment: (data: any) =>
    request<any>("/appointments", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateAppointment: (id: string, data: any) =>
    request<any>(`/appointments/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  appendAppointmentService: (
    id: string,
    data: {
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
  ) =>
    request<any>(`/appointments/${id}/services`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateAppointmentStatus: (id: string, status: string, chairNumber?: number) =>
    request<any>(`/appointments/${id}/status`, {
      method: "PUT",
      body: JSON.stringify(chairNumber !== undefined ? { status, chairNumber } : { status }),
    }),
  deleteAppointment: (id: string) =>
    request<{ success: boolean; id: string }>(`/appointments/${id}`, {
      method: "DELETE",
    }),

  // Invoices & POS
  getInvoices: (branchId?: string) =>
    request<any[]>(branchId ? `/invoices?branch_id=${encodeURIComponent(branchId)}` : "/invoices"),
  createInvoice: (data: any) =>
    request<any>("/invoices", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateInvoice: (invoiceId: string, data: any) =>
    request<any>(`/invoices/${encodeURIComponent(invoiceId)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  refundInvoice: (invoiceId: string, data: { amount?: number; reason?: string; restockInventory?: boolean }) =>
    request<any>(`/invoices/${encodeURIComponent(invoiceId)}/refund`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // Memberships
  getMembershipPlans: (branchId?: string, includeInactive = false) => {
    const p = new URLSearchParams();
    if (branchId) p.set("branch_id", branchId);
    if (includeInactive) p.set("include_inactive", "true");
    const qs = p.toString();
    return request<any[]>(`/memberships/plans${qs ? `?${qs}` : ""}`);
  },
  createMembershipPlan: (data: any) =>
    request<any>("/memberships/plans", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateMembershipPlan: (planId: string, data: any) =>
    request<any>(`/memberships/plans/${encodeURIComponent(planId)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteMembershipPlan: (planId: string) =>
    request<any>(`/memberships/plans/${encodeURIComponent(planId)}`, {
      method: "DELETE",
    }),
  getMemberships: (params?: { customerId?: string; status?: string; branchId?: string }) => {
    const p = new URLSearchParams();
    if (params?.customerId) p.set("customer_id", params.customerId);
    if (params?.status) p.set("status", params.status);
    if (params?.branchId) p.set("branch_id", params.branchId);
    const qs = p.toString();
    return request<any[]>(`/memberships${qs ? `?${qs}` : ""}`);
  },
  getCustomerMembership: (customerId: string) =>
    request<any>(`/memberships/customers/${encodeURIComponent(customerId)}`),
  enrollMembership: (data: any) =>
    request<any>("/memberships/enroll", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  cancelMembership: (membershipId: string) =>
    request<any>(`/memberships/${encodeURIComponent(membershipId)}/cancel`, {
      method: "POST",
    }),

  // Digital Loyalty Card
  getLoyaltyConfig: () => request<any>("/loyalty/config"),
  updateLoyaltyConfig: (data: any) =>
    request<any>("/loyalty/config", {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  getCustomerLoyaltyCard: (customerId: string) =>
    request<any>(`/loyalty/customers/${encodeURIComponent(customerId)}/card`),
  lookupLoyaltyCard: (code: string) =>
    request<any>(`/loyalty/lookup?code=${encodeURIComponent(code)}`),
  adjustCustomerLoyalty: (customerId: string, data: { pointsDelta?: number; stampsDelta?: number; reason?: string }) =>
    request<any>(`/loyalty/customers/${encodeURIComponent(customerId)}/adjust`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  redeemLoyaltyStamp: (customerId: string, notes?: string) =>
    request<any>(`/loyalty/customers/${encodeURIComponent(customerId)}/redeem-stamp`, {
      method: "POST",
      body: JSON.stringify({ notes: notes || "" }),
    }),
  getPublicLoyaltyCard: (salonSlug: string, cardOrPhone: string) =>
    request<any>(`/public/salons/${encodeURIComponent(salonSlug)}/loyalty-card/${encodeURIComponent(cardOrPhone)}`),

  // Staff Payroll & Attendance Muster Roll
  getPayrollSummary: (month?: string, branchId?: string) => {
    const p = new URLSearchParams();
    if (month) p.set("month", month);
    if (branchId) p.set("branch_id", branchId);
    const qs = p.toString();
    return request<any>(`/payroll/summary${qs ? `?${qs}` : ""}`);
  },
  getMyPayrollSummary: (month?: string) =>
    request<any>(month ? `/payroll/my-summary?month=${encodeURIComponent(month)}` : "/payroll/my-summary"),
  getPayrollAttendance: (month?: string, staffId?: string, branchId?: string) => {
    const p = new URLSearchParams();
    if (month) p.set("month", month);
    if (staffId) p.set("staff_id", staffId);
    if (branchId) p.set("branch_id", branchId);
    const qs = p.toString();
    return request<any>(`/payroll/attendance${qs ? `?${qs}` : ""}`);
  },
  upsertPayrollAttendance: (data: any) =>
    request<any>("/payroll/attendance", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getPayrollPayouts: (month?: string, staffId?: string, branchId?: string) => {
    const p = new URLSearchParams();
    if (month) p.set("month", month);
    if (staffId) p.set("staff_id", staffId);
    if (branchId) p.set("branch_id", branchId);
    const qs = p.toString();
    return request<any[]>(`/payroll/payouts${qs ? `?${qs}` : ""}`);
  },
  createPayrollPayout: (data: any) =>
    request<any>("/payroll/payouts", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updatePayrollPayout: (payoutId: string, data: any) =>
    request<any>(`/payroll/payouts/${encodeURIComponent(payoutId)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  // Follow-ups & Retention
  getFollowUps: () => request<any[]>("/followups"),
  createFollowUp: (data: any) =>
    request<any>("/followups", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  markFollowUpSent: (id: string) =>
    request<any>(`/followups/${id}/sent`, {
      method: "POST",
    }),

  // Feedbacks
  getFeedbacks: () => request<any[]>("/feedbacks"),
  createFeedback: (data: any) =>
    request<any>("/feedbacks", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // WhatsApp Business Platform Cloud API
  getWhatsAppStatus: () => request<any>("/whatsapp/status"),
  configureWhatsApp: (data: {
    phoneNumberId: string;
    wabaId?: string;
    accessToken: string;
    displayNumber?: string;
    verifiedName?: string;
  }) =>
    request<any>("/whatsapp/configure", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  testWhatsAppConnection: (data?: any) =>
    request<any>("/whatsapp/test-connection", {
      method: "POST",
      body: JSON.stringify(data || {}),
    }),
  embeddedSignupWhatsApp: (data: any) =>
    request<any>("/whatsapp/embedded-signup", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  disconnectWhatsApp: () =>
    request<any>("/whatsapp/disconnect", {
      method: "POST",
      body: JSON.stringify({}),
    }),
  getWhatsAppMessages: () => request<any>("/whatsapp/messages"),
  sendWhatsAppBill: (data: any) =>
    request<any>("/whatsapp/send-bill", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  sendWhatsAppReminder: (data: any) =>
    request<any>("/whatsapp/send-reminder", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  sendWhatsAppCampaign: (data: any) =>
    request<any>("/whatsapp/send-campaign", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  topUpWallet: (customerId: string, amount: number) =>
    request<any>(`/customers/${customerId}/wallet`, {
      method: "POST",
      body: JSON.stringify({ amount }),
    }),
  request,

  // Subscription & Combined Web + App Packages (Razorpay Platform Billing)
  getSubscriptionPlans: () => request<any>("/subscription/plans"),
  getSubscriptionStatus: () => request<any>("/subscription/status"),
  createSubscriptionOrder: (plan: string, billingCycle: "monthly" | "annual" = "monthly") =>
    request<any>("/subscription/create-order", {
      method: "POST",
      body: JSON.stringify({ plan, billingCycle }),
    }),
  verifySubscriptionPayment: (data: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    plan: string;
    billingCycle?: "monthly" | "annual";
  }) =>
    request<any>("/subscription/verify-payment", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  upgradeSubscription: (plan: string) =>
    request<any>("/subscription/upgrade", {
      method: "POST",
      body: JSON.stringify({ plan }),
    }),

  // Dynamic Payments (Cash & UPI Direct-to-Salon)
  getPaymentSettings: () => request<any>("/payments/settings"),
  updatePaymentSettings: (data: {
    cashEnabled?: boolean;
    upiEnabled?: boolean;
    upiId?: string;
    upiPayeeName?: string;
    paymentInstructions?: string;
    bankAccountName?: string;
    bankAccountNumber?: string;
    bankIfsc?: string;
    bankName?: string;
  }) =>
    request<any>("/payments/settings", {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  generateUpiQr: (data: {
    amount?: number;
    invoiceNumber?: string;
    invoiceId?: string;
  }) =>
    request<any>("/payments/generate-upi-qr", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  createAutoVerifyQr: (data: { amount: number; invoiceNumber: string }) =>
    request<any>("/payments/create-auto-verify-qr", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  pollPaymentStatus: (referenceId: string, invoiceId?: string) =>
    request<any>(
      `/payments/poll-status/${encodeURIComponent(referenceId)}${
        invoiceId ? `?invoice_id=${encodeURIComponent(invoiceId)}` : ""
      }`
    ),
  confirmPayment: (
    invoiceId: string,
    data: {
      paymentMethod: "CASH" | "UPI" | string;
      amountReceived?: number;
      explicitVerification?: boolean;
      bankReference?: string;
      notes?: string;
    }
  ) =>
    request<any>(`/invoices/${invoiceId}/payments/confirm`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getInvoicePayments: (invoiceId: string) =>
    request<any[]>(`/invoices/${invoiceId}/payments`),

  // Cash Register Shift Management (Front Desk)
  getCurrentShift: (options?: { signal?: AbortSignal; branchId?: string }) =>
    request<any>(
      options?.branchId
        ? `/register/current?branch_id=${encodeURIComponent(options.branchId)}`
        : "/register/current",
      options?.signal ? { signal: options.signal } : {}
    ),
  openRegisterShift: (data: { openingFloat?: number; notes?: string; branchId?: string }) =>
    request<any>("/register/open", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  closeRegisterShift: (data: { countedCash: number; notes?: string; branchId?: string }) =>
    request<any>("/register/close", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // Reports Summary
  getReportsSummary: (range: string = "month", branchId?: string) =>
    request<any>(
      `/reports/summary?range=${encodeURIComponent(range)}${
        branchId ? `&branch_id=${encodeURIComponent(branchId)}` : ""
      }`
    ),

  // Public Booking & Feedback (Unauthenticated)
  getPublicSalons: () => request<{ salons: any[] }>("/public/salons"),
  spinPublicGiftWheel: (salonSlug: string, audience: "men" | "women") =>
    request<{
      success: boolean;
      index: number;
      offer: {
        slotId: string;
        audience: "men" | "women";
        code: string;
        title: string;
        conditionText: string;
        claimedAt: string;
        expiresAt: string;
      };
    }>(`/public/salons/${encodeURIComponent(salonSlug)}/coupons/spin`, {
      method: "POST",
      body: JSON.stringify({ audience }),
    }),
  claimPublicCoupon: (
    salonSlug: string,
    payload: { customerName?: string; customerPhone: string; offer: Record<string, any> }
  ) =>
    request<{ success: boolean; coupon: any }>(
      `/public/salons/${encodeURIComponent(salonSlug)}/coupons/claim`,
      { method: "POST", body: JSON.stringify(payload) }
    ),
  lookupPublicCoupons: (salonSlug: string, phone: string) =>
    request<{
      coupons: any[];
      activeCoupons: any[];
      expiredCoupons: any[];
      redeemedCoupons: any[];
    }>(`/public/salons/${encodeURIComponent(salonSlug)}/coupons?phone=${encodeURIComponent(phone)}`),
  getCustomerCoupons: (customerId: string) =>
    request<{
      coupons: any[];
      activeCoupons: any[];
      expiredCoupons: any[];
      redeemedCoupons: any[];
    }>(`/customers/${encodeURIComponent(customerId)}/coupons`),
  redeemCustomerCoupon: (customerId: string, couponId: string) =>
    request<{ success: boolean; coupon: any }>(
      `/customers/${encodeURIComponent(customerId)}/coupons/${encodeURIComponent(couponId)}/redeem`,
      { method: "POST" }
    ),
  deleteCustomerCoupon: (customerId: string, couponId: string) =>
    request<{ success: boolean; deletedId: string }>(
      `/customers/${encodeURIComponent(customerId)}/coupons/${encodeURIComponent(couponId)}`,
      { method: "DELETE" }
    ),
  getPublicSalon: (salonSlug: string, date?: string, branchId?: string) => {
    const qs = new URLSearchParams();
    if (date) qs.set("date", date);
    if (branchId) qs.set("branch_id", branchId);
    const queryStr = qs.toString();
    return request<{
      salon: any;
      branches?: any[];
      selectedBranchId?: string | null;
      services: any[];
      staff: any[];
      bookedSlots: any[];
    }>(`/public/salons/${encodeURIComponent(salonSlug)}${queryStr ? `?${queryStr}` : ""}`);
  },
  createPublicBooking: (salonSlug: string, data: any) =>
    request<{ success: boolean; bookingCode: string; appointment: any; salon: any }>(
      `/public/salons/${encodeURIComponent(salonSlug)}/book`,
      {
        method: "POST",
        body: JSON.stringify(data),
      }
    ),
  submitPublicFeedback: (salonSlug: string, data: any) =>
    request<{ success: boolean; feedback: any }>(
      `/public/salons/${encodeURIComponent(salonSlug)}/feedback`,
      {
        method: "POST",
        body: JSON.stringify(data),
      }
    ),
  submitPublicConsultation: (salonSlug: string, data: any) =>
    request<{ success: boolean; consultationCode: string; appointment: any; salon: any }>(
      `/public/salons/${encodeURIComponent(salonSlug)}/consultation`,
      {
        method: "POST",
        body: JSON.stringify(data),
      }
    ),
  getStyleStudioCatalog: (salonSlug: string) =>
    request<{
      enabled: boolean;
      tryOnAvailable: boolean;
      provider: string | null;
      maxTryonsPerSession: number;
      maxImageBytes: number;
      providerRetentionDisclosure: string;
      categories: string[];
      styles: any[];
    }>(`/public/salons/${encodeURIComponent(salonSlug)}/style-studio/catalog`),
  createStyleStudioSession: (salonSlug: string, data: { consent_accepted: boolean }) =>
    request<{
      session_token: string;
      expires_in_seconds: number;
      max_tryons_per_session: number;
      retention_notice: string;
    }>(`/public/salons/${encodeURIComponent(salonSlug)}/style-studio/session`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getStyleStudioRecommendations: (salonSlug: string, data: any) =>
    request<{
      estimated_face_shape: string;
      face_shape_is_estimate: boolean;
      recommendations: any[];
      total_matches: number;
      disclaimer: string;
    }>(`/public/salons/${encodeURIComponent(salonSlug)}/style-studio/recommendations`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  submitStyleStudioTryOn: (salonSlug: string, data: any, sessionToken: string) =>
    request<{
      job_id: string;
      status: string;
      haircut_id: string;
      haircut_name: string;
      hair_color?: string | null;
      disclaimer: string;
      retention_notice: string;
    }>(`/public/salons/${encodeURIComponent(salonSlug)}/style-studio/try-on`, {
      method: "POST",
      headers: sessionToken ? { "X-Style-Studio-Session": sessionToken } : undefined,
      body: JSON.stringify(data),
    }),
  getStyleStudioTryOnStatus: (salonSlug: string, jobId: string, sessionToken: string, signal?: AbortSignal) =>
    request<{
      job_id: string;
      status: string;
      haircut_id?: string;
      haircut_name?: string;
      result_image_url?: string | null;
      error_message?: string | null;
      disclaimer: string;
    }>(`/public/salons/${encodeURIComponent(salonSlug)}/style-studio/try-on/${encodeURIComponent(jobId)}`, {
      headers: sessionToken ? { "X-Style-Studio-Session": sessionToken } : undefined,
      signal,
    }),

  // Master Admin (MASTER_ADMIN Role Only)
  adminGetSalons: () => request<{ salons: any[] }>("/admin/salons"),
  adminMarkSalonPaid: (salonId: string, plan?: string) =>
    request<any>(`/admin/salons/${encodeURIComponent(salonId)}/mark-paid`, {
      method: "POST",
      body: JSON.stringify({ plan }),
    }),
  adminSetSalonEntitlements: (
    salonId: string,
    data: { plan?: string; addons?: string[]; featureOverrides?: Record<string, boolean> }
  ) =>
    request<any>(`/admin/salons/${encodeURIComponent(salonId)}/set-entitlements`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  adminSetSalonStatus: (
    salonId: string,
    data: { status: "active" | "trial" | "expired" | "suspended"; plan?: string; trialDays?: number }
  ) =>
    request<any>(`/admin/salons/${encodeURIComponent(salonId)}/set-status`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // S2 AI Intelligence & Assistant
  getAiInsightsOverview: (branchId?: string) =>
    request<any>(
      branchId ? `/ai/insights/overview?branchId=${encodeURIComponent(branchId)}` : "/ai/insights/overview"
    ),
  getAiCustomerOverview: (branchId?: string) =>
    request<any>(
      branchId ? `/ai/customers/overview?branchId=${encodeURIComponent(branchId)}` : "/ai/customers/overview"
    ),
  getAiAppointmentsOverview: (branchId?: string) =>
    request<any>(
      branchId ? `/ai/appointments/overview?branchId=${encodeURIComponent(branchId)}` : "/ai/appointments/overview"
    ),
  getAiInventoryOverview: (branchId?: string) =>
    request<any>(
      branchId ? `/ai/inventory/overview?branchId=${encodeURIComponent(branchId)}` : "/ai/inventory/overview"
    ),
  postAiAssistantChat: (message: string, conversationId?: string, branchId?: string) =>
    request<any>("/ai/assistant/chat", {
      method: "POST",
      body: JSON.stringify({ message, conversationId, ...(branchId ? { branchId } : {}) }),
    }),
};

