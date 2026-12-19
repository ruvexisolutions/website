"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useRuvexi } from "@/lib/ruvexi-context";
import { filterByBranch, useBranchScope } from "@/lib/branch-scope";
import { normalizeBillingMode, normalizeRole } from "@/lib/role-permissions";
import { findCustomerByPhone, normalizePhoneDigits } from "@/lib/phone-utils";
import { formatCurrency, getCustomerAvatarSrc } from "@/lib/utils";
import {
  Calendar,
  Clock,
  User,
  Plus,
  CheckCircle2,
  PlayCircle,
  Receipt,
  Phone,
  Scissors,
  X,
  MessageSquare,
  Sparkles,
  Users,
  Search,
  Check,
  ChevronRight,
  ArrowRight,
  QrCode,
  Smartphone,
  ExternalLink,
  ShieldCheck,
  Heart,
  Tag,
  AlertCircle,
  Armchair,
  Filter,
  RotateCcw,
  Banknote,
  Wallet,
  Coffee,
  AlertTriangle,
  Crown,
  BellRing,
  Hourglass,
  ArrowUpDown,
} from "lucide-react";
import QRCode from "qrcode";

interface FrontDeskViewProps {
  onNavigateTab: (tab: string) => void;
  onGoToPosBilling?: (customerName: string, serviceName: string, staffName: string) => void;
  activeBranch?: string;
}

export function FrontDeskView({ onNavigateTab, onGoToPosBilling, activeBranch }: FrontDeskViewProps) {
  const {
    user,
    salon,
    appointments: rawAppointments,
    staff: rawStaff,
    services,
    customers: rawCustomers,
    addCustomer,
    updateAppointment,
    updateAppointmentStatus,
    bookAppointment,
    createInvoice,
    showToast,
    appendServiceToAppointment,
    sendChairReadyWhatsApp,
  } = useRuvexi();

  const { branches, effectiveBranchId, isUserLocked } = useBranchScope(user, activeBranch, salon.branch);
  const appointments = useMemo(
    () => filterByBranch(rawAppointments, effectiveBranchId, branches.length, isUserLocked),
    [rawAppointments, effectiveBranchId, branches.length, isUserLocked]
  );
  const staff = useMemo(
    () => filterByBranch(rawStaff, effectiveBranchId, branches.length, isUserLocked),
    [rawStaff, effectiveBranchId, branches.length, isUserLocked]
  );
  const customers = useMemo(
    () => filterByBranch(rawCustomers, effectiveBranchId, branches.length, isUserLocked),
    [rawCustomers, effectiveBranchId, branches.length, isUserLocked]
  );

  // Mid-service In-Chair Add-on Modal
  const [inChairAddonApt, setInChairAddonApt] = useState<any>(null);
  const [addonServiceName, setAddonServiceName] = useState<string>("");
  const [addonStaffName, setAddonStaffName] = useState<string>("");

  // Dynamic UPI QR state
  const [dynamicUpiQrUrl, setDynamicUpiQrUrl] = useState<string>("");

  // Active status filter for appointments
  const [filterStatus, setFilterStatus] = useState<"All" | "Waiting" | "In-Service" | "Ready for Billing" | "Completed">("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedChairDetail, setSelectedChairDetail] = useState<any>(null);

  // Step 1: Customer Enters Salon Modal (Existing DB vs New Customer Creation)
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [customerMode, setCustomerMode] = useState<"existing" | "new">("existing");
  const [lookupInput, setLookupInput] = useState("");
  const [detectedCustomer, setDetectedCustomer] = useState<any>(null);

  // New Customer & Check-in Form Fields
  const [walkInName, setWalkInName] = useState("");
  const [walkInGender, setWalkInGender] = useState<"female" | "male" | "other">("female");
  const [walkInPhone, setWalkInPhone] = useState("+91 ");
  const [walkInServices, setWalkInServices] = useState<string[]>(services[0]?.name ? [services[0].name] : []);
  const [walkInCatFilter, setWalkInCatFilter] = useState<string>("All");
  const [walkInSearch, setWalkInSearch] = useState<string>("");
  const [customWalkInServiceName, setCustomWalkInServiceName] = useState("");
  const [customWalkInServicePrice, setCustomWalkInServicePrice] = useState<number>(500);
  const [walkInStaff, setWalkInStaff] = useState(staff[0]?.name || "");
  const [walkInChair, setWalkInChair] = useState<number>(1);

  // Step 2 & 3: Fill Services Taken for In-Chair Client Modal
  const [serviceModalApt, setServiceModalApt] = useState<any>(null);
  const [selectedServiceItems, setSelectedServiceItems] = useState<
    {
      serviceId?: string;
      name: string;
      price: number;
      durationMinutes?: number;
      staffId?: string;
      staffName?: string;
      status?: string;
    }[]
  >([]);
  const [serviceModalCatFilter, setServiceModalCatFilter] = useState<string>("All");
  const [serviceModalSearch, setServiceModalSearch] = useState<string>("");

  const frontDeskCategories = useMemo(() => {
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
    const srvCats = Array.from(new Set(services.map((s) => s.category).filter(Boolean)));
    const extra = srvCats.filter((c) => !defaultOrder.includes(c));
    return [...defaultOrder.filter((c) => c === "All" || srvCats.includes(c)), ...extra];
  }, [services]);

  // Step 4: Billing with QR & Split Pay Modal
  const [billingApt, setBillingApt] = useState<any>(null);
  const [payMethod, setPayMethod] = useState<"UPI" | "Cash" | "Split">("UPI");
  const [cashAmount, setCashAmount] = useState<number>(0);
  const [upiAmount, setUpiAmount] = useState<number>(0);
  const [finalBillAmount, setFinalBillAmount] = useState<number>(0);

  // Step 5: WhatsApp Thank You Confirmation Modal
  const [whatsappSentModal, setWhatsappSentModal] = useState<{
    customerName: string;
    phone: string;
    amount: number;
    services: string;
    messageText: string;
  } | null>(null);

  // Keyboard Shortcuts & Search Input Ref
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Do not trigger shortcuts when user is typing in form inputs
      if (["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement)?.tagName)) {
        if (e.key === "Escape") {
          (e.target as HTMLElement).blur();
        }
        return;
      }

      if (e.key.toLowerCase() === "n" && !showWalkInModal && !serviceModalApt && !billingApt) {
        e.preventDefault();
        openWalkInModal();
      } else if (e.key === "/" && !showWalkInModal && !serviceModalApt && !billingApt) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        setShowWalkInModal(false);
        setServiceModalApt(null);
        setBillingApt(null);
        setSelectedChairDetail(null);
        setWhatsappSentModal(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showWalkInModal, serviceModalApt, billingApt]);

  // Counts based on actual business rules
  const waitingVisits = useMemo(
    () => appointments.filter((a) => a.status === "Confirmed" || (a.status as string) === "waiting"),
    [appointments]
  );
  const inServiceVisits = useMemo(
    () => appointments.filter((a) => a.status === "In-Service" || (a.status as string) === "in_service"),
    [appointments]
  );
  const completedVisits = useMemo(
    () => appointments.filter((a) => a.status === "Completed" || (a.status as string) === "completed"),
    [appointments]
  );

  const waitingCount = waitingVisits.length;
  const inServiceCount = inServiceVisits.length;
  const completedCount = completedVisits.length;

  // Filtered appointments queue
  const filteredAppointments = useMemo(() => {
    return appointments.filter((apt) => {
      // Map status filter
      let matchesStatus = true;
      if (filterStatus === "Waiting") {
        matchesStatus = apt.status === "Confirmed" || (apt.status as string) === "waiting";
      } else if (filterStatus === "In-Service") {
        matchesStatus = apt.status === "In-Service" || (apt.status as string) === "in_service";
      } else if (filterStatus === "Ready for Billing") {
        matchesStatus = apt.status === "In-Service";
      } else if (filterStatus === "Completed") {
        matchesStatus = apt.status === "Completed" || (apt.status as string) === "completed";
      }

      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        apt.customerName?.toLowerCase().includes(q) ||
        apt.customerPhone?.toLowerCase().includes(q) ||
        apt.serviceName?.toLowerCase().includes(q) ||
        apt.staffName?.toLowerCase().includes(q) ||
        apt.id?.toLowerCase().includes(q);

      return matchesStatus && matchesSearch;
    });
  }, [appointments, filterStatus, searchQuery]);

  // Total salon chairs configuration
  const totalChairs = salon.chairs || 6;

  // Chair assignment mapping (honors explicit chairNumber first, then falls back cleanly)
  const chairAssignments = useMemo(() => {
    const chairsList = [];
    const usedAptIds = new Set<string>();

    // Pass 1: Match explicitly assigned chairNumber
    const explicitMap: Record<number, any> = {};
    inServiceVisits.forEach((apt) => {
      const cNum = (apt as any).chairNumber;
      if (typeof cNum === "number" && cNum >= 1 && cNum <= totalChairs && !explicitMap[cNum]) {
        explicitMap[cNum] = apt;
        usedAptIds.add(apt.id);
      }
    });

    const unnumberedQueue = inServiceVisits.filter((a) => !usedAptIds.has(a.id));
    let queuePtr = 0;

    for (let i = 1; i <= totalChairs; i++) {
      let activeApt = explicitMap[i] || null;
      if (!activeApt && queuePtr < unnumberedQueue.length) {
        activeApt = unnumberedQueue[queuePtr++];
      }
      const assignedStylist = activeApt ? activeApt.staffName : staff[i - 1]?.name || null;
      const isOccupied = !!activeApt;
      const isUnavailable = !staff[i - 1] && i > staff.length && !activeApt;

      chairsList.push({
        chairNumber: i,
        name: `Chair ${i}`,
        status: isOccupied ? ("Occupied" as const) : isUnavailable ? ("Unavailable" as const) : ("Available" as const),
        appointment: activeApt || null,
        stylist: assignedStylist,
      });
    }
    return chairsList;
  }, [totalChairs, inServiceVisits, staff]);

  const availableChairsCount = chairAssignments.filter((c) => c.status === "Available").length;
  const occupiedChairsCount = chairAssignments.filter((c) => c.status === "Occupied").length;

  // Busy staff names
  const busyStaffNames = inServiceVisits.map((a) => a.staffName);
  const freeStaff = staff.filter((s) => (s.status === "clocked_in" || s.isClockedIn) && !busyStaffNames.includes(s.name));

  // Feature 2: Stylist turns today based on in-service or completed appointments
  const stylistTurns = useMemo(() => {
    const turnsMap: Record<string, number> = {};
    staff.forEach((st) => {
      turnsMap[st.name] = 0;
    });
    appointments.forEach((apt) => {
      if (apt.status === "In-Service" || apt.status === "Completed") {
        turnsMap[apt.staffName] = (turnsMap[apt.staffName] || 0) + 1;
      }
    });
    return turnsMap;
  }, [staff, appointments]);

  // Fair Turn Recommendation: Clocked-in, currently free, and lowest turns today
  const nextUpStylist = useMemo(() => {
    if (freeStaff.length === 0) return staff[0]?.name || "House Stylist";
    const sorted = [...freeStaff].sort((a, b) => {
      const turnsA = stylistTurns[a.name] || 0;
      const turnsB = stylistTurns[b.name] || 0;
      return turnsA - turnsB;
    });
    return sorted[0]?.name || freeStaff[0]?.name;
  }, [freeStaff, stylistTurns, staff]);

  // Feature 3: Wait-Time Estimator based on active in-chair appointments
  const estimatedWaitMinutes = useMemo(() => {
    if (availableChairsCount > 0) return 0;
    if (inServiceVisits.length === 0) return 10;
    return Math.max(5, Math.min(45, Math.round(inServiceVisits.length * 12)));
  }, [availableChairsCount, inServiceVisits]);

  // Filtered Database Customers for Existing Customer lookup
  const filteredDbCustomers = useMemo(() => {
    const q = lookupInput.trim().toLowerCase();
    const cleanNum = normalizePhoneDigits(q);
    if (!q) return customers;
    return customers.filter((c) => {
      const cPhone = normalizePhoneDigits(c.phone);
      return (
        c.name.toLowerCase().includes(q) ||
        (cleanNum.length > 0 && cPhone.includes(cleanNum))
      );
    });
  }, [customers, lookupInput]);

  const walkInDuplicateMatch = useMemo(
    () => (customerMode === "new" ? findCustomerByPhone(customers, walkInPhone) : undefined),
    [customers, customerMode, walkInPhone]
  );

  // Open Walk-In Modal cleanly
  const openWalkInModal = (preselectedChair?: number) => {
    const firstOpenChair =
      preselectedChair ||
      chairAssignments.find((c) => c.status === "Available")?.chairNumber ||
      1;
    setCustomerMode(customers.length > 0 ? "existing" : "new");
    setLookupInput("");
    setDetectedCustomer(null);
    setWalkInName("");
    setWalkInGender("female");
    setWalkInPhone("+91 ");
    setWalkInServices(services[0]?.name ? [services[0].name] : []);
    setCustomWalkInServiceName("");
    setCustomWalkInServicePrice(500);
    setWalkInStaff(nextUpStylist || staff[0]?.name || "House Stylist");
    setWalkInChair(firstOpenChair);
    setShowWalkInModal(true);
  };

  // Toggle multi-service selection inside Check-in modal
  const handleToggleWalkInService = (srvName: string) => {
    setWalkInServices((prev) =>
      prev.includes(srvName) ? prev.filter((s) => s !== srvName) : [...prev, srvName]
    );
  };

  // Select an existing customer from database
  const handleSelectExistingCustomer = (cust: any) => {
    setDetectedCustomer(cust);
    setWalkInName(cust.name);
    setWalkInPhone(cust.phone || "+91 ");
    if (cust.preferredStaff) {
      setWalkInStaff(cust.preferredStaff);
    }
  };

  // Switch to creating a new customer (pre-filling whatever was typed in lookup)
  const handleSwitchToNewCustomer = () => {
    setCustomerMode("new");
    setDetectedCustomer(null);
    const val = lookupInput.trim();
    if (val) {
      if (/^[0-9+ ]+$/.test(val)) {
        setWalkInPhone(val.startsWith("+91 ") ? val : "+91 " + val.replace(/^\+91\s*/, ""));
        setWalkInName("");
      } else {
        setWalkInName(val);
        setWalkInPhone("+91 ");
      }
    }
  };

  // Receptionist confirms Check-in & Appoints Customer to Chair
  const handleAllotChairAndBegin = (e: React.FormEvent) => {
    e.preventDefault();

    let finalCustomerId = "";
    let finalCustomerName = "";
    let finalCustomerPhone = "";

    if (customerMode === "existing") {
      if (!detectedCustomer) {
        showToast("Please select an existing customer from the database or create a new one", "warning");
        return;
      }
      finalCustomerId = detectedCustomer.id;
      finalCustomerName = detectedCustomer.name;
      finalCustomerPhone = detectedCustomer.phone || "";
    } else {
      const cleanName = walkInName.trim();
      const cleanPhone = walkInPhone.trim();
      if (!cleanName) {
        showToast("Please enter the customer's full name", "warning");
        return;
      }
      if (cleanPhone.replace(/[^0-9]/g, "").length < 10) {
        showToast("Please enter a valid 10-digit phone number", "warning");
        return;
      }

      // Create new customer right into CRM database
      const created = addCustomer({
        ...(effectiveBranchId ? { branchId: effectiveBranchId } : {}),
        name: cleanName,
        gender: walkInGender,
        phone: cleanPhone,
        preferredStaff: walkInStaff,
        tags: ["Walk-In"],
      });
      finalCustomerId = created.id;
      finalCustomerName = created.name;
      finalCustomerPhone = created.phone;
    }

    // Resolve selected services
    const selectedServiceObjects = services.filter((s) => walkInServices.includes(s.name));
    let combinedServiceName = "";
    let totalPrice = 0;
    let totalDuration = 0;
    let firstServiceId = "srv_custom";
    let servicesListPayload: any[] = [];

    if (selectedServiceObjects.length > 0) {
      combinedServiceName = selectedServiceObjects.map((s) => s.name).join(" + ");
      totalPrice = selectedServiceObjects.reduce((acc, s) => acc + (s.price || 0), 0);
      totalDuration = selectedServiceObjects.reduce((acc, s) => acc + (s.durationMinutes || 30), 0);
      firstServiceId = selectedServiceObjects[0].id;
      servicesListPayload = selectedServiceObjects.map((s) => ({
        name: s.name,
        price: s.price,
        durationMinutes: s.durationMinutes,
        staffName: walkInStaff,
      }));
    } else if (customWalkInServiceName.trim()) {
      combinedServiceName = customWalkInServiceName.trim();
      totalPrice = customWalkInServicePrice || 500;
      totalDuration = 30;
      servicesListPayload = [
        {
          name: combinedServiceName,
          price: totalPrice,
          durationMinutes: 30,
          staffName: walkInStaff,
        },
      ];
    } else {
      showToast("Please select at least one service", "warning");
      return;
    }

    const matchedStaff = staff.find((s) => s.name === walkInStaff) || staff[0];
    const nowDt = new Date();
    const endDt = new Date(nowDt.getTime() + Math.max(15, totalDuration) * 60000);
    const nowTime = nowDt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
    const computedEndTime = endDt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });

    const newAptData = {
      ...(effectiveBranchId ? { branchId: effectiveBranchId } : {}),
      customerId: finalCustomerId,
      customerName: finalCustomerName,
      customerPhone: finalCustomerPhone,
      serviceId: firstServiceId,
      serviceName: combinedServiceName,
      servicesList: servicesListPayload,
      staffId: matchedStaff?.id || "",
      staffName: walkInStaff || matchedStaff?.name || "",
      date: nowDt.toISOString().split("T")[0],
      startTime: nowTime,
      time: nowTime,
      endTime: computedEndTime,
      durationMinutes: totalDuration,
      price: totalPrice,
      status: "In-Service",
      notes: `Seated at Chair #${walkInChair}`,
      chairNumber: walkInChair,
    };

    bookAppointment(newAptData);
    setShowWalkInModal(false);
    showToast(`${finalCustomerName} appointed to Chair #${walkInChair} (${combinedServiceName})!`);
  };

  // Quick seat a waiting customer directly from chair panel
  const handleQuickSeatWaiting = (chairNum: number) => {
    if (waitingVisits.length === 0) {
      showToast("No waiting customers in the queue.", "info");
      return;
    }
    const firstWaiting = waitingVisits[0];
    updateAppointmentStatus(firstWaiting.id, "In-Service", chairNum);
    showToast(`${firstWaiting.customerName} seated at Chair ${chairNum}!`);
  };

  // Open "Fill Services Taken" Modal
  const handleOpenServicesModal = (apt: any) => {
    setServiceModalApt(apt);
    const existingList =
      Array.isArray(apt.servicesList) && apt.servicesList.length > 0
        ? apt.servicesList.map((item: any) => {
            const matchedSrv = services.find(
              (s) =>
                (item.serviceId && s.id === item.serviceId) ||
                s.name.trim().toLowerCase() === String(item.name || "").trim().toLowerCase()
            );
            const matchedStaff = staff.find(
              (st) =>
                (item.staffId && st.id === item.staffId) ||
                st.name.trim().toLowerCase() === String(item.staffName || apt.staffName || "").trim().toLowerCase()
            );
            return {
              serviceId: item.serviceId || item.id || matchedSrv?.id,
              name: item.name,
              price: Number(item.price ?? matchedSrv?.price ?? 0),
              durationMinutes: Number(item.durationMinutes ?? matchedSrv?.durationMinutes ?? 30),
              staffId: item.staffId || matchedStaff?.id || apt.staffId || "",
              staffName: item.staffName || matchedStaff?.name || apt.staffName || "",
              status: item.status || "in_service",
            };
          })
        : [
            {
              serviceId: apt.serviceId,
              name: apt.serviceName,
              price: Number(apt.price ?? 0),
              durationMinutes: Number(apt.durationMinutes ?? 30),
              staffId: apt.staffId || "",
              staffName: apt.staffName || "",
              status: "in_service",
            },
          ];
    setSelectedServiceItems(existingList);
  };

  const handleToggleService = (srv: any) => {
    const srvName = srv.name;
    const exists = selectedServiceItems.some(
      (item) => item.name.trim().toLowerCase() === srvName.trim().toLowerCase()
    );
    if (exists) {
      if (selectedServiceItems.length > 1) {
        setSelectedServiceItems(
          selectedServiceItems.filter(
            (item) => item.name.trim().toLowerCase() !== srvName.trim().toLowerCase()
          )
        );
      }
      return;
    }
    const defaultStaff =
      staff.find(
        (st) =>
          st.id === serviceModalApt?.staffId ||
          st.name.trim().toLowerCase() === String(serviceModalApt?.staffName || "").trim().toLowerCase()
      ) || staff[0];
    setSelectedServiceItems([
      ...selectedServiceItems,
      {
        serviceId: srv.id,
        name: srv.name,
        price: Number(srv.price ?? 0),
        durationMinutes: Number(srv.durationMinutes ?? 30),
        staffId: serviceModalApt?.staffId || defaultStaff?.id || "",
        staffName: serviceModalApt?.staffName || defaultStaff?.name || "",
        status: "in_service",
      },
    ]);
  };

  const handleUpdateServiceItemStylist = (index: number, staffIdVal: string) => {
    const matched = staff.find((st) => st.id === staffIdVal);
    if (!matched) return;
    setSelectedServiceItems((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, staffId: matched.id, staffName: matched.name } : item
      )
    );
  };

  // Save selected services and go directly to billing
  const handleSaveServicesAndProceedToBill = () => {
    if (!serviceModalApt) return;
    const totalCalc = Math.round(
      selectedServiceItems.reduce((acc, item) => acc + Number(item.price ?? 0), 0) * 100
    ) / 100;
    const totalDuration = selectedServiceItems.reduce(
      (acc, item) => acc + Number(item.durationMinutes ?? 30),
      0
    );
    const combinedName = selectedServiceItems.map((item) => item.name).join(" + ");

    updateAppointment(serviceModalApt.id, {
      serviceName: combinedName,
      price: totalCalc,
      durationMinutes: totalDuration,
      servicesList: selectedServiceItems,
    });

    const updatedApt = {
      ...serviceModalApt,
      serviceName: combinedName,
      price: totalCalc,
      durationMinutes: totalDuration,
      servicesList: selectedServiceItems,
    };

    setServiceModalApt(null);
    handleOpenBillingModal(updatedApt);
  };

  const [billingCustomer, setBillingCustomer] = useState<any>(null);

  // Open Billing Modal
  const handleOpenBillingModal = (apt: any) => {
    const isStaffOnly = normalizeRole(user?.role) === "SALON_STAFF";
    const activeBr = branches.find((b: any) => b.id === effectiveBranchId) as any;
    const effMode = normalizeBillingMode(
      activeBr?.effectiveBillingMode ||
        activeBr?.billingMode ||
        (user as any)?.effectiveBillingMode ||
        (salon as any)?.effectiveBillingMode ||
        (salon as any)?.billingMode
    );
    if (isStaffOnly && effMode !== "staff_self_billing") {
      showToast("Checkout at this branch is handled by the Front Desk Receptionist.", "error");
      return;
    }
    setBillingApt(apt);
    setFinalBillAmount(apt.price);
    setUpiAmount(apt.price);
    setCashAmount(0);
    setPayMethod("UPI");
    const cust = customers.find(
      (c) =>
        c.name.toLowerCase() === apt.customerName.toLowerCase() ||
        c.phone.replace(/[^0-9]/g, "") === apt.customerPhone.replace(/[^0-9]/g, "")
    );
    setBillingCustomer(cust || null);
  };

  // Generate dynamic counter UPI QR
  useEffect(() => {
    const effUpi = payMethod === "Split" ? upiAmount : payMethod === "UPI" ? finalBillAmount : 0;
    if (billingApt && effUpi > 0 && salon.upiId) {
      const vpa = salon.upiId.trim();
      const payeeName = salon.paymentSettings?.upiPayeeName || salon.name;
      const ref = `BC-FD-${Date.now().toString().slice(-6)}`;
      const uri = `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(payeeName)}&am=${effUpi.toFixed(2)}&cu=INR&tn=${encodeURIComponent(ref)}`;
      QRCode.toDataURL(uri, { width: 180, margin: 1, color: { dark: "#000000", light: "#FFFFFF" } })
        .then(setDynamicUpiQrUrl)
        .catch(() => setDynamicUpiQrUrl(""));
    } else {
      setDynamicUpiQrUrl("");
    }
  }, [billingApt, payMethod, upiAmount, finalBillAmount, salon.upiId, salon.paymentSettings?.upiPayeeName, salon.name]);

  // Handle Split amounts
  const handleCashChange = (val: number) => {
    setCashAmount(val);
  };

  const handleUpiChange = (val: number) => {
    setUpiAmount(val);
  };

  // Receptionist finishes bill & triggers WhatsApp Thank You
  const handleCompleteBillAndSendWhatsApp = () => {
    if (!billingApt) return;

    const visitItems =
      Array.isArray(billingApt.servicesList) && billingApt.servicesList.length > 0
        ? billingApt.servicesList
        : [
            {
              serviceId: billingApt.serviceId || "",
              name: billingApt.serviceName,
              price: Number(billingApt.price ?? finalBillAmount ?? 0),
              staffId: billingApt.staffId,
              staffName: billingApt.staffName,
            },
          ];

    const rawItemsSubtotal =
      Math.round(
        visitItems.reduce((sum: number, it: any) => sum + Number(it.price ?? 0), 0) * 100
      ) / 100;
    const isSingleCustomScale =
      visitItems.length === 1 && finalBillAmount > rawItemsSubtotal;
    const scaleFactor =
      !isSingleCustomScale &&
      visitItems.length > 1 &&
      finalBillAmount > rawItemsSubtotal &&
      rawItemsSubtotal > 0
        ? finalBillAmount / rawItemsSubtotal
        : 1;

    const invoiceItems = visitItems.map((it: any) => {
      const normalizedName = String(it.name || "").trim().toLowerCase();
      const matchedSrv = services.find(
        (s) =>
          (it.serviceId && s.id === it.serviceId) ||
          s.name.trim().toLowerCase() === normalizedName
      );
      const matchedStaff = staff.find(
        (st) =>
          (it.staffId && st.id === it.staffId) ||
          st.name.trim().toLowerCase() ===
            String(it.staffName || billingApt.staffName || "").trim().toLowerCase()
      );
      const basePrice = isSingleCustomScale
        ? finalBillAmount
        : Math.round(Number(it.price ?? matchedSrv?.price ?? 0) * scaleFactor * 100) / 100;
      return {
        id: matchedSrv?.id || it.serviceId || billingApt.serviceId || "",
        name: it.name,
        type: "service",
        price: basePrice,
        quantity: 1,
        staffId: matchedStaff?.id || it.staffId || billingApt.staffId || "",
        staffName: matchedStaff?.name || it.staffName || billingApt.staffName || "",
      };
    });

    const itemsSubtotal =
      Math.round(
        invoiceItems.reduce((sum: number, it: any) => sum + Number(it.price ?? 0) * (it.quantity || 1), 0) *
          100
      ) / 100;
    const discountVal =
      itemsSubtotal > finalBillAmount
        ? Math.round((itemsSubtotal - finalBillAmount) * 100) / 100
        : 0;
    const uniqueStylists = Array.from(
      new Set(
        invoiceItems
          .map((it: any) => String(it.staffName || "").trim())
          .filter(Boolean)
      )
    );
    const combinedStylistNames =
      uniqueStylists.length > 0 ? uniqueStylists.join(", ") : billingApt.staffName;

    createInvoice({
      ...(effectiveBranchId ? { branchId: effectiveBranchId } : {}),
      appointmentId: billingApt.id,
      customerId: billingCustomer?.id,
      customerName: billingApt.customerName,
      customerPhone: billingApt.customerPhone,
      staffId: invoiceItems[0]?.staffId || billingApt.staffId,
      staffName: combinedStylistNames,
      items: invoiceItems,
      subtotal: itemsSubtotal,
      discount: discountVal,
      discountAmount: discountVal,
      taxPercent: 0,
      gstAmount: 0,
      cgst: 0,
      sgst: 0,
      total: finalBillAmount,
      grandTotal: finalBillAmount,
      paymentMethod: payMethod,
      splitDetails:
        payMethod === "Split"
          ? { cash: cashAmount, upi: upiAmount }
          : undefined,
      paymentBreakdown:
        payMethod === "Split"
          ? { cash: cashAmount, upi: upiAmount }
          : undefined,
      status: "paid",
    });

    updateAppointmentStatus(billingApt.id, "Completed");

    const rawDigits = (billingApt.customerPhone || "").replace(/[^0-9]/g, "");
    const cleanPhone = rawDigits.length === 10 ? `91${rawDigits}` : rawDigits;
    const origin = typeof window !== "undefined" ? window.location.origin : "https://ruvexisolutions.com";
    const feedbackUrl = `${origin}/feedback?salon=${encodeURIComponent(
      salon.slug || ""
    )}&name=${encodeURIComponent(billingApt.customerName)}&phone=${encodeURIComponent(
      cleanPhone
    )}&staff=${encodeURIComponent(combinedStylistNames)}&service=${encodeURIComponent(
      billingApt.serviceName
    )}`;

    const messageText = `Hi ${billingApt.customerName}! ✨ Thank you for visiting ${salon.name} today.

🧾 Bill: ${formatCurrency(finalBillAmount)} received via ${payMethod} for ${billingApt.serviceName}.
💇 Stylist${uniqueStylists.length > 1 ? "s" : ""}: ${combinedStylistNames}

⭐ How was your service by ${combinedStylistNames}?
Tap here to rate in 10 seconds:
👉 ${feedbackUrl}

We look forward to seeing you again soon! 💇‍♀️✨`;

    setWhatsappSentModal({
      customerName: billingApt.customerName,
      phone: cleanPhone,
      amount: finalBillAmount,
      services: billingApt.serviceName,
      messageText,
    });

    setBillingApt(null);
    showToast(`Payment of ${formatCurrency(finalBillAmount)} recorded!`);
  };

  const maskPhone = (phone?: string) => {
    if (!phone) return "";
    const clean = phone.trim();
    if (clean.length < 8) return clean;
    return clean.slice(0, 7) + "••••" + clean.slice(-2);
  };

  return (
    <div className="space-y-5 text-[#36251D]">
      {/* ============================================================ */}
      {/* 1. COMPACT TOP BANNER (Reduced by ~25%) */}
      {/* ============================================================ */}
      <section
        aria-label="Front Desk Terminal Header"
        className="relative overflow-hidden bg-[#FBF8F2] border border-[#D9C8B3] p-5 sm:p-6 rounded-2xl shadow-sm"
      >
        <div
          className="absolute top-0 right-0 w-64 h-64 bg-[#36251D]/[0.03] rounded-full blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Left: Logo + Brand info */}
          <div className="flex items-center gap-4">
            {/* Salon Logo Space */}
            <div className="shrink-0">
              {(salon as any).logoUrl ? (
                <img
                  src={(salon as any).logoUrl}
                  alt={`${salon.name} logo`}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-[#D9C8B3] shadow-md"
                />
              ) : (
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#1A1A0E] border border-[#36251D]/30 flex items-center justify-center shadow-md">
                  <span className="text-[#36251D] font-black text-xl sm:text-2xl leading-none select-none">
                    {(salon.name || "S")
                      .split(" ")
                      .map((w: string) => w[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </span>
                </div>
              )}
            </div>

            {/* Brand text */}
            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#36251D] leading-tight">
                {salon.name || "Your Salon"}
              </h1>
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#756257]">
                Front Desk
              </p>
              <p className="text-xs sm:text-sm text-[#756257] font-normal max-w-xl">
                Manage arrivals, services, and checkout in one place.
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2.5 sm:self-center">
            <button
              onClick={() => openWalkInModal()}
              className="px-4 py-2.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-semibold text-xs rounded-xl shadow-sm transition-colors flex items-center gap-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#36251D]/40"
              title="Add Walk-in Customer (Press N)"
            >
              <Plus className="w-4 h-4 text-[#F2E7D5]" />
              <span>Add Walk-in Customer</span>
              <kbd className="hidden md:inline-block px-1.5 py-0.5 text-[9px] font-mono bg-black/15 text-[#F2E7D5] rounded border border-black/10 font-bold">
                N
              </kbd>
            </button>

            <button
              onClick={() => onNavigateTab("pos")}
              className="px-4 py-2.5 bg-[#E8D8C4] hover:bg-[#1E1E1E] text-[#36251D] font-medium text-xs rounded-xl border border-[#D9C8B3] hover:border-[#36251D]/40 transition-colors flex items-center gap-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#36251D]/20"
            >
              <Receipt className="w-4 h-4 text-[#36251D]" />
              <span>Quick Bill</span>
            </button>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 2. OPERATIONAL STATUS CARDS */}
      {/* ============================================================ */}
      <section aria-label="Operational Status Counters" className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {/* Waiting Card */}
        <div
          onClick={() => setFilterStatus(filterStatus === "Waiting" ? "All" : "Waiting")}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              setFilterStatus(filterStatus === "Waiting" ? "All" : "Waiting");
            }
          }}
          className={`bg-[#E8D8C4] p-4 sm:p-5 rounded-2xl cursor-pointer border transition-all ${
            filterStatus === "Waiting"
              ? "border-[#60A5FA] bg-[#E8D8C4] ring-1 ring-[#60A5FA]/30"
              : "border-[#D9C8B3] hover:border-[#3F3F46]"
          }`}
          title="Filter queue by waiting customers"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#756257]">
              WAITING
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#60A5FA]" aria-hidden="true" />
          </div>
          <div className="text-2xl sm:text-3xl font-semibold text-[#36251D] mt-2 tabular-nums">
            {waitingCount}
          </div>
          <p className="text-xs text-[#756257] font-normal mt-1">Ready to be seated</p>
        </div>

        {/* In Service Card */}
        <div
          onClick={() => setFilterStatus(filterStatus === "In-Service" ? "All" : "In-Service")}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              setFilterStatus(filterStatus === "In-Service" ? "All" : "In-Service");
            }
          }}
          className={`bg-[#E8D8C4] p-4 sm:p-5 rounded-2xl cursor-pointer border transition-all ${
            filterStatus === "In-Service"
              ? "border-[#36251D] bg-[#E8D8C4] ring-1 ring-[#36251D]/30"
              : "border-[#D9C8B3] hover:border-[#3F3F46]"
          }`}
          title="Filter queue by customers currently receiving services"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#756257]">
              IN SERVICE
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#36251D] animate-pulse" aria-hidden="true" />
          </div>
          <div className="text-2xl sm:text-3xl font-semibold text-[#36251D] mt-2 tabular-nums">
            {inServiceCount}
          </div>
          <p className="text-xs text-[#756257] font-normal mt-1">Services in progress</p>
        </div>

        {/* Completed Today Card */}
        <div
          onClick={() => setFilterStatus(filterStatus === "Completed" ? "All" : "Completed")}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              setFilterStatus(filterStatus === "Completed" ? "All" : "Completed");
            }
          }}
          className={`bg-[#E8D8C4] p-4 sm:p-5 rounded-2xl cursor-pointer border transition-all ${
            filterStatus === "Completed"
              ? "border-[#10B981] bg-[#E8D8C4] ring-1 ring-[#10B981]/30"
              : "border-[#D9C8B3] hover:border-[#3F3F46]"
          }`}
          title="Filter queue by today's completed visits"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#756257]">
              COMPLETED TODAY
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" aria-hidden="true" />
          </div>
          <div className="text-2xl sm:text-3xl font-semibold text-[#10B981] mt-2 tabular-nums">
            {completedCount}
          </div>
          <p className="text-xs text-[#756257] font-normal mt-1">View completed visits</p>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 3. MAIN DESK SPLIT: CUSTOMER QUEUE (70%) + CHAIR BOARD (30%) */}
      {/* ============================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left ~70%: Customer Queue (Dominant Work Area) */}
        <section aria-label="Customer Queue" className="lg:col-span-8 space-y-4">
          <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-5 sm:p-6 rounded-2xl space-y-4">
            {/* Queue Header & Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#D9C8B3]">
              <div>
                <h2 className="text-lg font-semibold text-[#36251D] tracking-tight">
                  Customer Queue
                </h2>
                <p className="text-xs text-[#756257]">
                  Track arrivals, service progress, and checkout.
                </p>
              </div>

              {/* Search Bar */}
              <div className="relative max-w-xs w-full">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#9A8678]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search customer, stylist (Press /)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-9 py-2 text-xs bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D] focus:ring-1 focus:ring-[#36251D]"
                />
                {!searchQuery && (
                  <kbd className="hidden sm:block absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[9px] font-mono bg-[#E8D8C4] text-[#9A8678] rounded border border-[#D9C8B3] pointer-events-none">
                    /
                  </kbd>
                )}
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9A8678] hover:text-[#36251D]"
                    title="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Status Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 pb-1">
              {(["All", "Waiting", "In-Service", "Ready for Billing", "Completed"] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setFilterStatus(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                    filterStatus === st
                      ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D] font-semibold"
                      : "bg-[#FBF8F2] text-[#756257] border-[#D9C8B3] hover:text-[#36251D] hover:border-[#3F3F46]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {/* Queue Rows */}
            {filteredAppointments.length === 0 ? (
              searchQuery || filterStatus !== "All" ? (
                /* Empty Filter Result State */
                <div className="text-center py-12 px-4 space-y-3">
                  <div className="w-10 h-10 rounded-full bg-[#FBF8F2] border border-[#D9C8B3] text-[#9A8678] mx-auto flex items-center justify-center">
                    <Filter className="w-4 h-4" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-medium text-[#36251D]">No customers match this filter</h3>
                    <p className="text-xs text-[#756257]">Try adjusting your search query or reset the filter status.</p>
                  </div>
                  <button
                    onClick={() => {
                      setFilterStatus("All");
                      setSearchQuery("");
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8D8C4] border border-[#D9C8B3] text-xs text-[#36251D] hover:bg-[#D9C8B3] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Clear Filter</span>
                  </button>
                </div>
              ) : (
                /* Empty Queue State */
                <div className="text-center py-12 px-4 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#FBF8F2] border border-[#D9C8B3] text-[#36251D] mx-auto flex items-center justify-center shadow-sm">
                    <Armchair className="w-6 h-6" />
                  </div>
                  <div className="space-y-1 max-w-sm mx-auto">
                    <h3 className="text-base font-semibold text-[#36251D]">No customers in the queue</h3>
                    <p className="text-xs text-[#756257] leading-relaxed">
                      Add a walk-in customer or check in an existing appointment to get started.
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2.5 pt-1">
                    <button
                      onClick={() => openWalkInModal()}
                      className="px-4 py-2 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-semibold text-xs rounded-xl shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Walk-in Customer</span>
                    </button>
                    <button
                      onClick={() => onNavigateTab("calendar")}
                      className="px-4 py-2 bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] border border-[#D9C8B3] font-medium text-xs rounded-xl transition-colors cursor-pointer"
                    >
                      View Appointments
                    </button>
                  </div>
                </div>
              )
            ) : (
              <div className="space-y-2.5">
                {filteredAppointments.map((apt) => {
                  const isInChair = apt.status === "In-Service" || (apt.status as string) === "in_service";
                  const isWaiting = apt.status === "Confirmed" || (apt.status as string) === "waiting";
                  const isDone = apt.status === "Completed" || (apt.status as string) === "completed";

                  return (
                    <div
                      key={apt.id}
                      className={`p-3.5 sm:p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${
                        isInChair
                          ? "bg-[#E8D8C4] border-[#36251D]/30 hover:border-[#36251D]/50"
                          : isWaiting
                          ? "bg-[#E8D8C4] border-[#60A5FA]/30 hover:border-[#60A5FA]/50"
                          : "bg-[#FBF8F2] border-[#D9C8B3] opacity-80"
                      }`}
                    >
                      {/* Left: Customer Info */}
                      <div className="flex items-start gap-3 min-w-0">
                        {(() => {
                          const matchedCust = customers.find(
                            (c) =>
                              c.id === apt.customerId ||
                              (apt.customerPhone && c.phone === apt.customerPhone)
                          );
                          return (
                            <div
                              className={`w-10 h-10 rounded-xl overflow-hidden shrink-0 mt-0.5 border ${
                                isInChair
                                  ? "border-[#36251D]/50 ring-2 ring-[#36251D]/20"
                                  : isWaiting
                                  ? "border-[#60A5FA]/50 ring-2 ring-[#60A5FA]/20"
                                  : "border-[#10B981]/50"
                              }`}
                            >
                              <img
                                src={getCustomerAvatarSrc((apt as any).customerGender || matchedCust?.gender)}
                                alt={apt.customerName}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          );
                        })()}

                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm text-[#36251D] truncate">
                              {apt.customerName}
                            </span>
                            <span
                              className={`text-[9px] font-mono px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                isInChair
                                  ? "bg-[#36251D]/15 text-[#36251D] border border-[#36251D]/30"
                                  : isWaiting
                                  ? "bg-[#60A5FA]/15 text-[#60A5FA] border border-[#60A5FA]/30"
                                  : "bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30"
                              }`}
                            >
                              {isInChair ? "In Service" : isWaiting ? "Waiting" : "Completed"}
                            </span>
                            {isWaiting && (() => {
                              const waitIdx = waitingVisits.findIndex((w) => w.id === apt.id);
                              const estWait = availableChairsCount > 0 && waitIdx < availableChairsCount
                                ? 0
                                : Math.max(5, (waitIdx + 1) * 12);
                              return (
                                <span className="text-[10px] font-mono text-[#36251D] bg-[#36251D]/10 px-2 py-0.5 rounded border border-[#36251D]/25 flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-[#36251D]" />
                                  {estWait === 0 ? "Chair Ready · Seat Now" : `Est. Wait: ~${estWait}m`}
                                </span>
                              );
                            })()}
                            <span className="text-[10px] text-[#9A8678] font-mono">
                              {apt.notes?.includes("Walk-in") ? "Walk-in" : "Appointment"}
                            </span>
                          </div>

                          <div className="text-xs text-[#756257] flex flex-wrap items-center gap-1.5">
                            {Array.isArray(apt.servicesList) && apt.servicesList.length > 1 ? (
                              <>
                                <div className="flex flex-wrap items-center gap-1">
                                  {apt.servicesList.map((sItem: any, sIdx: number) => (
                                    <span
                                      key={`${apt.id}_srv_${sIdx}`}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FBF8F2] border border-[#D9C8B3] text-[11px] text-[#36251D]"
                                    >
                                      <span className="font-medium">{sItem.name}</span>
                                      <span className="text-[#9A8678]">({sItem.staffName || apt.staffName})</span>
                                      {sItem.status === "done" && (
                                        <span className="text-[9px] text-[#10B981] font-mono">✓</span>
                                      )}
                                    </span>
                                  ))}
                                </div>
                                <span>•</span>
                                <span className="font-mono text-[#36251D] font-semibold">
                                  {formatCurrency(apt.price)}
                                </span>
                              </>
                            ) : (
                              <>
                                <span className="text-[#36251D]">{apt.serviceName}</span>
                                <span>•</span>
                                <span>Stylist: <span className="text-[#36251D] font-medium">{apt.staffName}</span></span>
                                <span>•</span>
                                <span className="font-mono text-[#36251D]">{formatCurrency(apt.price)}</span>
                              </>
                            )}
                          </div>

                          <div className="text-[11px] text-[#9A8678] flex items-center gap-2 font-mono">
                            <span>{maskPhone(apt.customerPhone)}</span>
                            <span>•</span>
                            <span>Arrival: {apt.time || "10:30 AM"}</span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Contextual Operational Actions */}
                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        {/* WAITING ACTION: Seat Customer & WhatsApp Buzz */}
                        {isWaiting && (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => sendChairReadyWhatsApp(apt)}
                              className="px-2.5 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                              title="Buzz client on WhatsApp: Your chair is ready!"
                            >
                              <BellRing className="w-3.5 h-3.5" />
                              <span>{apt.buzzedAt ? `Buzzed (${apt.buzzedAt})` : "WhatsApp Buzz"}</span>
                            </button>

                            <button
                              onClick={() => {
                                updateAppointmentStatus(apt.id, "In-Service");
                                showToast(`${apt.customerName} seated in chair with ${apt.staffName}!`);
                              }}
                              className="px-3.5 py-1.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-semibold text-xs rounded-lg shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                              <PlayCircle className="w-3.5 h-3.5" />
                              <span>Seat Customer</span>
                            </button>
                          </div>
                        )}

                        {/* IN-SERVICE ACTIONS: Add-on, Manage Services & Generate Bill */}
                        {isInChair && (
                          <>
                            <button
                              onClick={() => {
                                setInChairAddonApt(apt);
                                setAddonServiceName(services[0]?.name || "");
                                setAddonStaffName(apt.staffName);
                              }}
                              className="px-2.5 py-1.5 bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 border border-purple-500/30 font-medium text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                              title="Upsell / Append an extra service in-chair"
                            >
                              <Plus className="w-3.5 h-3.5 text-purple-400" />
                              <span>Add-on</span>
                            </button>

                            <button
                              onClick={() => handleOpenServicesModal(apt)}
                              className="px-3 py-1.5 bg-[#FBF8F2] hover:bg-[#1A1A1A] text-[#36251D] border border-[#D9C8B3] font-medium text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                              title="Add or update services performed"
                            >
                              <Scissors className="w-3.5 h-3.5 text-[#756257]" />
                              <span>Services</span>
                            </button>

                            <button
                              onClick={() => handleOpenBillingModal(apt)}
                              className="px-3.5 py-1.5 bg-[#10B981] hover:bg-[#0D9468] text-[#F2E7D5] font-semibold text-xs rounded-lg shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5 text-[#F2E7D5]" />
                              <span>Generate Bill</span>
                            </button>
                          </>
                        )}

                        {/* COMPLETED ACTIONS: View / Resend WhatsApp Receipt */}
                        {isDone && (
                          <button
                            onClick={() => {
                              const rawDigits = (apt.customerPhone || "").replace(/[^0-9]/g, "");
                              if (!rawDigits || rawDigits.length < 10) {
                                showToast("No valid client WhatsApp number on this booking.", "info");
                                return;
                              }
                              const cleanPhone = rawDigits.length === 10 ? `91${rawDigits}` : rawDigits;
                              const msg = `Hi ${apt.customerName}! ✨ Thank you for visiting ${salon.name}. We hope you loved your styling by ${apt.staffName}! See you again soon! 💇‍♀️`;
                              window.open(
                                `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`,
                                "_blank"
                              );
                            }}
                            className="px-3 py-1.5 bg-[#FBF8F2] hover:bg-[#1A1A1A] text-[#10B981] font-mono text-xs rounded-lg border border-[#D9C8B3] hover:border-[#10B981]/40 transition-colors flex items-center gap-1.5 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>WhatsApp Receipt</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Right ~30%: Actionable Chair Availability Panel */}
        <aside aria-label="Chair Availability Board" className="lg:col-span-4 space-y-4">
          <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-5 rounded-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
              <div>
                <h3 className="text-base font-semibold text-[#36251D]">Chair Availability</h3>
                <p className="text-[11px] text-[#756257] font-mono mt-0.5">
                  {availableChairsCount} Available · {occupiedChairsCount} Occupied · {totalChairs} Total
                </p>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#FBF8F2] text-[#10B981] border border-[#D9C8B3]">
                Live Floor
              </span>
            </div>

            {/* Chair Visual Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              {chairAssignments.map((chair) => {
                const isAvail = chair.status === "Available";
                const isOcc = chair.status === "Occupied";

                return (
                  <div
                    key={chair.chairNumber}
                    onClick={() => {
                      if (isAvail) {
                        if (waitingVisits.length > 0) {
                          handleQuickSeatWaiting(chair.chairNumber);
                        } else {
                          openWalkInModal(chair.chairNumber);
                        }
                      } else {
                        setSelectedChairDetail(chair);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    className={`p-3 rounded-xl border transition-all text-left cursor-pointer ${
                      isOcc
                        ? "bg-[#E8D8C4] border-[#36251D]/40 hover:border-[#36251D]"
                        : isAvail
                        ? "bg-[#E8D8C4] border-[#10B981]/30 hover:border-[#10B981]"
                        : "bg-[#FBF8F2] border-[#D9C8B3] opacity-60"
                    }`}
                    title={
                      isAvail && waitingVisits.length > 0
                        ? `Click to seat next waiting client at Chair ${chair.chairNumber}`
                        : `Chair ${chair.chairNumber}: ${chair.status}`
                    }
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <Armchair
                          className={`w-3.5 h-3.5 ${
                            isOcc ? "text-[#36251D]" : isAvail ? "text-[#10B981]" : "text-[#9A8678]"
                          }`}
                        />
                        <span className="font-semibold text-xs text-[#36251D]">
                          Chair #{chair.chairNumber}
                        </span>
                      </div>
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isOcc ? "bg-[#36251D] animate-pulse" : isAvail ? "bg-[#10B981]" : "bg-[#71717A]"
                        }`}
                        aria-hidden="true"
                      />
                    </div>

                    <div className="text-[11px] leading-tight">
                      {isOcc ? (
                        <>
                          <div className="text-[#36251D] font-medium truncate">
                            {chair.appointment?.customerName || "In Service"}
                          </div>
                          <div className="text-[#9A8678] text-[10px] truncate mt-0.5">
                            Stylist: {chair.stylist || "Assigned"}
                          </div>
                        </>
                      ) : isAvail ? (
                        <>
                          <div className="text-[#10B981] font-medium">Available</div>
                          <div className="text-[#9A8678] text-[10px] truncate mt-0.5">
                            {waitingVisits.length > 0 ? "Click to seat waiting" : "Ready for client"}
                          </div>
                        </>
                      ) : (
                        <div className="text-[#9A8678]">Unavailable</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Feature 2: Fair Stylist Turn Queue & Floor Equity */}
            <div className="pt-2 border-t border-[#D9C8B3] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678] flex items-center gap-1">
                  <ArrowUpDown className="w-3 h-3 text-[#36251D]" /> Fair Turn Rotation
                </span>
                <span className="text-[9px] font-mono text-[#36251D] bg-[#36251D]/10 px-1.5 py-0.5 rounded border border-[#36251D]/20">
                  Floor Equity
                </span>
              </div>
              <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                {staff.map((s) => {
                  const isBusy = busyStaffNames.includes(s.name);
                  const isClockedIn = s.status === "clocked_in" || s.isClockedIn;
                  const turns = stylistTurns[s.name] || 0;
                  const isNextUp = nextUpStylist === s.name && !isBusy && isClockedIn;

                  return (
                    <div
                      key={s.id}
                      className={`p-2 rounded-lg border flex items-center justify-between text-xs transition-colors ${
                        isNextUp
                          ? "bg-amber-500/10 border-amber-500/40 ring-1 ring-amber-500/30"
                          : "bg-[#FBF8F2] border-[#D9C8B3]"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-md bg-[#E8D8C4] border border-[#D9C8B3] flex items-center justify-center text-[10px] font-bold text-[#36251D]">
                          {s.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-[#36251D] truncate text-[11px]">{s.name}</span>
                            {isNextUp && (
                              <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-amber-400 text-slate-950">
                                Next Up
                              </span>
                            )}
                          </div>
                          <div className="text-[9px] text-[#9A8678] truncate font-mono">
                            {turns} turns today • {s.specialty?.[0] || s.role}
                          </div>
                        </div>
                      </div>

                      <div>
                        {isBusy ? (
                          <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-[#36251D]/15 text-[#36251D] border border-[#36251D]/30">
                            In Service
                          </span>
                        ) : isClockedIn ? (
                          <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30">
                            Available
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono text-[#9A8678]">
                            Off Shift
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* ============================================================ */}
      {/* MODAL 1: CUSTOMER ENTERS SALON (EXISTING DB vs NEW + SERVICES + CHAIR) */}
      {/* ============================================================ */}
      {showWalkInModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
              <div>
                <h3 className="text-lg font-semibold text-[#36251D]">
                  Front Desk Customer Check-In
                </h3>
                <p className="text-xs text-[#756257]">
                  Select an existing customer or create a new one, pick services, and appoint to a chair.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowWalkInModal(false)}
                className="w-8 h-8 rounded-xl bg-[#FBF8F2] hover:bg-[#1A1A1A] text-[#9A8678] hover:text-[#36251D] border border-[#D9C8B3] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step 1: Ask Existing Customer vs New Customer */}
            <div className="space-y-2">
              <label className="text-[11px] font-mono uppercase tracking-wider text-[#756257] block">
                1. Existing Customer or New Customer?
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl">
                <button
                  type="button"
                  onClick={() => setCustomerMode("existing")}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    customerMode === "existing"
                      ? "bg-[#36251D] text-[#F2E7D5] shadow-sm font-bold"
                      : "text-[#756257] hover:text-[#36251D]"
                  }`}
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Existing Customer ({customers.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomerMode("new");
                    setDetectedCustomer(null);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    customerMode === "new"
                      ? "bg-[#60A5FA] text-[#F2E7D5] shadow-sm font-bold"
                      : "text-[#756257] hover:text-[#36251D]"
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Customer</span>
                </button>
              </div>
            </div>

            {/* MODE A: EXISTING CUSTOMER FROM DATABASE */}
            {customerMode === "existing" && (
              <div className="space-y-3 animate-in fade-in">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A8678]" />
                  <input
                    type="text"
                    placeholder="Search database by name or phone number..."
                    value={lookupInput}
                    onChange={(e) => setLookupInput(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl text-xs font-medium text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D]"
                    autoFocus
                  />
                </div>

                {/* Selected Customer Banner OR Scrollable DB List */}
                {detectedCustomer ? (
                  <div className="p-3.5 rounded-xl bg-[#FBF8F2] border border-[#10B981]/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-[#10B981] font-mono text-xs font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Selected from Database</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDetectedCustomer(null)}
                        className="text-[11px] font-medium text-[#36251D] hover:underline cursor-pointer"
                      >
                        Change Customer
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-semibold text-[#36251D] flex items-center gap-2">
                          <span>{detectedCustomer.name}</span>
                          {detectedCustomer.gender && (
                            <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#E8D8C4] border border-[#D9C8B3] text-[#756257]">
                              {detectedCustomer.gender}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#756257] font-mono mt-0.5">
                          {detectedCustomer.phone} • Preferred: <span className="text-[#36251D]">{detectedCustomer.preferredStaff || "Any Stylist"}</span>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30">
                        {detectedCustomer.visitsCount || detectedCustomer.totalVisits || 0} Visits
                      </span>
                    </div>

                    {(detectedCustomer.formulaNotes?.toLowerCase().includes("allerg") ||
                      detectedCustomer.notes?.toLowerCase().includes("allerg") ||
                      detectedCustomer.formulaNotes?.toLowerCase().includes("sensit")) && (
                      <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px] flex items-start gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                        <span>{detectedCustomer.formulaNotes || detectedCustomer.notes}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl overflow-hidden">
                    {filteredDbCustomers.length > 0 ? (
                      <div className="max-h-44 overflow-y-auto divide-y divide-[#27272A]/60">
                        {filteredDbCustomers.slice(0, 20).map((cust) => (
                          <button
                            key={cust.id}
                            type="button"
                            onClick={() => handleSelectExistingCustomer(cust)}
                            className="w-full px-3.5 py-2.5 flex items-center justify-between hover:bg-[#E8D8C4] text-left transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-7 h-7 rounded-lg bg-[#E8D8C4] border border-[#D9C8B3] flex items-center justify-center text-xs font-bold text-[#36251D] shrink-0">
                                {cust.name.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-[#36251D] truncate flex items-center gap-1.5">
                                  <span>{cust.name}</span>
                                  {cust.gender && (
                                    <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-[#E8D8C4] text-[#756257] border border-[#D9C8B3]">
                                      {cust.gender}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-[#9A8678] font-mono truncate">
                                  {cust.phone || "No phone"}
                                </div>
                              </div>
                            </div>
                            <span className="text-[10px] font-mono text-[#10B981] shrink-0 ml-2">
                              Select
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="p-4 text-center space-y-2">
                        <p className="text-xs text-[#756257]">
                          {customers.length === 0
                            ? "No customers in database yet."
                            : `No existing customer found matching "${lookupInput}".`}
                        </p>
                        <button
                          type="button"
                          onClick={handleSwitchToNewCustomer}
                          className="px-3 py-1.5 rounded-lg bg-[#60A5FA]/15 text-[#60A5FA] border border-[#60A5FA]/30 hover:bg-[#60A5FA]/25 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Create New Customer Instead</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* MODE B: CREATE NEW CUSTOMER RIGHT HERE */}
            {customerMode === "new" && (
              <div className="p-4 rounded-xl bg-[#FBF8F2] border border-[#60A5FA]/40 space-y-3 animate-in fade-in">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[#60A5FA] font-mono text-xs font-semibold">
                    <User className="w-3.5 h-3.5" />
                    <span>Create New Customer</span>
                  </div>
                  <span className="text-[10px] font-mono text-[#9A8678]">Saved to CRM automatically</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#756257]">Full Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Priya Sharma"
                      value={walkInName}
                      onChange={(e) => setWalkInName(e.target.value)}
                      className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-xs text-[#36251D] focus:outline-none focus:border-[#60A5FA]"
                      autoFocus
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#756257]">Phone Number *</label>
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={walkInPhone}
                      onChange={(e) => setWalkInPhone(e.target.value)}
                      className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-xs text-[#36251D] focus:outline-none focus:border-[#60A5FA] font-mono"
                    />
                  </div>
                </div>

                {walkInDuplicateMatch && (
                  <div className="p-2.5 rounded-xl bg-[#E8D8C4] border border-[#36251D]/30 text-[11px] text-[#36251D] flex items-center justify-between gap-2">
                    <span>
                      Existing client <b>{walkInDuplicateMatch.name}</b> already uses this number — will link without duplicate.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerMode("existing");
                        handleSelectExistingCustomer(walkInDuplicateMatch);
                      }}
                      className="font-bold underline shrink-0 cursor-pointer"
                    >
                      Use Existing
                    </button>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-[#756257] block">Gender *</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["female", "male", "other"] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setWalkInGender(g)}
                        className={`py-2 rounded-xl text-xs font-semibold capitalize border transition-all cursor-pointer ${
                          walkInGender === g
                            ? "bg-[#60A5FA] text-[#F2E7D5] border-[#60A5FA] font-bold"
                            : "bg-[#E8D8C4] text-[#756257] border-[#D9C8B3] hover:text-[#36251D]"
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Step 2 & 3: Select Services & Appoint to Chair */}
            <form onSubmit={handleAllotChairAndBegin} noValidate className="space-y-4 pt-1">
              {/* Step 2: Multi-Select Services */}
              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-[#756257]">
                    2. Select Category & Services
                  </label>
                  {walkInServices.length > 0 && (
                    <span className="text-[11px] font-mono text-[#36251D] font-semibold">
                      {walkInServices.length} selected •{" "}
                      {formatCurrency(
                        services
                          .filter((s) => walkInServices.includes(s.name))
                          .reduce((sum, s) => sum + (s.price || 0), 0)
                      )}
                    </span>
                  )}
                </div>

                {/* Category Selector & Search */}
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="Search services in catalog..."
                    value={walkInSearch}
                    onChange={(e) => setWalkInSearch(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-[#FBF8F2] border border-[#D9C8B3] rounded-lg text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D]"
                  />

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                    {frontDeskCategories.map((cat) => {
                      const count = cat === "All" ? services.length : services.filter((s) => s.category === cat).length;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setWalkInCatFilter(cat)}
                          className={`px-2.5 py-1 rounded-lg whitespace-nowrap text-[11px] font-bold transition-all shrink-0 cursor-pointer ${
                            walkInCatFilter === cat
                              ? "bg-[#36251D] text-[#F2E7D5]"
                              : "bg-[#E8D8C4] text-[#756257] hover:text-[#36251D] border border-[#D9C8B3]"
                          }`}
                        >
                          <span>{cat}</span>
                          <span className="text-[9px] opacity-75 ml-1">({count})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {services.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                    {services
                      .filter((s) => walkInCatFilter === "All" || s.category === walkInCatFilter)
                      .filter((s) => !walkInSearch.trim() || s.name.toLowerCase().includes(walkInSearch.toLowerCase()) || (s.category && s.category.toLowerCase().includes(walkInSearch.toLowerCase())))
                      .map((s) => {
                      const isSel = walkInServices.includes(s.name);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleToggleWalkInService(s.name)}
                          className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${
                            isSel
                              ? "bg-[#36251D]/15 border-[#36251D] text-[#36251D]"
                              : "bg-[#FBF8F2] border-[#D9C8B3] text-[#756257] hover:border-[#3F3F46]"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[9px] font-mono uppercase tracking-wider text-[#36251D]/70">{s.category}</div>
                            <div className="text-xs font-semibold text-[#36251D] truncate">{s.name}</div>
                            <div className="text-[10px] font-mono text-[#9A8678]">{s.durationMinutes} min</div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-mono font-bold text-[#36251D]">{formatCurrency(s.price)}</div>
                            {isSel && <div className="text-[9px] font-mono text-[#10B981]">Selected</div>}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl">
                    <input
                      type="text"
                      placeholder="Service Name (e.g. Haircut)"
                      value={customWalkInServiceName}
                      onChange={(e) => setCustomWalkInServiceName(e.target.value)}
                      className="px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-lg text-xs text-[#36251D] focus:outline-none focus:border-[#36251D]"
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="Price (₹)"
                      value={customWalkInServicePrice || ""}
                      onChange={(e) => setCustomWalkInServicePrice(Number(e.target.value) || 0)}
                      className="px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-lg text-xs font-mono text-[#36251D] focus:outline-none focus:border-[#36251D]"
                    />
                  </div>
                )}
              </div>

              {/* Step 3: Stylist & Appoint to Chair */}
              <div className="space-y-2.5">
                <label className="text-[11px] font-mono uppercase tracking-wider text-[#756257] block">
                  3. Assign Stylist & Appoint to Chair
                </label>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[#756257]">Stylist</label>
                  <select
                    value={walkInStaff}
                    onChange={(e) => setWalkInStaff(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl text-xs text-[#36251D] focus:outline-none focus:border-[#36251D]"
                  >
                    {staff.length > 0 ? (
                      staff.map((s) => {
                        const isFree = freeStaff.some((f) => f.id === s.id);
                        const isNext = s.name === nextUpStylist;
                        const turns = stylistTurns[s.name] || 0;
                        return (
                          <option key={s.id} value={s.name} className="bg-[#E8D8C4]">
                            {isNext ? "Next Up: " : ""}{s.name} ({isFree ? "Free" : "Busy"} • {turns} turns)
                          </option>
                        );
                      })
                    ) : (
                      <option value="House Stylist" className="bg-[#E8D8C4]">House Stylist</option>
                    )}
                  </select>
                </div>

                {/* Visual Chair Selector */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-[#756257]">Select Chair</label>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {chairAssignments.map((c) => {
                      const isSelected = walkInChair === c.chairNumber;
                      const isOcc = c.status === "Occupied";
                      return (
                        <button
                          key={c.chairNumber}
                          type="button"
                          onClick={() => setWalkInChair(c.chairNumber)}
                          className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                            isSelected
                              ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D] font-bold"
                              : isOcc
                              ? "bg-[#FBF8F2] text-[#9A8678] border-amber-500/30 opacity-70"
                              : "bg-[#FBF8F2] text-[#36251D] border-[#D9C8B3] hover:border-[#10B981]"
                          }`}
                        >
                          <div className="text-xs font-bold flex items-center justify-center gap-1">
                            <Armchair className="w-3.5 h-3.5" />
                            <span>Chair #{c.chairNumber}</span>
                          </div>
                          <div
                            className={`text-[9px] font-mono mt-0.5 ${
                              isSelected ? "text-[#F2E7D5]" : isOcc ? "text-amber-400" : "text-[#10B981]"
                            }`}
                          >
                            {isOcc ? "Busy" : "Available"}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 flex items-center justify-end gap-2 border-t border-[#D9C8B3]">
                <button
                  type="button"
                  onClick={() => setShowWalkInModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-[#756257] hover:text-[#36251D] hover:bg-[#FBF8F2] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] transition-colors cursor-pointer flex items-center gap-1.5 shadow-md"
                >
                  <Armchair className="w-4 h-4" />
                  <span>
                    {customerMode === "new" ? "Create Customer & Appoint to Chair" : "Appoint to Chair"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 2: MANAGE SERVICES TAKEN */}
      {/* ============================================================ */}
      {serviceModalApt && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
              <div>
                <h3 className="text-base font-semibold text-[#36251D]">
                  Services Taken • {serviceModalApt.customerName}
                </h3>
                <p className="text-xs text-[#756257]">
                  Select all services provided during this appointment session.
                </p>
              </div>
              <button
                onClick={() => setServiceModalApt(null)}
                className="w-8 h-8 rounded-xl bg-[#FBF8F2] hover:bg-[#1A1A1A] text-[#9A8678] hover:text-[#36251D] border border-[#D9C8B3] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#756257]">Select Category & Services:</label>
                <span className="text-[11px] font-mono text-[#36251D]">{selectedServiceItems.length} selected</span>
              </div>

              {/* Category Filter & Search */}
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Search service name..."
                  value={serviceModalSearch}
                  onChange={(e) => setServiceModalSearch(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-[#FBF8F2] border border-[#D9C8B3] rounded-lg text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D]"
                />

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                  {frontDeskCategories.map((cat) => {
                    const count = cat === "All" ? services.length : services.filter((s) => s.category === cat).length;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setServiceModalCatFilter(cat)}
                        className={`px-2.5 py-1 rounded-lg whitespace-nowrap text-[11px] font-bold transition-all shrink-0 cursor-pointer ${
                          serviceModalCatFilter === cat
                            ? "bg-[#36251D] text-[#F2E7D5]"
                            : "bg-[#E8D8C4] text-[#756257] hover:text-[#36251D] border border-[#D9C8B3]"
                        }`}
                      >
                        <span>{cat}</span>
                        <span className="text-[9px] opacity-75 ml-1">({count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto p-0.5">
                {services
                  .filter((s) => serviceModalCatFilter === "All" || s.category === serviceModalCatFilter)
                  .filter((s) => !serviceModalSearch.trim() || s.name.toLowerCase().includes(serviceModalSearch.toLowerCase()) || (s.category && s.category.toLowerCase().includes(serviceModalSearch.toLowerCase())))
                  .map((srv) => {
                  const isSelected = selectedServiceItems.some(
                    (it) => it.name.trim().toLowerCase() === srv.name.trim().toLowerCase()
                  );
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => handleToggleService(srv)}
                      className={`p-2.5 rounded-xl text-xs text-left border transition-all flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? "bg-[#E8D8C4] text-[#36251D] border-[#36251D] font-semibold"
                          : "bg-[#FBF8F2] text-[#756257] border-[#D9C8B3] hover:border-[#3F3F46]"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[9px] font-mono uppercase text-[#36251D]/70">{srv.category}</div>
                        <div className="truncate font-semibold text-[#36251D]">{srv.name}</div>
                      </div>
                      <span className="font-mono text-[11px] shrink-0 ml-1 text-[#36251D]">
                        {formatCurrency(srv.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#9A8678] block">
                Stylist per Service
              </span>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {selectedServiceItems.map((it, idx) => (
                  <div
                    key={`${it.name}_${idx}`}
                    className="p-2 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-[#36251D] truncate">{it.name}</div>
                      <div className="text-[10px] font-mono text-[#756257]">{formatCurrency(it.price)}</div>
                    </div>
                    <select
                      value={it.staffId || ""}
                      onChange={(e) => handleUpdateServiceItemStylist(idx, e.target.value)}
                      className="px-2 py-1 bg-[#E8D8C4] border border-[#D9C8B3] rounded-lg text-[11px] text-[#36251D] focus:outline-none focus:border-[#36251D]"
                    >
                      {staff.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3] flex items-center justify-between font-mono">
              <span className="text-xs text-[#756257]">Updated Session Total:</span>
              <span className="text-base text-[#36251D] font-semibold">
                {formatCurrency(
                  selectedServiceItems.reduce((acc, item) => acc + Number(item.price ?? 0), 0)
                )}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#D9C8B3]">
              <button
                onClick={() => setServiceModalApt(null)}
                className="px-3.5 py-2 text-xs font-medium text-[#756257] hover:text-[#36251D] hover:bg-[#FBF8F2] rounded-xl cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={handleSaveServicesAndProceedToBill}
                className="px-4 py-2 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-semibold text-xs rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Proceed to Billing</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 3: BILLING & CHECKOUT (UPI / CASH / SPLIT) */}
      {/* ============================================================ */}
      {billingApt && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
              <div>
                <h3 className="text-base font-semibold text-[#36251D]">
                  Checkout • {billingApt.customerName}
                </h3>
                <p className="text-xs text-[#756257]">{billingApt.serviceName}</p>
              </div>
              <button
                onClick={() => setBillingApt(null)}
                className="w-8 h-8 rounded-xl bg-[#FBF8F2] hover:bg-[#1A1A1A] text-[#9A8678] hover:text-[#36251D] border border-[#D9C8B3] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3] space-y-2">
              {Array.isArray(billingApt.servicesList) && billingApt.servicesList.length > 0 && (
                <div className="space-y-1 pb-2 border-b border-[#D9C8B3]/70">
                  {billingApt.servicesList.map((it: any, idx: number) => (
                    <div key={`bill_item_${idx}`} className="flex items-center justify-between text-xs">
                      <div className="text-[#36251D]">
                        <span className="font-medium">{it.name}</span>
                        <span className="text-[11px] text-[#756257] ml-1.5">
                          by {it.staffName || billingApt.staffName}
                        </span>
                      </div>
                      <span className="font-mono text-[#36251D]">{formatCurrency(it.price)}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-[#9A8678] block uppercase font-mono tracking-wider">
                    Payable Amount
                  </span>
                  <span className="text-2xl font-semibold text-[#36251D]">
                    {formatCurrency(finalBillAmount)}
                  </span>
                </div>
              </div>
            </div>

            {/* Shop QR Display with Dynamic QR support */}
            <div className="p-3.5 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3] flex flex-col sm:flex-row items-center gap-3.5">
              <div className="w-24 h-24 bg-white p-1.5 rounded-xl flex flex-col items-center justify-center shrink-0 shadow-md">
                {dynamicUpiQrUrl ? (
                  <img src={dynamicUpiQrUrl} alt="Counter UPI QR" className="w-20 h-20 object-contain block" />
                ) : (
                  <>
                    <QrCode className="w-16 h-16 text-black" />
                    <span className="text-[7px] font-mono uppercase text-[#36251D] font-bold">UPI QR</span>
                  </>
                )}
              </div>

              <div className="space-y-1 text-center sm:text-left">
                <div className="font-semibold text-xs text-[#36251D]">
                  {salon.name} Counter QR • {formatCurrency(payMethod === "Split" ? upiAmount : finalBillAmount)}
                </div>
                <div className="text-[11px] text-[#756257] font-mono">
                  {salon.upiId ? `UPI ID: ${salon.upiId}` : "UPI ID not configured — set in Settings → Payments"}
                </div>
                <p className="text-[11px] text-[#10B981]">
                  {salon.upiId
                    ? "Instant scan via Google Pay, PhonePe, Paytm, or BHIM."
                    : "Use Cash or configure your salon UPI VPA in Settings."}
                </p>
              </div>
            </div>

            {/* Payment Method Selector (UPI / Cash / Split) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-medium text-[#756257]">Tender Type:</label>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(["UPI", "Cash", "Split"] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => {
                      setPayMethod(method);
                      if (method === "UPI") {
                        setUpiAmount(finalBillAmount);
                        setCashAmount(0);
                      } else if (method === "Cash") {
                        setCashAmount(finalBillAmount);
                        setUpiAmount(0);
                      } else {
                        setCashAmount(Math.round(finalBillAmount / 2));
                        setUpiAmount(finalBillAmount - Math.round(finalBillAmount / 2));
                      }
                    }}
                    className={`py-2 px-2.5 rounded-xl text-xs font-mono uppercase transition-colors cursor-pointer border text-center ${
                      payMethod === method
                        ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D] font-bold"
                        : "bg-[#FBF8F2] text-[#756257] border-[#D9C8B3] hover:border-[#3F3F46]"
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            {/* Dynamic 2-Way Split Breakdown (Cash + UPI) */}
            {payMethod === "Split" && (
              <div className="p-3.5 rounded-xl bg-[#FBF8F2] border border-[#36251D]/30 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[#36251D] font-bold">
                    Multi-Tender Split Breakdown
                  </span>
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                    cashAmount + upiAmount === finalBillAmount
                      ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                      : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                  }`}>
                    {cashAmount + upiAmount === finalBillAmount
                      ? "✓ Balanced"
                      : `Diff: ${formatCurrency(finalBillAmount - (cashAmount + upiAmount))}`}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] text-[#756257] font-mono block">Cash (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={cashAmount || ""}
                      onChange={(e) => handleCashChange(Number(e.target.value) || 0)}
                      className="w-full px-2.5 py-1.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-xs font-mono text-[#36251D] focus:outline-none focus:border-[#36251D]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-[#756257] font-mono block">UPI (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={upiAmount || ""}
                      onChange={(e) => handleUpiChange(Number(e.target.value) || 0)}
                      className="w-full px-2.5 py-1.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-xs font-mono text-[#36251D] focus:outline-none focus:border-[#36251D]"
                    />
                  </div>
                </div>

                {/* Quick Auto-balancer buttons */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px] font-mono">
                  <button
                    type="button"
                    onClick={() => setUpiAmount(Math.max(0, finalBillAmount - cashAmount))}
                    className="px-2 py-0.5 rounded bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] border border-[#D9C8B3] cursor-pointer"
                  >
                    Rest to UPI
                  </button>
                  <button
                    type="button"
                    onClick={() => setCashAmount(Math.max(0, finalBillAmount - upiAmount))}
                    className="px-2 py-0.5 rounded bg-[#E8D8C4] hover:bg-[#D9C8B3] text-emerald-400 border border-[#D9C8B3] cursor-pointer"
                  >
                    Rest to Cash
                  </button>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#D9C8B3]">
              <button
                type="button"
                onClick={() => setBillingApt(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-[#756257] hover:text-[#36251D] hover:bg-[#FBF8F2] cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleCompleteBillAndSendWhatsApp}
                disabled={payMethod === "Split" && cashAmount + upiAmount !== finalBillAmount}
                className="px-4 py-2 bg-[#10B981] hover:bg-[#0D9468] disabled:opacity-40 disabled:cursor-not-allowed text-[#F2E7D5] font-semibold text-xs rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Complete & Send WhatsApp Bill</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 4: WHATSAPP THANK YOU / RECEIPT CONFIRMATION */}
      {/* ============================================================ */}
      {whatsappSentModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30 flex items-center justify-center font-bold">
                  <Check className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#36251D]">Visit Completed</h3>
                  <p className="text-xs text-[#756257]">
                    Receipt generated • Chair released for next client
                  </p>
                </div>
              </div>
              <button
                onClick={() => setWhatsappSentModal(null)}
                className="w-8 h-8 rounded-xl bg-[#FBF8F2] hover:bg-[#1A1A1A] text-[#9A8678] hover:text-[#36251D] border border-[#D9C8B3] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FBF8F2] border border-[#10B981]/30 space-y-2">
              <div className="flex items-center gap-2 text-[#10B981] font-mono text-xs">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp Notification:</span>
              </div>
              <div className="p-3 bg-[#E8D8C4] rounded-xl text-xs text-[#36251D] font-sans leading-relaxed whitespace-pre-line border border-[#D9C8B3]">
                {whatsappSentModal.messageText}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#D9C8B3]">
              <button
                onClick={() => setWhatsappSentModal(null)}
                className="px-4 py-2 text-xs font-medium text-[#756257] hover:text-[#36251D] hover:bg-[#FBF8F2] rounded-xl cursor-pointer"
              >
                Done
              </button>
              <button
                onClick={() => {
                  window.open(
                    `https://wa.me/${whatsappSentModal.phone}?text=${encodeURIComponent(
                      whatsappSentModal.messageText
                    )}`,
                    "_blank"
                  );
                  setWhatsappSentModal(null);
                }}
                className="px-4 py-2 bg-[#25D366] hover:bg-[#20ba59] text-white font-semibold text-xs rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Open in WhatsApp Web</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHAIR DETAIL MODAL */}
      {selectedChairDetail && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] rounded-2xl max-w-sm w-full max-h-[90vh] overflow-y-auto p-5 shadow-2xl space-y-3.5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-2 border-b border-[#D9C8B3]">
              <div className="flex items-center gap-2">
                <Armchair className="w-4 h-4 text-[#36251D]" />
                <h3 className="text-sm font-semibold text-[#36251D]">
                  Chair #{selectedChairDetail.chairNumber} Details
                </h3>
              </div>
              <button
                onClick={() => setSelectedChairDetail(null)}
                className="w-7 h-7 rounded-lg bg-[#FBF8F2] text-[#9A8678] hover:text-[#36251D] flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-[#D9C8B3]">
                <span className="text-[#756257]">Status:</span>
                <span
                  className={`font-semibold ${
                    selectedChairDetail.status === "Occupied"
                      ? "text-[#36251D]"
                      : selectedChairDetail.status === "Available"
                      ? "text-[#10B981]"
                      : "text-[#9A8678]"
                  }`}
                >
                  {selectedChairDetail.status}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#D9C8B3]">
                <span className="text-[#756257]">Assigned Stylist:</span>
                <span className="text-[#36251D] font-medium">{selectedChairDetail.stylist || "None"}</span>
              </div>
              {selectedChairDetail.appointment && (
                <div className="flex justify-between py-1 border-b border-[#D9C8B3]">
                  <span className="text-[#756257]">Current Client:</span>
                  <span className="text-[#36251D] font-medium">
                    {selectedChairDetail.appointment.customerName}
                  </span>
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedChairDetail(null)}
                className="px-3.5 py-1.5 bg-[#E8D8C4] hover:bg-[#D9C8B3] text-xs font-medium rounded-lg text-[#36251D] border border-[#D9C8B3] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 6: MID-SERVICE IN-CHAIR ADD-ON (FEATURE 4) */}
      {/* ============================================================ */}
      {inChairAddonApt && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400 flex items-center justify-center">
                  <Scissors className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#36251D]">Add In-Chair Service</h3>
                  <p className="text-[11px] text-[#756257]">{inChairAddonApt.customerName} • In Service</p>
                </div>
              </div>
              <button
                onClick={() => setInChairAddonApt(null)}
                className="w-8 h-8 rounded-xl bg-[#FBF8F2] hover:bg-[#1A1A1A] text-[#9A8678] hover:text-[#36251D] border border-[#D9C8B3] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-[#FBF8F2] rounded-xl border border-[#D9C8B3] space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#9A8678] uppercase font-mono text-[10px]">Current Session:</span>
                <span className="font-mono font-semibold text-[#36251D]">{formatCurrency(inChairAddonApt.price)}</span>
              </div>
              {Array.isArray(inChairAddonApt.servicesList) && inChairAddonApt.servicesList.length > 0 ? (
                <div className="space-y-1 pt-0.5">
                  {inChairAddonApt.servicesList.map((it: any, idx: number) => (
                    <div key={`addon_curr_${idx}`} className="flex items-center justify-between text-[#36251D]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="truncate font-medium">{it.name}</span>
                        <span className="text-[10px] text-[#756257]">({it.staffName || inChairAddonApt.staffName})</span>
                        {it.status === "done" && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 font-mono">Done</span>
                        )}
                      </div>
                      <span className="font-mono text-[#36251D] shrink-0">{formatCurrency(it.price)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex justify-between items-center text-[#36251D] font-medium">
                  <span>{inChairAddonApt.serviceName} ({inChairAddonApt.staffName})</span>
                  <span className="font-mono text-[#36251D]">{formatCurrency(inChairAddonApt.price)}</span>
                </div>
              )}
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-medium text-[#756257]">Select Add-on Service to Append</label>
                <select
                  value={addonServiceName}
                  onChange={(e) => setAddonServiceName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl text-xs text-[#36251D] focus:outline-none focus:border-[#36251D]"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.name} className="bg-[#E8D8C4]">
                      {s.name} (+{formatCurrency(s.price)} • {s.durationMinutes || 30}m)
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-medium text-[#756257]">Stylist Attribution</label>
                <select
                  value={addonStaffName}
                  onChange={(e) => setAddonStaffName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl text-xs text-[#36251D] focus:outline-none focus:border-[#36251D]"
                >
                  {staff.map((st) => (
                    <option key={st.id} value={st.name} className="bg-[#E8D8C4]">
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>

              {(() => {
                const srv = services.find((s) => s.name === addonServiceName) || services[0];
                return (
                  <div className="p-3 bg-purple-500/10 border border-purple-500/30 rounded-xl flex items-center justify-between font-mono">
                    <span className="text-purple-300">New Combined Total:</span>
                    <span className="font-bold text-purple-200 text-sm">
                      {formatCurrency(inChairAddonApt.price + (srv?.price || 0))}
                    </span>
                  </div>
                );
              })()}

              <button
                type="button"
                onClick={() => {
                  const srv = services.find((s) => s.name === addonServiceName) || services[0];
                  if (srv) {
                    const matchedStaff = staff.find(
                      (st) => st.name.trim().toLowerCase() === (addonStaffName || inChairAddonApt.staffName || "").trim().toLowerCase()
                    );
                    appendServiceToAppointment(inChairAddonApt.id, {
                      serviceId: srv.id,
                      name: srv.name,
                      price: srv.price,
                      durationMinutes: srv.durationMinutes || 30,
                      staffId: matchedStaff?.id,
                      staffName: matchedStaff?.name || addonStaffName || inChairAddonApt.staffName,
                      markPreviousDone: true,
                    });
                    setInChairAddonApt(null);
                  }
                }}
                className="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-purple-600/20 flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Append to Active Chair Visit</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
