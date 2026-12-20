"use client";

import React, { useState, useMemo } from "react";
import { useRuvexi } from "@/lib/ruvexi-context";
import { RuvexiApi } from "@/lib/api-client";
import { filterByBranch, isUserBranchLocked, resolveActiveBranchId } from "@/lib/branch-scope";
import { normalizeBillingMode, normalizeRole } from "@/lib/role-permissions";
import { InvoiceItem, Invoice } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { findCustomerByPhone } from "@/lib/phone-utils";
import { InvoiceModal } from "./invoice-modal";
import { EditInvoiceModal } from "./pos/edit-invoice-modal";
import { ClientFormulaModal } from "./client-formula-modal";
import {
  CreditCard,
  QrCode,
  Banknote,
  Split,
  Plus,
  Minus,
  Trash2,
  Search,
  Sparkles,
  ShoppingBag,
  Scissors,
  CheckCircle2,
  Tag,
  Receipt,
  User,
  Phone,
  Clock,
  Printer,
  ChevronRight,
  ShieldCheck,
  Percent,
  Crown,
  Zap,
  X,
  Copy,
  Check,
  ExternalLink,
  AlertCircle,
  Wallet,
  Maximize2,
  Edit3,
  MapPin,
  Navigation,
  LogOut,
  Award,
} from "lucide-react";
import QRCode from "qrcode";
import { playPaymentAlertSound } from "@/lib/audio-alerts";

export function PosView({ activeBranch }: { activeBranch?: string } = {}) {
  const {
    salon,
    user,
    staff: rawStaff,
    services,
    inventory,
    customers: rawCustomers,
    invoices,
    activeMemberships,
    loyaltyConfig,
    createInvoice,
    updateInvoiceLocally,
    showToast,
    refreshWorkspace,
  } = useRuvexi();

  const [branches, setBranches] = useState<any[]>([]);
  React.useEffect(() => {
    RuvexiApi.getBranches()
      .then((list: any[]) => {
        if (Array.isArray(list)) setBranches(list);
      })
      .catch(() => {});
  }, []);

  const isUserLocked = isUserBranchLocked(user);
  const filterId = React.useMemo(
    () => resolveActiveBranchId(branches, user, activeBranch, salon.branch),
    [branches, user, activeBranch, salon.branch]
  );
  const resolvedBranch = React.useMemo(() => {
    if (!filterId || branches.length === 0) return null;
    return branches.find((b) => b.id === filterId) || null;
  }, [branches, filterId]);

  const staff = React.useMemo(
    () => filterByBranch(rawStaff, filterId, branches.length, isUserLocked),
    [rawStaff, filterId, branches.length, isUserLocked]
  );
  const isStaffSelfOnly = normalizeRole(user?.role) === "SALON_STAFF";
  const effectiveBillingMode = normalizeBillingMode(
    resolvedBranch?.effectiveBillingMode ||
      resolvedBranch?.billingMode ||
      (user as any)?.effectiveBillingMode ||
      (salon as any)?.effectiveBillingMode ||
      (salon as any)?.billingMode
  );
  const selfBillingBlocked = isStaffSelfOnly && effectiveBillingMode !== "staff_self_billing";
  const [geoStatus, setGeoStatus] = useState<any | null>(null);
  const [geoBusy, setGeoBusy] = useState<boolean>(false);
  const [geoCoords, setGeoCoords] = useState<{ latitude: number; longitude: number; accuracyMeters?: number } | null>(null);
  const [geoMsg, setGeoMsg] = useState<string>("");

  const readBrowserGps = () =>
    new Promise<{ latitude: number; longitude: number; accuracyMeters?: number }>((resolve, reject) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        reject(new Error("Location access is unavailable in this browser."));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracyMeters: pos.coords.accuracy,
          }),
        (err) => reject(new Error(err.message || "Please enable GPS location.")),
        { enableHighAccuracy: true, timeout: 12000 }
      );
    });

  const syncStaffLocation = React.useCallback(async (withGps: boolean) => {
    if (!isStaffSelfOnly) return;
    try {
      const statusRes = await RuvexiApi.getMyGeofenceStatus();
      setGeoStatus(statusRes);
      if (withGps && statusRes?.geofence?.active && statusRes?.isClockedIn) {
        const coords = await readBrowserGps();
        setGeoCoords(coords);
        const pingRes = await RuvexiApi.staffLocationPing(coords);
        setGeoStatus((prev: any) => ({ ...(prev || {}), ...pingRes }));
      }
    } catch {
      // ignore transient network errors
    }
  }, [isStaffSelfOnly]);

  React.useEffect(() => {
    if (!isStaffSelfOnly) return;
    syncStaffLocation(true);
    const timer = setInterval(() => syncStaffLocation(true), 45000);
    return () => clearInterval(timer);
  }, [isStaffSelfOnly, syncStaffLocation]);

  const handleStaffCheckInOut = async () => {
    setGeoBusy(true);
    setGeoMsg("");
    try {
      const coords = await readBrowserGps().catch(() => null);
      if (coords) setGeoCoords(coords);
      if (geoStatus?.isClockedIn) {
        const res = await RuvexiApi.staffCheckOut(coords || undefined);
        setGeoStatus((prev: any) => ({ ...(prev || {}), ...res }));
        setGeoMsg("Checked out successfully.");
      } else {
        const res = await RuvexiApi.staffCheckIn(coords || undefined);
        setGeoStatus((prev: any) => ({ ...(prev || {}), ...res }));
        setGeoMsg("Checked in inside salon radius.");
      }
    } catch (err: any) {
      setGeoMsg(err?.message || "Location verification failed.");
    } finally {
      setGeoBusy(false);
    }
  };

  const geofenceBillingBlocked =
    isStaffSelfOnly && Boolean(geoStatus?.geofence?.active) && geoStatus?.canBillNow === false;
  const linkedSelfStaff = React.useMemo(() => {
    if (!isStaffSelfOnly) return null;
    return (
      staff.find((s) => s.id === (user as any)?.staffId) ||
      staff.find((s) => s.email && user?.email && s.email.toLowerCase() === user.email.toLowerCase()) ||
      staff[0] ||
      null
    );
  }, [isStaffSelfOnly, staff, user]);
  const customers = React.useMemo(
    () => filterByBranch(rawCustomers, filterId, branches.length, isUserLocked),
    [rawCustomers, filterId, branches.length, isUserLocked]
  );
  const branchScopedInvoices = React.useMemo(() => {
    return filterByBranch(invoices, filterId, branches.length, isUserLocked);
  }, [invoices, filterId, branches.length, isUserLocked]);

  // Selected tab: "terminal" or "history"
  const [activeSubTab, setActiveSubTab] = useState<"terminal" | "history">("terminal");

  React.useEffect(() => {
    try {
      const requestedSubTab = sessionStorage.getItem("Ruvexi_pos_subtab");
      if (requestedSubTab === "history") {
        sessionStorage.removeItem("Ruvexi_pos_subtab");
        setActiveSubTab("history");
        refreshWorkspace();
      }
    } catch {}
  }, [refreshWorkspace]);

  // Cart state
  const [cart, setCart] = useState<InvoiceItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(customers[0]?.id || "");
  const [customCustomerName, setCustomCustomerName] = useState<string>("");
  const [customCustomerPhone, setCustomCustomerPhone] = useState<string>("");
  const [isWalkIn, setIsWalkIn] = useState<boolean>(false);

  // Filter & Search
  const [catalogSearch, setCatalogSearch] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [itemTypeTab, setItemTypeTab] = useState<"services" | "retail">("services");

  // Dynamic Categories from Services Catalog
  const availableCategories = useMemo<string[]>(() => {
    const defaultOrder = [
      "All",
      "Waxing",
      "Hair",
      "Beard & Grooming",
      "Hair Colour",
      "Nails",
      "Skin & Spa",
      "Threading",
      "Hair Spa",
      "Massage",
      "Facial",
    ];
    const srvCats = Array.from(new Set(services.map((s) => s.category).filter(Boolean))) as string[];
    const extra = srvCats.filter((c: string) => !defaultOrder.includes(c));
    return [...defaultOrder.filter((c: string) => c === "All" || srvCats.includes(c)), ...extra];
  }, [services]);

  // Payment, Tip & Discount
  const [discountCode, setDiscountCode] = useState<string>("");
  const [discountMode, setDiscountMode] = useState<"percent" | "amount">("percent");
  const [discountInput, setDiscountInput] = useState<string>("");
  const [appliedDiscount, setAppliedDiscount] = useState<number>(0);
  const [discountMessage, setDiscountMessage] = useState<string>("");
  // Payment & Dynamic Checkout States
  const branchUpiId = (resolvedBranch?.upiId || "").trim();
  const effectiveUpiId = branchUpiId || (salon.upiId || "").trim();
  const effectivePayeeName =
    (branchUpiId ? resolvedBranch?.upiPayeeName : null) ||
    salon.paymentSettings?.upiPayeeName ||
    salon.name;

  const isCashAvailable = salon.paymentSettings?.cashEnabled ?? (salon as any).cashEnabled ?? true;
  const isUpiConfigured = Boolean(effectiveUpiId);
  const isUpiAvailable = Boolean(
    isUpiConfigured &&
      (branchUpiId ? true : (salon.paymentSettings?.upiEnabled ?? (salon as any).upiEnabled ?? false))
  );

  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "UPI" | "SPLIT" | "PENDING">(isUpiAvailable ? "UPI" : "CASH");
  const [cashTendered, setCashTendered] = useState<number>(0);
  const [splitCashAmount, setSplitCashAmount] = useState<number>(0);
  const [splitUpiAmount, setSplitUpiAmount] = useState<number>(0);
  const [splitUpiConfirmed, setSplitUpiConfirmed] = useState<boolean>(false);
  const [pendingReason, setPendingReason] = useState<string>("");
  const [upiQrDataUrl, setUpiQrDataUrl] = useState<string>("");
  const [upiIntentUri, setUpiIntentUri] = useState<string>("");
  const [copiedUpi, setCopiedUpi] = useState<boolean>(false);
  const [showQrPopup, setShowQrPopup] = useState<boolean>(false);
  const [upiConfirmedByStaff, setUpiConfirmedByStaff] = useState<boolean>(false);
  const [manualUtr, setManualUtr] = useState<string>("");
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const [tipMode, setTipMode] = useState<"percent" | "amount">("percent");
  const [tipInput, setTipInput] = useState<string>("");
  const [tipAmount, setTipAmount] = useState<number>(0);
  const [redeemLoyalty, setRedeemLoyalty] = useState<boolean>(false);
  const [customerLookupQuery, setCustomerLookupQuery] = useState<string>("");
  const [showFormulaModal, setShowFormulaModal] = useState<boolean>(false);

  // Active view / edit modal for completed or pending invoice
  const [activeInvoice, setActiveInvoice] = useState<any>(null);
  const [editingLedgerInvoice, setEditingLedgerInvoice] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const normalizedPosRole = normalizeRole(user?.role);
  const isPosManager = normalizedPosRole === "SALON_MANAGER";

  const filteredPosCustomers = useMemo(() => {
    const q = customerLookupQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) => {
      const cardNo = String((c as any).loyaltyCardNumber || "").toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        String(c.phone || "").toLowerCase().includes(q) ||
        cardNo.includes(q)
      );
    });
  }, [customers, customerLookupQuery]);

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);
  const selectedCustomerMembership = useMemo(() => {
    if (!selectedCustomer || isWalkIn) return null;
    return (
      (activeMemberships || []).find(
        (m: any) =>
          m.customerId === selectedCustomer.id &&
          String(m.status || "active").toLowerCase() === "active"
      ) || null
    );
  }, [activeMemberships, selectedCustomer, isWalkIn]);

  // Calculations
  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const membershipDiscountPercent =
    !isWalkIn && appliedDiscount === 0 && selectedCustomerMembership
      ? Number(selectedCustomerMembership.discountPercent || 0)
      : 0;
  const membershipDiscountAmount =
    membershipDiscountPercent > 0
      ? Math.round(((subtotal * membershipDiscountPercent) / 100) * 100) / 100
      : 0;
  const taxableAfterBaseDiscount = Math.max(0, subtotal - appliedDiscount - membershipDiscountAmount);

  const loyaltyEnabled = loyaltyConfig?.isEnabled ?? true;
  const pointValueInr = Number(loyaltyConfig?.pointValueInr ?? 1) > 0 ? Number(loyaltyConfig?.pointValueInr ?? 1) : 1;
  const minRedeemPoints = Math.max(1, Number(loyaltyConfig?.minRedeemPoints ?? 100));
  const maxRedeemPercent = Math.min(100, Math.max(0, Number(loyaltyConfig?.maxRedeemPercent ?? 50)));
  const maxRedeemInr = Math.min(
    taxableAfterBaseDiscount,
    Math.round(((taxableAfterBaseDiscount * maxRedeemPercent) / 100) * 100) / 100
  );
  const maxRedeemablePoints =
    loyaltyEnabled &&
    !isWalkIn &&
    selectedCustomer &&
    Number(selectedCustomer.loyaltyPoints || 0) >= minRedeemPoints
      ? Math.min(Number(selectedCustomer.loyaltyPoints || 0), Math.floor(maxRedeemInr / pointValueInr))
      : 0;
  const redeemedPointsCount = redeemLoyalty ? maxRedeemablePoints : 0;
  const loyaltyDiscount = Math.round(redeemedPointsCount * pointValueInr * 100) / 100;
  const totalDiscount = appliedDiscount + membershipDiscountAmount + loyaltyDiscount;
  const gstAmount = 0; // Tax removed - clean billing without GST
  const grandTotal = Math.max(0, subtotal - totalDiscount + tipAmount);

  // Sync default customer once context hydrates
  React.useEffect(() => {
    if (!selectedCustomerId && !isWalkIn && customers.length > 0) {
      setSelectedCustomerId(customers[0].id);
    }
  }, [customers, selectedCustomerId, isWalkIn]);

  // Consume optional prefill from Calendar / Customer CRM
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = sessionStorage.getItem("Ruvexi_pos_prefill");
      if (!raw) return;
      sessionStorage.removeItem("Ruvexi_pos_prefill");
      const parsed = JSON.parse(raw) as {
        customerName?: string;
        serviceName?: string;
        staffName?: string;
      };
      if (parsed.customerName) {
        const foundCust = customers.find(
          (c) => c.name.toLowerCase() === parsed.customerName?.toLowerCase()
        );
        if (foundCust) {
          setIsWalkIn(false);
          setSelectedCustomerId(foundCust.id);
        } else {
          setIsWalkIn(true);
          setCustomCustomerName(parsed.customerName);
        }
      }
      if (parsed.serviceName) {
        const matchedSrv = services.find((s) =>
          parsed.serviceName!.toLowerCase().includes(s.name.toLowerCase())
        );
        const matchedStaff = staff.find(
          (st) => st.name.toLowerCase() === (parsed.staffName || "").toLowerCase()
        );
        if (matchedSrv) {
          setCart([
            {
              id: matchedSrv.id,
              name: matchedSrv.name,
              price: matchedSrv.price,
              quantity: 1,
              type: "service",
              staffId: matchedStaff?.id || staff[0]?.id,
              staffName: matchedStaff?.name || parsed.staffName || staff[0]?.name,
            },
          ]);
        }
      }
    } catch {}
  }, [customers, services, staff]);

  // Sync selected method if one is disabled
  React.useEffect(() => {
    if (!isUpiAvailable && paymentMethod === "UPI") {
      setPaymentMethod("CASH");
    }
  }, [isUpiAvailable, paymentMethod]);

  // Set default cash tendered to grandTotal when cart changes
  React.useEffect(() => {
    if (grandTotal > 0 && (cashTendered === 0 || cashTendered < grandTotal)) {
      setCashTendered(grandTotal);
    }
  }, [grandTotal]);

  // Generate dynamic UPI intent & QR Code
  React.useEffect(() => {
    if (isUpiAvailable && effectiveUpiId && grandTotal > 0) {
      const vpa = effectiveUpiId;
      const payeeName = effectivePayeeName;
      const invoiceRef = `RVX-INV-${Date.now().toString().slice(-6)}`;
      const intent = `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(payeeName)}&am=${grandTotal.toFixed(2)}&cu=INR&tn=${encodeURIComponent(invoiceRef)}`;
      setUpiIntentUri(intent);
      QRCode.toDataURL(intent, {
        width: 240,
        margin: 1,
        color: { dark: "#000000", light: "#FFFFFF" }
      })
        .then(setUpiQrDataUrl)
        .catch(() => setUpiQrDataUrl(""));
    } else {
      setUpiIntentUri("");
      setUpiQrDataUrl("");
    }
  }, [isUpiAvailable, effectiveUpiId, effectivePayeeName, grandTotal]);

  // Custom Item Modal
  const [showCustomItemModal, setShowCustomItemModal] = useState<boolean>(false);
  const [customItemName, setCustomItemName] = useState<string>("");
  const [customItemPrice, setCustomItemPrice] = useState<number>(500);
  const [customItemType, setCustomItemType] = useState<"service" | "product">("service");
  const [customItemStaffId, setCustomItemStaffId] = useState<string>("");

  // Cart Operations
  const addToCart = (
    item: { id: string; name: string; price: number; type: "service" | "product" },
    preferredStaffId?: string
  ) => {
    const defaultStaff = linkedSelfStaff || staff.find((s) => s.status === "clocked_in") || staff[0];
    const staffId = isStaffSelfOnly && linkedSelfStaff ? linkedSelfStaff.id : (preferredStaffId || defaultStaff?.id || "staff_house");
    const staffName = isStaffSelfOnly && linkedSelfStaff
      ? linkedSelfStaff.name
      : (staff.find((s) => s.id === staffId)?.name || "House");

    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id && i.staffId === staffId);
      if (existing) {
        return prev.map((i) =>
          i.id === item.id && i.staffId === staffId ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          id: item.id,
          name: item.name,
          type: item.type,
          price: item.price,
          quantity: 1,
          staffId,
          staffName,
        },
      ];
    });
  };

  const handleAddCustomItem = () => {
    if (!customItemName.trim()) {
      alert("Please enter a custom charge name or service description.");
      return;
    }
    const defaultStaff = linkedSelfStaff || staff.find((s) => s.id === customItemStaffId) || staff.find((s) => s.status === "clocked_in") || staff[0];
    const sId = isStaffSelfOnly && linkedSelfStaff ? linkedSelfStaff.id : (defaultStaff?.id || "staff_house");
    const sName = isStaffSelfOnly && linkedSelfStaff ? linkedSelfStaff.name : (defaultStaff?.name || "House");

    const customId = `custom_${Date.now()}`;
    setCart((prev) => [
      ...prev,
      {
        id: customId,
        name: customItemName.trim(),
        type: customItemType,
        price: Number(customItemPrice) || 0,
        quantity: 1,
        staffId: sId,
        staffName: sName,
      },
    ]);

    setCustomItemName("");
    setCustomItemPrice(500);
    setShowCustomItemModal(false);
  };

  const updateQuantity = (index: number, delta: number) => {
    setCart((prev) => {
      return prev
        .map((item, idx) => {
          if (idx !== index) return item;
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        })
        .filter(Boolean) as InvoiceItem[];
    });
  };

  const updateItemStaff = (index: number, newStaffId: string) => {
    if (isStaffSelfOnly) return;
    const sName = staff.find((s) => s.id === newStaffId)?.name || "House";
    setCart((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const extras = Array.isArray((item as any).staffList)
          ? (item as any).staffList.filter((st: any) => st.staffId !== item.staffId && st.staffId !== newStaffId)
          : [];
        const updatedList = [{ staffId: newStaffId, staffName: sName }, ...extras];
        return {
          ...item,
          staffId: newStaffId,
          staffName: updatedList.map((st) => st.staffName).join(", "),
          staffList: updatedList,
        };
      })
    );
  };

  const addExtraStylistToItem = (index: number, extraStaffId: string) => {
    if (!extraStaffId) return;
    const found = staff.find((s) => s.id === extraStaffId);
    if (!found) return;
    setCart((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const existingList: Array<{ staffId: string; staffName: string }> =
          Array.isArray((item as any).staffList) && (item as any).staffList.length > 0
            ? (item as any).staffList
            : [{ staffId: item.staffId || "staff_house", staffName: item.staffName || "House" }];
        if (existingList.some((st) => st.staffId === extraStaffId)) return item;
        const updatedList = [...existingList, { staffId: found.id, staffName: found.name }];
        return {
          ...item,
          staffName: updatedList.map((st) => st.staffName).join(", "),
          staffList: updatedList,
        };
      })
    );
  };

  const removeExtraStylistFromItem = (index: number, removeStaffId: string) => {
    setCart((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const existingList: Array<{ staffId: string; staffName: string }> = Array.isArray((item as any).staffList)
          ? (item as any).staffList
          : [];
        const updatedList = existingList.filter((st) => st.staffId !== removeStaffId);
        const primary = updatedList[0] || { staffId: item.staffId || "staff_house", staffName: "House" };
        return {
          ...item,
          staffId: primary.staffId,
          staffName: updatedList.length > 0 ? updatedList.map((st) => st.staffName).join(", ") : primary.staffName,
          staffList: updatedList,
        };
      })
    );
  };

  const removeItem = (index: number) => {
    setCart((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Recalculate custom discount dynamically when cart subtotal or discount inputs change
  React.useEffect(() => {
    const raw = parseFloat(discountInput);
    if (!discountInput.trim() || Number.isNaN(raw) || raw <= 0 || subtotal <= 0) {
      setAppliedDiscount(0);
      setDiscountCode("");
      setDiscountMessage("");
      return;
    }
    if (discountMode === "percent") {
      const pct = Math.min(100, Math.max(0, raw));
      const disc = Math.min(subtotal, Math.round((subtotal * pct) / 100));
      setAppliedDiscount(disc);
      setDiscountCode(`${pct}% Off`);
      setDiscountMessage(`✓ ${pct}% custom discount applied (-${formatCurrency(disc)})`);
    } else {
      const amt = Math.min(subtotal, Math.round(raw));
      setAppliedDiscount(amt);
      setDiscountCode("Custom ₹");
      setDiscountMessage(`✓ ${formatCurrency(amt)} custom discount applied`);
    }
  }, [subtotal, discountMode, discountInput]);

  // Recalculate custom tip dynamically when cart subtotal or tip inputs change
  React.useEffect(() => {
    const raw = parseFloat(tipInput);
    if (!tipInput.trim() || Number.isNaN(raw) || raw <= 0 || subtotal <= 0) {
      setTipAmount(0);
      return;
    }
    if (tipMode === "percent") {
      const pct = Math.min(100, Math.max(0, raw));
      setTipAmount(Math.round((subtotal * pct) / 100));
    } else {
      setTipAmount(Math.round(raw));
    }
  }, [subtotal, tipMode, tipInput]);

  const handleCheckout = (asPending: boolean = false) => {
    setCheckoutError(null);
    if (selfBillingBlocked) {
      setCheckoutError("Staff self-billing is disabled at this branch. Front Desk Receptionist handles checkout.");
      return;
    }
    if (geofenceBillingBlocked) {
      setCheckoutError(geoStatus?.presenceReason || "Check in inside the 100m salon radius to bill.");
      return;
    }
    if (cart.length === 0) {
      setCheckoutError("Cart is empty! Please select at least one service or retail product.");
      return;
    }

    if (paymentMethod === "CASH") {
      if (cashTendered < grandTotal) {
        setCheckoutError(`Insufficient cash received. Final payable amount is ${formatCurrency(grandTotal)}, but only ${formatCurrency(cashTendered)} was entered. Change cannot be negative.`);
        return;
      }
      finalizeCheckout("CASH", {
        amountReceived: cashTendered,
        changeGiven: Math.max(0, cashTendered - grandTotal),
        status: "paid",
      });
    } else if (paymentMethod === "UPI") {
      if (asPending) {
        finalizeCheckout("UPI", {
          status: "pending",
          transactionReference: manualUtr.trim() || undefined,
        });
        return;
      }

      if (!upiConfirmedByStaff) {
        setCheckoutError("Payment verification required: Please check the counter UPI app/SMS notification to verify receipt of funds, then check the confirmation box below.");
        return;
      }

      const trimmedUtr = manualUtr.trim();
      if (trimmedUtr && invoices.some((inv) => (inv.paymentReference || "").toLowerCase() === trimmedUtr.toLowerCase())) {
        setCheckoutError(`Duplicate UTR / Bank Reference "${trimmedUtr}" detected! This reference has already been used on a previous invoice.`);
        return;
      }

      finalizeCheckout("UPI", {
        status: "paid",
        transactionReference: trimmedUtr || undefined,
        explicitVerification: true,
      });
    } else if (paymentMethod === "SPLIT") {
      const cashPart = Number(splitCashAmount || 0);
      const upiPart = Number(splitUpiAmount || 0);
      if (cashPart < 0 || upiPart < 0 || Math.abs(cashPart + upiPart - grandTotal) > 0.01) {
        setCheckoutError(
          `Split Cash (${formatCurrency(cashPart)}) + UPI (${formatCurrency(upiPart)}) must equal total bill ${formatCurrency(grandTotal)}.`
        );
        return;
      }
      if (upiPart > 0 && !splitUpiConfirmed) {
        setCheckoutError("Please confirm that the UPI portion has been received.");
        return;
      }
      finalizeCheckout("Split", {
        status: "paid",
        amountReceived: grandTotal,
        changeGiven: 0,
        paymentBreakdown: { cash: cashPart, upi: upiPart },
        splitDetails: { cash: cashPart, upi: upiPart },
        transactionReference: `BC-SPLIT-${Date.now().toString().slice(-6)}`,
      });
    } else if (paymentMethod === "PENDING") {
      finalizeCheckout("Pending", {
        status: "pending",
        amountReceived: 0,
        changeGiven: 0,
        notes: pendingReason.trim() || "Customer payment pending",
        transactionReference: `BC-PEND-${Date.now().toString().slice(-6)}`,
      });
    }
  };

  const finalizeCheckout = (method: "CASH" | "UPI" | "Split" | "Pending", extraDetails: any = {}) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setCheckoutError(null);

    try {
      const customerName = isWalkIn ? customCustomerName || "Walk-in Guest" : selectedCustomer?.name || "Guest";
      const customerPhone = isWalkIn ? customCustomerPhone || "" : selectedCustomer?.phone || "";

      const earnRatePct = Number(loyaltyConfig?.earnRatePercent ?? 5);
      const ptsMultiplier = Number(selectedCustomerMembership?.pointsMultiplier ?? 1);
      const pointsEarned = loyaltyEnabled
        ? Math.floor(grandTotal * (earnRatePct / 100) * ptsMultiplier)
        : 0;
      const redeemedPts = redeemedPointsCount;
      const balancePoints = Math.max(
        0,
        (selectedCustomer?.loyaltyPoints || 0) + pointsEarned - redeemedPts
      );

      const primaryCartStaff = cart.find((i) => i.staffId || i.staffName);
      const resolvedStaffId = primaryCartStaff?.staffId || staff[0]?.id || "";
      const resolvedStaffName = primaryCartStaff?.staffName || staff[0]?.name || "";

      const status = extraDetails.status || "paid";
      const amountReceived = extraDetails.amountReceived ?? (method === "CASH" ? cashTendered : grandTotal);
      const changeGiven = extraDetails.changeGiven ?? (method === "CASH" ? Math.max(0, cashTendered - grandTotal) : 0);
      const txnRef = extraDetails.transactionReference || (method === "CASH" ? `BC-CASH-${Date.now().toString().slice(-6)}` : `BC-UPI-${Date.now().toString().slice(-6)}`);

      const matchedWalkInCust = isWalkIn ? findCustomerByPhone(customers, customCustomerPhone) : undefined;
      const newInvoice = createInvoice({
        branchId: filterId || undefined,
        customerId: isWalkIn ? (matchedWalkInCust?.id || "cst_walkin") : selectedCustomer?.id,
        customerName,
        customerPhone,
        staffId: resolvedStaffId,
        staffName: resolvedStaffName,
        items: cart,
        subtotal,
        discount: appliedDiscount,
        discountAmount: appliedDiscount,
        applyMembershipDiscount: !isWalkIn && appliedDiscount === 0,
        membershipDiscountPercent: isWalkIn ? 0 : membershipDiscountPercent,
        membershipDiscountAmount: isWalkIn ? 0 : membershipDiscountAmount,
        membershipTierSnapshot:
          !isWalkIn && membershipDiscountAmount > 0
            ? selectedCustomerMembership?.planName || selectedCustomerMembership?.tierCode
            : undefined,
        loyaltyPointsRedeemed: redeemedPts,
        tipAmount,
        taxPercent: 0,
        gstAmount: 0,
        cgst: 0,
        sgst: 0,
        total: grandTotal,
        grandTotal,
        paymentMethod: method,
        status: status,
        amountReceived,
        changeGiven,
        paymentBreakdown: extraDetails.paymentBreakdown,
        splitDetails: extraDetails.splitDetails,
        paymentReference: txnRef,
        transactionReference: txnRef,
        notes: extraDetails.notes || (txnRef ? `${method} Ref: ${txnRef}` : undefined),
        loyaltyPointsEarned: pointsEarned,
        loyaltyPointsBalance: balancePoints,
        ...(isStaffSelfOnly && geoCoords ? { latitude: geoCoords.latitude, longitude: geoCoords.longitude, accuracyMeters: geoCoords.accuracyMeters } : {}),
      } as any, (savedInv) => {
        setActiveInvoice((prev: any) => (prev && prev.id === newInvoice.id ? savedInv : prev));
      });

      // Reset checkout form
      setCart([]);
      setDiscountInput("");
      setAppliedDiscount(0);
      setTipInput("");
      setTipAmount(0);
      setRedeemLoyalty(false);
      setDiscountCode("");
      setDiscountMessage("");
      setCashTendered(0);
      setSplitCashAmount(0);
      setSplitUpiAmount(0);
      setSplitUpiConfirmed(false);
      setPendingReason("");
      setUpiConfirmedByStaff(false);
      setManualUtr("");

      // Instant Receptionist Soundbox Notice
      if (status === "paid") {
        playPaymentAlertSound("success");
        showToast(`Payment of ${formatCurrency(grandTotal)} confirmed via ${method}!`, "success");
      } else {
        showToast(`Bill saved as Pending (${formatCurrency(grandTotal)} unpaid).`, "info");
      }

      // Open Printable/Viewable Invoice Modal
      setActiveInvoice(newInvoice);
    } catch (err: any) {
      playPaymentAlertSound("failure");
      setCheckoutError(err.message || "Checkout failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered Services
  const filteredServices = services.filter((s) => {
    const matchesSearch = s.name.toLowerCase().includes(catalogSearch.toLowerCase()) || s.description.toLowerCase().includes(catalogSearch.toLowerCase());
    const matchesCat = categoryFilter === "All" || s.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  // Filtered Retail Inventory
  const filteredRetailProducts = inventory
    .filter((inv) => inv.usageType === "Retail Sale" || inv.retailPrice)
    .filter((inv) => inv.name.toLowerCase().includes(catalogSearch.toLowerCase()) || (inv.brand?.toLowerCase().includes(catalogSearch.toLowerCase()) ?? false));

  return (
    <div className="space-y-6">
      {/* Staff Check-In / Geofence Presence Bar */}
      {isStaffSelfOnly && geoStatus?.linkedStaff && (
        <div
          className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
            geoStatus.isOnline
              ? "bg-emerald-500/10 border-emerald-500/30"
              : geoStatus.outOfBounds
              ? "bg-red-500/10 border-red-500/30"
              : "bg-[#FBF8F2] border-[#D9C8B3]"
          }`}
        >
          <div className="space-y-0.5">
            <p className={`text-xs font-bold flex items-center gap-1.5 ${geoStatus.isOnline ? "text-emerald-800" : geoStatus.outOfBounds ? "text-red-700" : "text-[#36251D]"}`}>
              <MapPin className="w-3.5 h-3.5" />
              {geoStatus.isOnline
                ? `Online in Salon${geoStatus.lastDistanceMeters != null ? ` (${Math.round(geoStatus.lastDistanceMeters)}m from pin)` : ""}`
                : geoStatus.outOfBounds
                ? `Offline — Out of bounds (Left at ${geoStatus.leftGeofenceLabel || "unknown"}${geoStatus.lastDistanceMeters != null ? `, ${Math.round(geoStatus.lastDistanceMeters)}m away` : ""})`
                : geoStatus.isClockedIn
                ? geoStatus.presenceReason || "Location verification required"
                : "Offline — Checked Out"}
            </p>
            <p className="text-[11px] font-mono text-[#756257]">
              {geoStatus?.geofence?.active
                ? `Allowed radius: ${geoStatus.geofence.radiusMeters || 100}m • Billing unlocks strictly inside the salon.`
                : "Salon GPS pin not set yet — check in/out is still logged for attendance."}
              {geoMsg ? ` • ${geoMsg}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {geoStatus.isClockedIn && (
              <button
                type="button"
                onClick={() => syncStaffLocation(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#36251D]/30 bg-[#FBF8F2] text-[#36251D] text-xs font-bold cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" /> Verify GPS
              </button>
            )}
            <button
              type="button"
              disabled={geoBusy}
              onClick={handleStaffCheckInOut}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50 ${
                geoStatus.isClockedIn
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : "bg-[#36251D] text-[#F2E7D5] hover:bg-[#241710]"
              }`}
            >
              {geoStatus.isClockedIn ? <LogOut className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              {geoBusy ? "Checking..." : geoStatus.isClockedIn ? "Check Out" : "Check In"}
            </button>
          </div>
        </div>
      )}

      {/* Top Header & Sub-tab Switcher */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-5 sm:p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#36251D]/10 border border-[#36251D]/30 flex items-center justify-center text-[#36251D] shadow-lg shadow-[#FACC15]/5 shrink-0">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-serif font-bold text-[#36251D] tracking-tight">
                {isStaffSelfOnly ? "Self-Billing POS" : "Point of Sale & Register"}
              </h1>
              {isStaffSelfOnly && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${selfBillingBlocked ? "bg-amber-500/15 text-amber-800 border-amber-500/30" : "bg-emerald-500/15 text-emerald-800 border-emerald-500/30"}`}>
                  {selfBillingBlocked ? "Front Desk Managed" : "Stylist Self-Billing Active"}
                </span>
              )}
            </div>
            <p className="text-xs text-[#9A8678] mt-0.5">
              Rapid multi-item counter billing • Stylist commission attribution • GST split compliance
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-[#E8D8C4] p-1.5 rounded-xl border border-[#D9C8B3]">
          <button
            onClick={() => setActiveSubTab("terminal")}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${activeSubTab === "terminal"
                ? "bg-[#36251D] text-[#F2E7D5] shadow-sm"
                : "text-[#756257] hover:text-[#36251D]"
              }`}
          >
            Counter Terminal
          </button>
          <button
            onClick={() => {
              setActiveSubTab("history");
              refreshWorkspace();
            }}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${activeSubTab === "history"
                ? "bg-[#36251D] text-[#F2E7D5] shadow-sm"
                : "text-[#756257] hover:text-[#36251D]"
              }`}
          >
            <span>Bill Ledger</span>
            <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${activeSubTab === "history" ? "bg-[#F2E7D5] text-[#36251D]" : "bg-[#E4CFB7] text-[#756257]"}`}>
              {branchScopedInvoices.length}
            </span>
          </button>
        </div>
      </div>

      {activeSubTab === "terminal" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Side: Catalog of Services & Homecare Products */}
          <div className="lg:col-span-7 space-y-4">
            {/* Catalog Filter Controls */}
            <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-4 rounded-2xl space-y-3">
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <div className="relative flex-1 w-full">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A8678]" />
                  <input
                    type="text"
                    aria-label="Search treatments or homecare products"
                    placeholder="Search treatments or homecare products (e.g. Balayage, Olaplex, HydraFacial)..."
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 text-xs bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D] transition-all font-medium"
                  />
                </div>

                <div className="flex items-center gap-1.5 w-full sm:w-auto">
                  <div className="flex items-center gap-1 bg-[#E8D8C4] p-1 rounded-xl border border-[#D9C8B3] flex-1 sm:flex-initial">
                    <button
                      onClick={() => setItemTypeTab("services")}
                      className={`flex-1 sm:flex-initial px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${itemTypeTab === "services"
                          ? "bg-[#36251D] text-[#F2E7D5] shadow-sm"
                          : "text-[#756257] hover:text-[#36251D]"
                        }`}
                    >
                      <Scissors className="w-3.5 h-3.5" /> Treatments ({services.length})
                    </button>
                    <button
                      onClick={() => setItemTypeTab("retail")}
                      className={`flex-1 sm:flex-initial px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${itemTypeTab === "retail"
                          ? "bg-[#36251D] text-[#F2E7D5] shadow-sm"
                          : "text-[#756257] hover:text-[#36251D]"
                        }`}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" /> Homecare Products ({inventory.filter((i) => i.usageType === "Retail Sale").length})
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowCustomItemModal(true)}
                    className="px-3 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 bg-[#E8D8C4] hover:bg-[#E4CFB7] text-[#36251D] border border-[#36251D]/30 shadow-xs cursor-pointer shrink-0"
                    title="Add manual custom service or homecare product add-on"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Custom</span>
                  </button>
                </div>
              </div>

              {itemTypeTab === "services" && (
                <div className="space-y-2 pt-1 border-t border-[#D9C8B3]/60">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono uppercase tracking-wider font-semibold text-[#36251D] flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-[#36251D]" />
                      Select Category
                    </span>
                    <span className="text-[#756257] text-[10px] font-mono">
                      {categoryFilter === "All" ? `${services.length} services in catalog` : `${filteredServices.length} services in ${categoryFilter}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                    {availableCategories.map((cat: string) => {
                      const count = cat === "All" ? services.length : services.filter((s) => s.category === cat).length;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategoryFilter(cat)}
                          className={`px-3 py-1.5 rounded-lg whitespace-nowrap text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${categoryFilter === cat
                              ? "bg-[#36251D] text-[#F2E7D5] shadow-sm font-extrabold"
                              : "bg-[#E8D8C4] text-[#756257] hover:text-[#36251D] border border-[#D9C8B3]"
                            }`}
                        >
                          <span>{cat}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${categoryFilter === cat ? "bg-[#F2E7D5]/20 text-[#F2E7D5]" : "bg-[#E4CFB7] text-[#9A8678]"
                              }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Catalog Grid */}
            <div className="max-h-[620px] overflow-y-auto pr-1 space-y-3">
              {itemTypeTab === "services" ? (
                <>
                  {categoryFilter !== "All" && (
                    <div className="flex items-center justify-between bg-[#E8D8C4] border border-[#D9C8B3] px-3.5 py-2 rounded-xl">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#36251D]">{categoryFilter}</span>
                        <span className="text-[11px] text-[#756257]">({filteredServices.length} services)</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCategoryFilter("All")}
                        className="text-[11px] font-mono text-[#36251D] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <span>View All Categories</span>
                      </button>
                    </div>
                  )}

                  {categoryFilter === "All" && !catalogSearch && (
                    <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-3.5 rounded-2xl space-y-2 mb-2">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-[#9A8678] flex items-center justify-between">
                        <span>Select a Category to Browse</span>
                        <span className="text-[#36251D]">{availableCategories.filter((c: string) => c !== "All").length} Categories</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                        {availableCategories
                          .filter((c: string) => c !== "All")
                          .map((cat: string) => {
                            const count = services.filter((s) => s.category === cat).length;
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setCategoryFilter(cat)}
                                className="bg-[#FFFDF9] hover:bg-[#E8D8C4] border border-[#D9C8B3] hover:border-[#36251D]/40 p-2.5 rounded-xl text-left transition-all group cursor-pointer"
                              >
                                <div className="text-xs font-bold text-[#36251D] group-hover:text-[#36251D] transition-colors truncate">
                                  {cat}
                                </div>
                                <div className="text-[10px] text-[#9A8678] font-mono mt-0.5">
                                  {count} {count === 1 ? "service" : "services"}
                                </div>
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {filteredServices.length === 0 ? (
                  <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-12 rounded-2xl text-center space-y-3">
                    <div className="w-14 h-14 rounded-full bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] flex items-center justify-center mx-auto">
                      <Scissors className="w-7 h-7" />
                    </div>
                    <h4 className="font-serif font-bold text-[#36251D] text-sm">No treatments found</h4>
                    <p className="text-xs text-[#9A8678]">
                      No salon service matches "{catalogSearch}" in {categoryFilter === "All" ? "any category" : categoryFilter}.
                    </p>
                    <button
                      onClick={() => {
                        setCatalogSearch("");
                        setCategoryFilter("All");
                      }}
                      className="px-4 py-2 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] rounded-xl text-xs font-bold transition-all shadow-sm"
                    >
                      Reset Catalog Filter
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {filteredServices.map((srv) => (
                      <div
                        key={srv.id}
                        onClick={() => addToCart({ id: srv.id, name: srv.name, price: srv.price, type: "service" })}
                        className="bg-[#E8D8C4] border border-[#D9C8B3] group p-4 rounded-xl hover:border-[#36251D]/50 hover:bg-[#E8D8C4] transition-all cursor-pointer flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded-full bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3]">
                              {srv.category}
                            </span>
                            <span className="text-xs text-[#9A8678] font-mono flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-[#9A8678]" /> {srv.durationMinutes}m
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-[#36251D] mt-2.5 group-hover:text-[#36251D] transition-colors leading-snug">
                            {srv.name}
                          </h4>
                          <p className="text-xs text-[#9A8678] mt-1 line-clamp-2 leading-relaxed">
                            {srv.description}
                          </p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-[#D9C8B3] flex items-center justify-between">
                          <span className="text-base font-extrabold text-[#36251D] font-mono">
                            {formatCurrency(srv.price)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#36251D] group-hover:translate-x-1 transition-transform">
                            <Plus className="w-3.5 h-3.5" /> Add
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                </>
              ) : filteredRetailProducts.length === 0 ? (
                <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-12 rounded-2xl text-center space-y-3">
                  <div className="w-14 h-14 rounded-full bg-[#E8D8C4] border border-[#D9C8B3] text-emerald-400 flex items-center justify-center mx-auto">
                    <ShoppingBag className="w-7 h-7" />
                  </div>
                  <h4 className="font-serif font-bold text-[#36251D] text-sm">No homecare products found</h4>
                  <p className="text-xs text-[#9A8678]">
                    No homecare products matched "{catalogSearch}".
                  </p>
                  <button
                    onClick={() => setCatalogSearch("")}
                    className="px-4 py-2 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] rounded-xl text-xs font-bold transition-all shadow-sm"
                  >
                    Clear Search
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredRetailProducts.map((prod) => (
                    <div
                      key={prod.id}
                      onClick={() => {
                        if ((prod.currentStock || 0) <= 0) {
                          showToast(`"${prod.name}" is out of stock. Restock in Salon Products first.`, "error");
                          return;
                        }
                        addToCart({
                          id: prod.id,
                          name: `${prod.name} (${prod.brand})`,
                          price: prod.retailPrice || prod.costPrice * 1.5,
                          type: "product",
                        });
                      }}
                      className={`bg-[#E8D8C4] border border-[#D9C8B3] group p-4 rounded-xl transition-all flex flex-col justify-between ${
                        (prod.currentStock || 0) <= 0
                          ? "opacity-50 cursor-not-allowed"
                          : "hover:border-emerald-500/50 hover:bg-[#E8D8C4] cursor-pointer"
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded-full bg-[#E8D8C4] text-emerald-400 border border-[#D9C8B3]">
                            {prod.brand}
                          </span>
                          <span
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${prod.currentStock <= prod.minThreshold
                                ? "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                                : "bg-[#E8D8C4] text-[#756257] border border-[#D9C8B3]"
                              }`}
                          >
                            Stock: {prod.currentStock} {prod.unit}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-[#36251D] mt-2.5 group-hover:text-emerald-400 transition-colors leading-snug">
                          {prod.name}
                        </h4>
                        <p className="text-xs text-[#9A8678] font-mono mt-1">SKU: {prod.sku}</p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#D9C8B3] flex items-center justify-between">
                        <span className="text-base font-extrabold text-[#36251D] font-mono">
                          {formatCurrency(prod.retailPrice || prod.costPrice * 1.5)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400 group-hover:translate-x-1 transition-transform">
                          <Plus className="w-3.5 h-3.5" /> Add Homecare
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Floating Mobile Cart Bar */}
          {cart.length > 0 && (
            <div className="lg:hidden fixed bottom-16 left-3 right-3 z-30 bg-[#FBF8F2] text-[#36251D] p-3 rounded-2xl shadow-2xl flex items-center justify-between border border-[#D9C8B3] animate-in slide-in-from-bottom duration-200">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-[#36251D] flex items-center justify-center font-bold text-xs text-[#F2E7D5]">
                  {cart.reduce((acc, i) => acc + i.quantity, 0)}
                </span>
                <div>
                  <span className="text-[10px] font-mono font-bold text-[#9A8678] block uppercase tracking-wider">
                    Cart Total
                  </span>
                  <span className="font-extrabold text-sm text-[#36251D] font-mono">
                    {formatCurrency(grandTotal)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  document.getElementById("pos-checkout-drawer")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="px-4 py-2 bg-[#36251D] text-[#F2E7D5] font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5"
              >
                <span>Checkout</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Right Side: Active Cart & Boutique Checkout Drawer */}
          <div id="pos-checkout-drawer" className="lg:col-span-5 space-y-4">
            <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
              {/* Customer Selector with VIP Badge */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[#36251D]" /> Client Details
                  </label>
                  <button
                    onClick={() => {
                      setIsWalkIn(!isWalkIn);
                      setRedeemLoyalty(false);
                    }}
                    className="text-xs text-[#36251D] hover:underline font-bold"
                  >
                    {isWalkIn ? "Pick Registered Client" : "+ New Walk-In Client"}
                  </button>
                </div>

                {isWalkIn ? (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Guest Name (e.g. Shalini)"
                      value={customCustomerName}
                      onChange={(e) => setCustomCustomerName(e.target.value)}
                      className="px-3.5 py-2 text-xs bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D] font-medium"
                    />
                    <input
                      type="tel"
                      placeholder="Phone (e.g. 98450...)"
                      value={customCustomerPhone}
                      onChange={(e) => setCustomCustomerPhone(e.target.value)}
                      className="px-3.5 py-2 text-xs bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D] font-medium"
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#9A8678] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={customerLookupQuery}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomerLookupQuery(val);
                          const ql = val.trim().toLowerCase();
                          if (ql) {
                            const exactCard = customers.find(
                              (c) => String((c as any).loyaltyCardNumber || "").toLowerCase() === ql
                            );
                            if (exactCard) setSelectedCustomerId(exactCard.id);
                          }
                        }}
                        placeholder="Search phone, name or RVX loyalty card..."
                        className="w-full pl-8 pr-3 py-2 text-xs bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D]"
                      />
                    </div>
                    <select
                      value={selectedCustomerId}
                      onChange={(e) => setSelectedCustomerId(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-bold"
                    >
                      {filteredPosCustomers.map((c) => (
                        <option key={c.id} value={c.id} className="bg-[#E8D8C4] text-[#36251D]">
                          {c.name} ({c.phone}) - {c.loyaltyPoints} Pts
                          {(c as any).loyaltyCardNumber ? ` • ${(c as any).loyaltyCardNumber}` : ""}
                        </option>
                      ))}
                    </select>

                    {selectedCustomer && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs bg-[#E8D8C4] p-3 rounded-xl border border-[#D9C8B3]">
                          <div>
                            <div className="flex items-center gap-1.5 font-bold text-[#36251D] flex-wrap">
                              <Crown className="w-3.5 h-3.5 text-[#36251D] fill-[#FACC15]" />
                              <span>{selectedCustomer.vipTier || "VIP Tier Member"}</span>
                              {(selectedCustomer as any).loyaltyCardNumber && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#36251D]/10 text-[#36251D]">
                                  {(selectedCustomer as any).loyaltyCardNumber}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-[#9A8678] font-mono">
                              Total Spent: <b className="text-[#36251D]">{formatCurrency(selectedCustomer.totalSpent)}</b> • Visits: <b className="text-[#36251D]">{selectedCustomer.visitsCount}</b>
                            </span>
                            {selectedCustomerMembership && (
                              <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#526B55]/15 text-[#526B55] border border-[#526B55]/30">
                                <Award className="w-3 h-3" />
                                <span>
                                  {selectedCustomerMembership.planName || selectedCustomerMembership.tierCode}:{" "}
                                  {Number(selectedCustomerMembership.discountPercent || 0)}% Auto-Off
                                  {Number(selectedCustomerMembership.pointsMultiplier || 1) > 1
                                    ? ` • ${selectedCustomerMembership.pointsMultiplier}× Pts`
                                    : ""}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setShowFormulaModal(true)}
                              className="px-2.5 py-1 text-[11px] font-bold text-[#36251D] bg-[#E8D8C4] border border-[#36251D]/30 rounded-lg hover:bg-[#36251D]/10 shadow-xs flex items-center gap-1 cursor-pointer"
                              title="View Hair & Skin Technical Formula Card"
                            >
                              <Sparkles className="w-3 h-3 text-[#36251D]" /> Formula
                            </button>
                            <span className="text-xs font-mono font-bold text-[#36251D] bg-[#E8D8C4] border border-[#D9C8B3] px-2.5 py-1 rounded-lg">
                              {selectedCustomer.loyaltyPoints} Pts
                            </span>
                          </div>
                        </div>

                        {loyaltyEnabled && maxRedeemablePoints > 0 && (
                          <label className="flex items-center gap-2 text-xs font-bold text-[#36251D] bg-[#E8D8C4] p-2.5 rounded-xl border border-[#D9C8B3] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={redeemLoyalty}
                              onChange={(e) => setRedeemLoyalty(e.target.checked)}
                              className="rounded text-[#36251D] focus:ring-[#36251D]"
                            />
                            <span>
                              Redeem {maxRedeemablePoints} loyalty pts (min {minRedeemPoints}):{" "}
                              <b className="text-[#36251D] font-mono">
                                -{formatCurrency(Math.round(maxRedeemablePoints * pointValueInr * 100) / 100)} off
                              </b>
                            </span>
                          </label>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Cart Items List */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider">
                    Invoice Order Items ({cart.length})
                  </h3>
                  {cart.length > 0 && (
                    <button
                      onClick={() => setCart([])}
                      className="text-xs text-rose-400 hover:underline font-semibold"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                {cart.length === 0 ? (
                  <div className="text-center py-8 bg-[#E8D8C4] rounded-xl border border-dashed border-[#D9C8B3] text-[#9A8678]">
                    <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-[#9A8678]/50" />
                    <p className="text-xs font-bold text-[#36251D]">Cart is empty</p>
                    <p className="text-[11px] text-[#9A8678]">Click any treatment or product on the left to add</p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                    {cart.map((item, idx) => (
                      <div
                        key={idx}
                        className="bg-[#E8D8C4] p-3 rounded-xl border border-[#D9C8B3] flex flex-col gap-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-[#36251D]">{item.name}</div>
                            <span className="text-[10px] text-[#9A8678] font-mono">{formatCurrency(item.price)} each</span>
                          </div>
                          <div className="text-xs font-mono font-bold text-[#36251D]">
                            {formatCurrency(item.price * item.quantity)}
                          </div>
                        </div>

                        {/* Stylist Selector & Quantity controls */}
                        <div className="pt-2 border-t border-[#D9C8B3] space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[10px] text-[#9A8678] font-semibold">Artists:</span>
                              <select
                                value={linkedSelfStaff ? linkedSelfStaff.id : item.staffId}
                                disabled={isStaffSelfOnly}
                                onChange={(e) => updateItemStaff(idx, e.target.value)}
                                className="text-[11px] font-bold bg-[#E8D8C4] border border-[#D9C8B3] rounded-lg px-2 py-0.5 text-[#36251D] focus:outline-none disabled:opacity-75"
                              >
                                {staff.length === 0 ? (
                                  <option value="staff_house" className="bg-[#E8D8C4] text-[#36251D]">
                                    House Stylist
                                  </option>
                                ) : (
                                  staff.map((s) => (
                                    <option key={s.id} value={s.id} className="bg-[#E8D8C4] text-[#36251D]">
                                      {s.name} ({s.commissionRate}%)
                                    </option>
                                  ))
                                )}
                              </select>

                              {!isStaffSelfOnly && staff.length > 1 && (
                                <select
                                  value=""
                                  onChange={(e) => addExtraStylistToItem(idx, e.target.value)}
                                  aria-label="Add another stylist"
                                  className="text-[10px] font-bold bg-[#FFFDF9] border border-dashed border-[#D9C8B3] rounded-lg px-2 py-0.5 text-[#756257] hover:text-[#36251D] focus:outline-none cursor-pointer"
                                >
                                  <option value="">+ Add Stylist</option>
                                  {staff
                                    .filter((s) => {
                                      const list: Array<{ staffId: string }> = Array.isArray((item as any).staffList)
                                        ? (item as any).staffList
                                        : [{ staffId: item.staffId || "" }];
                                      return !list.some((st) => st.staffId === s.id);
                                    })
                                    .map((s) => (
                                      <option key={s.id} value={s.id}>
                                        + {s.name}
                                      </option>
                                    ))}
                                </select>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                            <div className="flex items-center bg-[#E8D8C4] border border-[#D9C8B3] rounded-lg overflow-hidden">
                              <button
                                onClick={() => updateQuantity(idx, -1)}
                                className="p-1.5 text-[#9A8678] hover:text-[#36251D] hover:bg-[#E4CFB7] transition-colors"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="px-2 text-xs font-bold text-[#36251D] font-mono">{item.quantity}</span>
                              <button
                                onClick={() => updateQuantity(idx, 1)}
                                className="p-1.5 text-[#9A8678] hover:text-[#36251D] hover:bg-[#E4CFB7] transition-colors"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                              <button
                                onClick={() => removeItem(idx)}
                                className="p-1 text-[#9A8678] hover:text-rose-400 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {Array.isArray((item as any).staffList) && (item as any).staffList.length > 1 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {(item as any).staffList.map((st: { staffId: string; staffName: string }, sIdx: number) => (
                                <span
                                  key={st.staffId}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3]"
                                >
                                  <span>{st.staffName}</span>
                                  {sIdx > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => removeExtraStylistFromItem(idx, st.staffId)}
                                      className="text-[#756257] hover:text-[#A64D42] font-bold cursor-pointer"
                                      aria-label={`Remove ${st.staffName}`}
                                    >
                                      ×
                                    </button>
                                  )}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Custom Owner Discount (% or ₹) */}
              <div className="pt-2 border-t border-[#D9C8B3] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider">
                    Custom Discount:
                  </span>
                  {appliedDiscount > 0 && (
                    <button
                      type="button"
                      onClick={() => setDiscountInput("")}
                      className="text-[11px] font-bold text-[#756257] hover:text-[#36251D] transition-colors"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex rounded-lg border border-[#D9C8B3] bg-[#E8D8C4] p-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDiscountMode("percent")}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold font-mono transition-all ${
                        discountMode === "percent"
                          ? "bg-[#36251D] text-[#F2E7D5]"
                          : "text-[#756257] hover:text-[#36251D]"
                      }`}
                    >
                      %
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiscountMode("amount")}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold font-mono transition-all ${
                        discountMode === "amount"
                          ? "bg-[#36251D] text-[#F2E7D5]"
                          : "text-[#756257] hover:text-[#36251D]"
                      }`}
                    >
                      ₹
                    </button>
                  </div>
                  <input
                    type="number"
                    min="0"
                    max={discountMode === "percent" ? 100 : undefined}
                    step="any"
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                    placeholder={discountMode === "percent" ? "Enter discount % (e.g. 15)" : "Enter discount ₹ (e.g. 250)"}
                    className="w-full px-3 py-1.5 rounded-lg bg-[#E8D8C4] border border-[#D9C8B3] text-xs text-[#36251D] placeholder:text-[#9A8678] font-mono focus:outline-none focus:border-[#36251D]"
                  />
                </div>
                {discountMessage && (
                  <p className="text-xs text-emerald-400 font-bold">{discountMessage}</p>
                )}
              </div>

              {/* Stylist Gratuity & Tip Selector (Custom % or ₹) */}
              <div className="pt-2 border-t border-[#D9C8B3] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-[#756257] uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#36251D]" /> Stylist Tip (Optional)
                  </span>
                  {tipAmount > 0 && (
                    <span className="font-bold text-[#36251D] font-mono">
                      +{formatCurrency(tipAmount)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTipInput("")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all font-mono shrink-0 ${
                      !tipInput || tipAmount === 0
                        ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D] shadow-sm"
                        : "bg-[#E8D8C4] text-[#756257] border-[#D9C8B3] hover:bg-[#E4CFB7]"
                    }`}
                  >
                    No Tip
                  </button>
                  <div className="flex rounded-lg border border-[#D9C8B3] bg-[#E8D8C4] p-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setTipMode("percent")}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold font-mono transition-all ${
                        tipMode === "percent"
                          ? "bg-[#36251D] text-[#F2E7D5]"
                          : "text-[#756257] hover:text-[#36251D]"
                      }`}
                    >
                      %
                    </button>
                    <button
                      type="button"
                      onClick={() => setTipMode("amount")}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold font-mono transition-all ${
                        tipMode === "amount"
                          ? "bg-[#36251D] text-[#F2E7D5]"
                          : "text-[#756257] hover:text-[#36251D]"
                      }`}
                    >
                      ₹
                    </button>
                  </div>
                  <input
                    type="number"
                    min="0"
                    max={tipMode === "percent" ? 100 : undefined}
                    step="any"
                    value={tipInput}
                    onChange={(e) => setTipInput(e.target.value)}
                    placeholder={tipMode === "percent" ? "Tip % (optional)" : "Tip ₹ (optional)"}
                    className="w-full px-3 py-1.5 rounded-lg bg-[#E8D8C4] border border-[#D9C8B3] text-xs text-[#36251D] placeholder:text-[#9A8678] font-mono focus:outline-none focus:border-[#36251D]"
                  />
                </div>
              </div>

              {/* Bill Breakdown */}
              <div className="bg-[#E8D8C4] p-4 rounded-xl border border-[#D9C8B3] space-y-2 text-xs">
                <div className="flex justify-between text-[#756257] font-medium">
                  <span>Subtotal:</span>
                  <span className="font-bold text-[#36251D] font-mono">{formatCurrency(subtotal)}</span>
                </div>
                {membershipDiscountAmount > 0 && (
                  <div className="flex justify-between text-[#526B55] font-bold">
                    <span>
                      Membership ({selectedCustomerMembership?.planName || "VIP"} {membershipDiscountPercent}%):
                    </span>
                    <span className="font-mono">- {formatCurrency(membershipDiscountAmount)}</span>
                  </div>
                )}
                {appliedDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Discount ({discountCode || "Manual"}):</span>
                    <span className="font-mono">- {formatCurrency(appliedDiscount)}</span>
                  </div>
                )}
                {loyaltyDiscount > 0 && (
                  <div className="flex justify-between text-[#A97843] font-bold">
                    <span>Loyalty Points ({redeemedPointsCount} pts):</span>
                    <span className="font-mono">- {formatCurrency(loyaltyDiscount)}</span>
                  </div>
                )}

                {tipAmount > 0 && (
                  <div className="flex justify-between text-[#36251D] font-bold">
                    <span>Stylist Tip:</span>
                    <span className="font-mono">+{formatCurrency(tipAmount)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-[#D9C8B3] flex justify-between text-sm font-extrabold text-[#36251D]">
                  <span>Total to Pay:</span>
                  <span className="text-[#36251D] text-lg font-mono">{formatCurrency(grandTotal)}</span>
                </div>
              </div>

              {/* Error Banner */}
              {checkoutError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-400 flex items-start gap-2 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{checkoutError}</span>
                </div>
              )}

              {/* STEP 2: Select a Payment Method (2 Selectable Cards) */}
              <div className="space-y-2">
                <label className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider block">
                  Step 2: Select Payment Method
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* CASH CARD */}
                  <div
                    onClick={() => {
                      if (isCashAvailable) {
                        setPaymentMethod("CASH");
                        setCheckoutError(null);
                      }
                    }}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${paymentMethod === "CASH"
                        ? "bg-[#E8D8C4] border-[#36251D] ring-1 ring-[#36251D] shadow-lg shadow-[#FACC15]/5"
                        : "bg-[#FBF8F2] border-[#D9C8B3] hover:border-[#3F3F46] opacity-80"
                      } ${!isCashAvailable ? "opacity-40 cursor-not-allowed" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                        <Banknote className="w-5 h-5" />
                      </div>
                      {paymentMethod === "CASH" && (
                        <span className="w-5 h-5 rounded-full bg-[#36251D] text-[#F2E7D5] flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[#36251D]">Cash</span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400">
                          Counter
                        </span>
                      </div>
                      <p className="text-[11px] text-[#9A8678] mt-0.5 leading-tight">
                        Customer pays at the salon counter.
                      </p>
                    </div>
                  </div>

                  {/* UPI QR CARD */}
                  <div
                    onClick={() => {
                      if (isUpiAvailable) {
                        setPaymentMethod("UPI");
                        setCheckoutError(null);
                        if (grandTotal > 0) {
                          setShowQrPopup(true);
                        }
                      }
                    }}
                    className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between ${paymentMethod === "UPI"
                        ? "bg-[#E8D8C4] border-[#36251D] ring-1 ring-[#36251D] shadow-lg shadow-[#FACC15]/5"
                        : "bg-[#FBF8F2] border-[#D9C8B3] hover:border-[#3F3F46] opacity-80"
                      } ${isUpiAvailable
                        ? "cursor-pointer"
                        : "opacity-40 cursor-not-allowed border-dashed"
                      }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-9 h-9 rounded-xl bg-[#36251D]/10 border border-[#36251D]/30 flex items-center justify-center text-[#36251D]">
                        <QrCode className="w-5 h-5" />
                      </div>
                      {paymentMethod === "UPI" ? (
                        <span className="w-5 h-5 rounded-full bg-[#36251D] text-[#F2E7D5] flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      ) : !isUpiAvailable ? (
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                          Unavailable
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[#36251D]">UPI QR</span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-[#36251D]/20 text-[#36251D]">
                          Direct
                        </span>
                      </div>
                      <p className="text-[11px] text-[#9A8678] mt-0.5 leading-tight">
                        Customer scans and pays using a UPI app.
                      </p>
                    </div>
                  </div>

                  {/* SPLIT (CASH + UPI) CARD */}
                  <div
                    onClick={() => {
                      setPaymentMethod("SPLIT");
                      setCheckoutError(null);
                      const halfCash = Math.floor(grandTotal / 2);
                      setSplitCashAmount(halfCash);
                      setSplitUpiAmount(Math.max(0, grandTotal - halfCash));
                    }}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                      paymentMethod === "SPLIT"
                        ? "bg-[#E8D8C4] border-[#36251D] ring-1 ring-[#36251D] shadow-lg"
                        : "bg-[#FBF8F2] border-[#D9C8B3] hover:border-[#36251D]/50 opacity-85"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-9 h-9 rounded-xl bg-[#36251D]/10 border border-[#36251D]/30 flex items-center justify-center text-[#36251D]">
                        <Split className="w-5 h-5" />
                      </div>
                      {paymentMethod === "SPLIT" && (
                        <span className="w-5 h-5 rounded-full bg-[#36251D] text-[#F2E7D5] flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[#36251D]">Split</span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-[#E8D8C4] text-[#36251D]">
                          Cash + UPI
                        </span>
                      </div>
                      <p className="text-[11px] text-[#9A8678] mt-0.5 leading-tight">
                        Part Cash at counter + part UPI transfer.
                      </p>
                    </div>
                  </div>

                  {/* PENDING (UNPAID) CARD */}
                  <div
                    onClick={() => {
                      setPaymentMethod("PENDING");
                      setCheckoutError(null);
                    }}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                      paymentMethod === "PENDING"
                        ? "bg-[#E8D8C4] border-[#A97843] ring-1 ring-[#A97843] shadow-lg"
                        : "bg-[#FBF8F2] border-[#D9C8B3] hover:border-[#A97843]/60 opacity-85"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-9 h-9 rounded-xl bg-[#A97843]/15 border border-[#A97843]/30 flex items-center justify-center text-[#A97843]">
                        <Clock className="w-5 h-5" />
                      </div>
                      {paymentMethod === "PENDING" && (
                        <span className="w-5 h-5 rounded-full bg-[#A97843] text-[#FFFDF9] flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[#36251D]">Pending</span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-[#A97843]/15 text-[#A97843]">
                          Unpaid
                        </span>
                      </div>
                      <p className="text-[11px] text-[#9A8678] mt-0.5 leading-tight">
                        Save bill as Pending if customer didn&apos;t pay yet.
                      </p>
                    </div>
                  </div>
                </div>

                {!isUpiAvailable && (
                  <div className="p-2.5 bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl text-[11px] text-[#756257] flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      UPI QR is currently disabled or unconfigured. Salon Manager can configure the salon UPI ID in{" "}
                      <span className="text-[#36251D] font-semibold">Settings → Salon Customer Payment Methods</span>.
                    </span>
                  </div>
                )}
              </div>

              {/* STEP 3: Dynamically Render Selected Flow */}
              {/* FLOW A: CASH COLLECTION */}
              {paymentMethod === "CASH" && (
                <div className="p-4 bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl space-y-4 animate-in fade-in">
                  <div className="flex items-center justify-between pb-2 border-b border-[#D9C8B3]">
                    <span className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider flex items-center gap-1.5">
                      <Banknote className="w-4 h-4 text-emerald-400" /> Cash Collection Counter
                    </span>
                    <span className="text-xs font-mono font-bold text-[#36251D]">
                      Bill: {formatCurrency(grandTotal)}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#36251D] block">
                      Amount Received from Guest (₹)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#9A8678]">₹</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={cashTendered || ""}
                        onChange={(e) => setCashTendered(Number(e.target.value) || 0)}
                        placeholder={String(grandTotal)}
                        className="w-full pl-8 pr-4 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-mono text-base font-bold text-[#36251D] focus:outline-none focus:border-[#36251D]"
                      />
                    </div>
                  </div>

                  {/* Quick Tender Buttons */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setCashTendered(grandTotal)}
                      className="px-3 py-1.5 text-xs font-mono font-bold bg-[#E8D8C4] hover:bg-[#E4CFB7] text-[#36251D] rounded-xl border border-[#D9C8B3] transition-colors cursor-pointer"
                    >
                      Exact ({formatCurrency(grandTotal)})
                    </button>
                    {[500, 1000, 2000].map((note) => (
                      <button
                        key={note}
                        type="button"
                        onClick={() => setCashTendered(note)}
                        className="px-2.5 py-1.5 text-xs font-mono font-bold bg-[#E8D8C4] hover:bg-[#E4CFB7] text-[#756257] hover:text-[#36251D] rounded-xl border border-[#D9C8B3] transition-colors cursor-pointer"
                      >
                        ₹{note}
                      </button>
                    ))}
                    {[100, 500].map((add) => (
                      <button
                        key={`add-${add}`}
                        type="button"
                        onClick={() => setCashTendered((prev) => prev + add)}
                        className="px-2.5 py-1.5 text-xs font-mono font-bold bg-[#E8D8C4] hover:bg-[#E4CFB7] text-[#756257] hover:text-[#36251D] rounded-xl border border-[#D9C8B3] transition-colors cursor-pointer"
                      >
                        +{add}
                      </button>
                    ))}
                  </div>

                  {/* Real-time Change Calculator */}
                  <div className="p-3 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-mono text-[#9A8678] uppercase tracking-wider block">
                        Change to Return
                      </span>
                      <span className={`text-base font-mono font-black ${cashTendered >= grandTotal ? "text-emerald-400" : "text-amber-400"}`}>
                        {formatCurrency(Math.max(0, cashTendered - grandTotal))}
                      </span>
                    </div>
                    {cashTendered < grandTotal && (
                      <span className="text-[11px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-lg">
                        Due: {formatCurrency(grandTotal - cashTendered)}
                      </span>
                    )}
                    {cashTendered >= grandTotal && (
                      <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-lg flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Balanced
                      </span>
                    )}
                  </div>

                  {/* Confirm Cash Payment Action */}
                  <button
                    type="button"
                    onClick={() => handleCheckout(false)}
                    disabled={cart.length === 0 || cashTendered < grandTotal || isSubmitting}
                    className="w-full py-3.5 px-4 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-[#F2E7D5] font-extrabold text-sm rounded-xl shadow-lg shadow-emerald-500/10 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    <span>
                      {isSubmitting
                        ? "Recording Cash Payment..."
                        : `Confirm Cash Payment (${formatCurrency(grandTotal)})`}
                    </span>
                  </button>
                </div>
              )}

              {/* FLOW B: DYNAMIC UPI QR SCAN & MANUAL COUNTER CONFIRMATION */}
              {paymentMethod === "UPI" && (
                <div className="p-4 bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl space-y-4 animate-in fade-in">
                  <div className="flex items-center justify-between pb-2 border-b border-[#D9C8B3]">
                    <div>
                      <span className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider flex items-center gap-1.5">
                        <QrCode className="w-4 h-4 text-[#36251D]" /> Direct Salon UPI QR
                      </span>
                      <p className="text-[11px] text-[#9A8678] mt-0.5">
                        Payee: <span className="text-[#36251D] font-semibold">{effectivePayeeName}</span>
                        {branchUpiId && resolvedBranch?.name && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#36251D]/15 text-[#36251D] text-[9px] font-mono">
                            {resolvedBranch.name}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-[#36251D]">
                        Exact: {formatCurrency(grandTotal)}
                      </span>
                      {upiQrDataUrl && (
                        <button
                          type="button"
                          onClick={() => setShowQrPopup(true)}
                          className="px-2.5 py-1 rounded-lg bg-[#36251D]/15 hover:bg-[#36251D]/25 border border-[#36251D]/40 text-[#36251D] text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Maximize2 className="w-3 h-3" />
                          <span>Pop-up QR</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Centered QR Display (clickable to pop out) */}
                  <div className="flex flex-col items-center justify-center py-2 space-y-3">
                    {upiQrDataUrl ? (
                      <button
                        type="button"
                        onClick={() => setShowQrPopup(true)}
                        title="Click to open large customer-facing QR pop-up"
                        className="group relative p-3 bg-white rounded-2xl shadow-xl flex items-center justify-center cursor-pointer transition-transform hover:scale-[1.02]"
                      >
                        <img src={upiQrDataUrl} alt="Salon UPI QR Code" className="w-48 h-48 block" />
                        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 text-white text-[10px] font-bold flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Maximize2 className="w-2.5 h-2.5" /> Pop-up
                        </span>
                      </button>
                    ) : (
                      <div className="w-48 h-48 bg-[#E8D8C4] border border-[#D9C8B3] rounded-2xl flex flex-col items-center justify-center text-[#9A8678] p-4 text-center">
                        <QrCode className="w-10 h-10 mb-2 opacity-50" />
                        <span className="text-xs font-mono">Generating dynamic UPI QR...</span>
                      </div>
                    )}

                    {/* VPA and Copy / Open buttons */}
                    <div className="flex items-center gap-2">
                      <div className="px-3 py-1.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-xs font-mono font-bold text-[#36251D]">
                        {effectiveUpiId}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (effectiveUpiId) {
                            navigator.clipboard.writeText(effectiveUpiId);
                            setCopiedUpi(true);
                            setTimeout(() => setCopiedUpi(false), 2000);
                          }
                        }}
                        className="px-3 py-1.5 bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3] rounded-xl text-xs text-[#756257] hover:text-[#36251D] flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {copiedUpi ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy UPI ID</span>
                          </>
                        )}
                      </button>
                      {upiIntentUri && (
                        <a
                          href={upiIntentUri}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3] rounded-xl text-xs text-[#756257] hover:text-[#36251D] flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open App</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Verification Warning Rule Banner */}
                  <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Counter Payment Verification Rule</span>
                    </div>
                    <p className="text-[11px] text-amber-200/80 leading-relaxed">
                      Generating or scanning this QR code does NOT confirm payment. Receptionist must verify that funds were credited in the salon&apos;s receiving UPI or bank app before confirming.
                    </p>
                  </div>

                  {/* Optional Bank Reference / UTR */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-mono text-[#756257] block">
                      Customer Bank Reference / UTR (Optional)
                    </label>
                    <input
                      type="text"
                      value={manualUtr}
                      onChange={(e) => setManualUtr(e.target.value)}
                      placeholder="e.g. 423981102948 or UPI Ref"
                      className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-xs font-mono text-[#36251D] focus:outline-none focus:border-[#36251D]"
                    />
                  </div>

                  {/* Explicit Receptionist Confirmation Checkbox */}
                  <label className="p-3 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl flex items-start gap-3 cursor-pointer hover:border-[#3F3F46] transition-colors">
                    <input
                      type="checkbox"
                      checked={upiConfirmedByStaff}
                      onChange={(e) => setUpiConfirmedByStaff(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#FACC15] rounded cursor-pointer shrink-0"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-[#36251D] block">
                        I confirm that payment of {formatCurrency(grandTotal)} was received in the salon&apos;s UPI account.
                      </span>
                      <span className="text-[10px] text-[#9A8678]">
                        Recorded as manually verified with staff timestamp for financial audit.
                      </span>
                    </div>
                  </label>

                  {/* UPI Action Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCheckout(false)}
                      disabled={cart.length === 0 || !upiConfirmedByStaff || isSubmitting}
                      className="w-full py-3 px-4 bg-[#36251D] hover:bg-[#241710] disabled:opacity-40 disabled:cursor-not-allowed text-[#F2E7D5] font-extrabold text-xs rounded-xl shadow-lg shadow-[#FACC15]/10 flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isSubmitting ? "Confirming..." : "Confirm UPI Payment"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCheckout(true)}
                      disabled={cart.length === 0 || isSubmitting}
                      className="w-full py-3 px-4 bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3] text-[#756257] hover:text-[#36251D] font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Clock className="w-4 h-4" />
                      <span>Save as Pending Bill</span>
                    </button>
                  </div>
                </div>
              )}

              {/* FLOW C: SPLIT PAYMENT (CASH + UPI ONLY) */}
              {paymentMethod === "SPLIT" && (
                <div className="p-4 bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl space-y-4 animate-in fade-in">
                  <div className="flex items-center justify-between pb-2 border-b border-[#D9C8B3]">
                    <span className="text-xs font-mono font-bold text-[#756257] uppercase tracking-wider flex items-center gap-1.5">
                      <Split className="w-4 h-4 text-[#36251D]" /> Split Payment (Cash + UPI)
                    </span>
                    <span className="text-xs font-mono font-bold text-[#36251D]">
                      Bill: {formatCurrency(grandTotal)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-mono font-bold text-[#756257] block mb-1">
                        Cash Amount (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={grandTotal}
                        value={splitCashAmount}
                        onChange={(e) => {
                          const c = Math.max(0, Math.min(grandTotal, Number(e.target.value) || 0));
                          setSplitCashAmount(c);
                          setSplitUpiAmount(Math.max(0, grandTotal - c));
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-sm font-mono font-bold text-[#36251D] focus:outline-none focus:border-[#36251D]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-mono font-bold text-[#756257] block mb-1">
                        UPI Amount (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={grandTotal}
                        value={splitUpiAmount}
                        onChange={(e) => {
                          const u = Math.max(0, Math.min(grandTotal, Number(e.target.value) || 0));
                          setSplitUpiAmount(u);
                          setSplitCashAmount(Math.max(0, grandTotal - u));
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-sm font-mono font-bold text-[#36251D] focus:outline-none focus:border-[#36251D]"
                      />
                    </div>
                  </div>

                  {splitUpiAmount > 0 && (
                    <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] text-xs font-semibold text-[#36251D] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={splitUpiConfirmed}
                        onChange={(e) => setSplitUpiConfirmed(e.target.checked)}
                        className="rounded border-[#D9C8B3]"
                      />
                      <span>Confirm {formatCurrency(splitUpiAmount)} UPI received</span>
                    </label>
                  )}

                  <button
                    type="button"
                    onClick={() => handleCheckout(false)}
                    disabled={
                      cart.length === 0 ||
                      isSubmitting ||
                      Math.abs(splitCashAmount + splitUpiAmount - grandTotal) > 0.01 ||
                      (splitUpiAmount > 0 && !splitUpiConfirmed)
                    }
                    className="w-full py-3.5 px-4 bg-[#36251D] hover:bg-[#241710] disabled:opacity-40 disabled:cursor-not-allowed text-[#F2E7D5] font-extrabold text-sm rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    <span>
                      Confirm Split ({formatCurrency(splitCashAmount)} Cash + {formatCurrency(splitUpiAmount)} UPI)
                    </span>
                  </button>
                </div>
              )}

              {/* FLOW D: PENDING (CUSTOMER DID NOT PAY YET) */}
              {paymentMethod === "PENDING" && (
                <div className="p-4 bg-[#FBF8F2] border border-[#A97843]/40 rounded-2xl space-y-4 animate-in fade-in">
                  <div className="flex items-center justify-between pb-2 border-b border-[#D9C8B3]">
                    <span className="text-xs font-mono font-bold text-[#A97843] uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-4 h-4" /> Pending / Pay Later Bill
                    </span>
                    <span className="text-xs font-mono font-bold text-[#36251D]">
                      Due: {formatCurrency(grandTotal)}
                    </span>
                  </div>

                  <div>
                    <label className="text-[11px] font-mono font-bold text-[#756257] block mb-1">
                      Reason / Note (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Customer will pay via UPI later tonight"
                      value={pendingReason}
                      onChange={(e) => setPendingReason(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FFFDF9] border border-[#D9C8B3] text-xs text-[#36251D] focus:outline-none focus:border-[#A97843]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCheckout(true)}
                    disabled={cart.length === 0 || isSubmitting}
                    className="w-full py-3.5 px-4 bg-[#A97843] hover:bg-[#8E6234] disabled:opacity-40 disabled:cursor-not-allowed text-[#FFFDF9] font-extrabold text-sm rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Clock className="w-5 h-5" />
                    <span>Save as Pending Bill ({formatCurrency(grandTotal)})</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Bill History Tab */
        <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif font-bold text-[#36251D] text-lg">Invoices & Daily Billing Ledger</h3>
              <p className="text-xs text-[#9A8678]">Official GST compliant receipt records</p>
            </div>
            <span className="text-xs font-mono font-bold px-3 py-1 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D]">
              {branchScopedInvoices.length} Bills Total
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#E8D8C4] text-[#9A8678] font-mono uppercase tracking-wider text-[11px] border-b border-[#D9C8B3]">
                <tr>
                  <th className="py-3.5 px-4">Invoice #</th>
                  <th className="py-3.5 px-4">Timestamp</th>
                  <th className="py-3.5 px-4">Client Name</th>
                  <th className="py-3.5 px-4">Service &amp; Homecare Breakdown</th>
                  <th className="py-3.5 px-4">Payment Method</th>
                  <th className="py-3.5 px-4 text-right">Grand Total</th>
                  <th className="py-3.5 px-4 text-center">Receipt Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9C8B3]">
                {branchScopedInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-[#E8D8C4] transition-colors">
                    <td className="py-4 px-4 font-mono font-bold text-[#36251D]">{inv.invoiceNumber}</td>
                    <td className="py-4 px-4 text-[#756257] font-mono">{inv.date}</td>
                    <td className="py-4 px-4">
                      <div className="font-bold text-[#36251D]">{inv.customerName}</div>
                      <span className="text-[11px] text-[#9A8678] font-mono">{inv.customerPhone}</span>
                    </td>
                    <td className="py-4 px-4 text-[#756257] max-w-xs truncate font-medium">
                      {inv.items.map((i) => `${i.name} (x${i.quantity})`).join(", ")}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3]">
                          {inv.paymentMethod}
                        </span>
                        {String(inv.status || "").toLowerCase() === "pending" && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#A97843]/15 text-[#A97843] border border-[#A97843]/30 uppercase">
                            Pending
                          </span>
                        )}
                        {String(inv.status || "").toLowerCase() === "partially_refunded" && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-700 border border-amber-500/30 uppercase">
                            Partial Refund
                          </span>
                        )}
                        {String(inv.status || "").toLowerCase() === "refunded" && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/15 text-rose-700 border border-rose-500/30 uppercase">
                            Refunded
                          </span>
                        )}
                        {String(inv.status || "").toLowerCase() === "cancelled" && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-500/15 text-slate-700 border border-slate-500/30 uppercase">
                            Cancelled
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right font-extrabold text-[#36251D] font-mono text-sm">
                      {formatCurrency(inv.total)}
                    </td>
                    <td className="py-4 px-4 text-center">
                      <div className="inline-flex items-center gap-1.5 justify-center">
                        <button
                          onClick={() => setActiveInvoice(inv)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                            inv.status === "pending"
                              ? "bg-[#A97843] hover:bg-[#8E6234] text-[#FFFDF9]"
                              : "text-[#36251D] bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3]"
                          }`}
                        >
                          <Printer className="w-3.5 h-3.5" /> {inv.status === "pending" ? "Settle / Receipt" : "View Receipt"}
                        </button>
                        {!["refunded", "partially_refunded", "cancelled"].includes(String(inv.status || "").toLowerCase()) &&
                          (String(inv.status || "").toLowerCase() !== "paid" || isPosManager) && (
                            <button
                              type="button"
                              onClick={() => setEditingLedgerInvoice(inv)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg bg-[#FBF8F2] hover:bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3] cursor-pointer"
                              title="Edit bill items, stylist, discount or payment"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> Edit
                            </button>
                          )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invoice Modal Preview */}
      {activeInvoice && (
        <InvoiceModal
          invoice={activeInvoice}
          salon={salon}
          onClose={() => setActiveInvoice(null)}
          onPaymentConfirmed={(updated) => {
            setActiveInvoice(updated);
          }}
        />
      )}

      {editingLedgerInvoice && (
        <EditInvoiceModal
          invoice={editingLedgerInvoice}
          onClose={() => setEditingLedgerInvoice(null)}
          onSaved={(updated) => {
            updateInvoiceLocally?.(updated.id, updated);
            setEditingLedgerInvoice(null);
          }}
        />
      )}

      {/* Quick Custom Charge Modal */}
      {showCustomItemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-[#D9C8B3] pb-3">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-[#36251D]/10 text-[#36251D] border border-[#36251D]/30">
                  <Plus className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-serif font-bold text-sm text-[#36251D]">Quick Custom Charge</h3>
                  <p className="text-[11px] text-[#9A8678]">Add-on service or homecare product</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomItemModal(false)}
                className="p-1.5 text-[#9A8678] hover:text-[#36251D] rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-mono text-[#756257] block">Item / Service Name</label>
                <input
                  type="text"
                  placeholder="e.g. Extra Styling Addon, Bridal Pinning, Special Serum"
                  value={customItemName}
                  onChange={(e) => setCustomItemName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D] font-medium"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-mono text-[#756257] block">Price (₹ INR)</label>
                  <input
                    type="number"
                    value={customItemPrice}
                    onChange={(e) => setCustomItemPrice(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3.5 py-2.5 text-xs bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-bold font-mono focus:outline-none focus:border-[#36251D]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-mono text-[#756257] block">Classification</label>
                  <select
                    value={customItemType}
                    onChange={(e) => setCustomItemType(e.target.value as "service" | "product")}
                    className="w-full px-3 py-2.5 text-xs bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-bold focus:outline-none focus:border-[#36251D]"
                  >
                    <option value="service">Treatment (Service)</option>
                    <option value="product">Homecare Product</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono text-[#756257] block">Attributed Stylist / Staff</label>
                <select
                  value={customItemStaffId}
                  onChange={(e) => setCustomItemStaffId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-bold focus:outline-none focus:border-[#36251D]"
                >
                  <option value="">Default (First Clocked-in Staff)</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.role} • {s.commissionRate}%)
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCustomItemModal(false)}
                  className="flex-1 py-2.5 px-3 text-xs font-bold text-[#756257] bg-[#E8D8C4] hover:bg-[#E4CFB7] rounded-xl border border-[#D9C8B3] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddCustomItem}
                  className="flex-1 py-2.5 px-3 text-xs font-bold text-[#F2E7D5] bg-[#36251D] hover:bg-[#241710] rounded-xl transition-all shadow-md shadow-[#FACC15]/20 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add to Cart ({formatCurrency(customItemPrice)})</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* CUSTOMER-FACING UPI QR POP-UP MODAL */}
      {showQrPopup && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setShowQrPopup(false)}
        >
          <div
            className="w-full max-w-sm bg-[#FBF8F2] border border-[#D9C8B3] rounded-3xl shadow-2xl overflow-hidden text-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Header with Salon Name */}
            <div className="px-6 pt-5 pb-4 bg-[#E8D8C4] border-b border-[#D9C8B3] relative">
              <button
                type="button"
                onClick={() => setShowQrPopup(false)}
                className="absolute top-4 right-4 p-1.5 rounded-xl bg-[#E4CFB7]/60 hover:bg-[#E4CFB7] text-[#756257] hover:text-[#36251D] transition-colors cursor-pointer"
                aria-label="Close QR Pop-up"
              >
                <X className="w-4 h-4" />
              </button>
              <span className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-[#36251D]">
                Scan &amp; Pay via UPI
              </span>
              <h3 className="text-xl font-extrabold text-[#36251D] mt-1 tracking-tight">
                {effectivePayeeName}
              </h3>
              {(resolvedBranch?.name || salon.city) && (
                <p className="text-xs text-[#9A8678] mt-0.5">{resolvedBranch?.name || salon.city}</p>
              )}
            </div>

            {/* Bill Amount + Large QR */}
            <div className="p-6 space-y-4">
              <div className="inline-flex flex-col items-center px-5 py-2 rounded-2xl bg-[#36251D]/10 border border-[#36251D]/30">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#36251D]/80">
                  Total Bill Amount
                </span>
                <span className="text-3xl font-black font-mono text-[#36251D] tracking-tight">
                  {formatCurrency(grandTotal)}
                </span>
              </div>

              <div className="flex justify-center">
                {upiQrDataUrl ? (
                  <div className="p-4 bg-white rounded-2xl shadow-xl">
                    <img src={upiQrDataUrl} alt="Salon Payment QR" className="w-60 h-60 block" />
                  </div>
                ) : (
                  <div className="w-60 h-60 bg-[#E8D8C4] border border-[#D9C8B3] rounded-2xl flex flex-col items-center justify-center text-[#9A8678]">
                    <QrCode className="w-10 h-10 mb-2 opacity-50" />
                    <span className="text-xs font-mono">Generating QR...</span>
                  </div>
                )}
              </div>

              {effectiveUpiId && (
                <div className="flex items-center justify-center gap-2">
                  <span className="px-3 py-1.5 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] text-xs font-mono font-bold text-[#36251D]">
                    {effectiveUpiId}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(effectiveUpiId || "");
                      setCopiedUpi(true);
                      setTimeout(() => setCopiedUpi(false), 2000);
                    }}
                    className="p-2 rounded-xl bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3] text-[#756257] hover:text-[#36251D] transition-colors cursor-pointer"
                    title="Copy UPI ID"
                  >
                    {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              )}

              <p className="text-[11px] text-[#9A8678]">
                GPay • PhonePe • Paytm • BHIM • Any UPI App
              </p>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowQrPopup(false)}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3] text-xs font-bold text-[#756257] hover:text-[#36251D] transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUpiConfirmedByStaff(true);
                    setShowQrPopup(false);
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-extrabold text-[#F2E7D5] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Payment Received</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
