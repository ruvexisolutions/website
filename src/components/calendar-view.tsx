"use client";

import React, { useState } from "react";
import { useRuvexi } from "@/lib/ruvexi-context";
import { filterByBranch, useBranchScope } from "@/lib/branch-scope";
import { formatCurrency } from "@/lib/utils";
import { findCustomerByPhone, normalizePhoneDigits, phoneMatchKey } from "@/lib/phone-utils";
import { Appointment, CustomerProfile } from "@/lib/types";
import { ClientFormulaModal } from "./client-formula-modal";
import {
  Calendar as CalendarIcon,
  Clock,
  User,
  Plus,
  CheckCircle2,
  PlayCircle,
  XCircle,
  Receipt,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Filter,
  Phone,
  Scissors,
  X,
  Crown,
  Grid3X3,
  Columns,
  CalendarDays,
  Search,
  AlertTriangle,
  Send,
  UserCheck,
} from "lucide-react";

interface CalendarViewProps {
  onGoToPosBilling?: (customerName: string, serviceName: string, staffName: string) => void;
  activeBranch?: string;
}

export function CalendarView({ onGoToPosBilling, activeBranch }: CalendarViewProps) {
  const {
    user,
    salon,
    appointments: rawAppointments,
    staff: rawStaff,
    services,
    customers: rawCustomers,
    invoices: rawInvoices,
    addCustomer,
    updateCustomer,
    updateAppointmentStatus,
    bookAppointment,
    sendWhatsAppReminder,
  } = useRuvexi();

  const { branches, effectiveBranchId, isUserLocked } = useBranchScope(user, activeBranch, salon.branch);
  const appointments = React.useMemo(
    () => filterByBranch(rawAppointments, effectiveBranchId, branches.length, isUserLocked),
    [rawAppointments, effectiveBranchId, branches.length, isUserLocked]
  );
  const staff = React.useMemo(
    () => filterByBranch(rawStaff, effectiveBranchId, branches.length, isUserLocked),
    [rawStaff, effectiveBranchId, branches.length, isUserLocked]
  );
  const invoices = React.useMemo(
    () => filterByBranch(rawInvoices, effectiveBranchId, branches.length, isUserLocked),
    [rawInvoices, effectiveBranchId, branches.length, isUserLocked]
  );
  const customers = React.useMemo(
    () => filterByBranch(rawCustomers, effectiveBranchId, branches.length, isUserLocked),
    [rawCustomers, effectiveBranchId, branches.length, isUserLocked]
  );

  // View state: "day" (timeline matrix), "week" (7-day column view), or "cards"
  const [viewMode, setViewMode] = useState<"day" | "week" | "cards">("day");
  const [selectedStaffFilter, setSelectedStaffFilter] = useState<string>("All");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("All");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modals state
  const [showBookModal, setShowBookModal] = useState<boolean>(false);
  const [selectedAppointmentForDetail, setSelectedAppointmentForDetail] = useState<any>(null);
  const [activeFormulaCustomer, setActiveFormulaCustomer] = useState<CustomerProfile | null>(null);
  const [bookingConflictError, setBookingConflictError] = useState<string | null>(null);

  // New appointment form state
  const [customerMode, setCustomerMode] = useState<"existing" | "new">(
    customers.length > 0 ? "existing" : "new"
  );
  const [customerSearch, setCustomerSearch] = useState("");
  const [selectedExistingCustomerId, setSelectedExistingCustomerId] = useState("");
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [selectedModalCategory, setSelectedModalCategory] = useState<string>("All");
  const [serviceName, setServiceName] = useState(services[0]?.name || "");
  const [staffName, setStaffName] = useState(staff[0]?.name || "");
  const [timeSlot, setTimeSlot] = useState("02:00 PM");
  const [bookingNotes, setBookingNotes] = useState("");

  const selectedExistingCustomer = React.useMemo(
    () => customers.find((c) => c.id === selectedExistingCustomerId) || null,
    [customers, selectedExistingCustomerId]
  );

  const filteredModalCustomers = React.useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    const qDigits = normalizePhoneDigits(q);
    if (!q) return customers;
    return customers.filter((c) => {
      const cDigits = normalizePhoneDigits(c.phone);
      return (
        c.name.toLowerCase().includes(q) ||
        (qDigits.length > 0 && cDigits.includes(qDigits))
      );
    });
  }, [customers, customerSearch]);

  const phoneDuplicateMatch = React.useMemo(
    () => (customerMode === "new" ? findCustomerByPhone(customers, custPhone) : undefined),
    [customers, customerMode, custPhone]
  );

  const openBookModal = () => {
    setBookingConflictError(null);
    setCustomerMode(customers.length > 0 ? "existing" : "new");
    setCustomerSearch("");
    setSelectedExistingCustomerId("");
    setCustName("");
    setCustPhone("");
    setBookingNotes("");
    setShowBookModal(true);
  };

  React.useEffect(() => {
    try {
      const raw = sessionStorage.getItem("Ruvexi_booking_prefill");
      if (!raw) return;
      sessionStorage.removeItem("Ruvexi_booking_prefill");
      const parsed = JSON.parse(raw) as { customerName?: string; customerPhone?: string };
      const preName = String(parsed?.customerName || "").trim();
      const prePhone = String(parsed?.customerPhone || "").trim();
      if (!preName && !prePhone) return;
      const existing = prePhone ? findCustomerByPhone(customers, prePhone) : undefined;
      setBookingConflictError(null);
      if (existing) {
        setCustomerMode("existing");
        setSelectedExistingCustomerId(existing.id);
        setCustomerSearch(existing.name || preName);
      } else {
        setCustomerMode("new");
        setCustName(preName);
        setCustPhone(prePhone);
      }
      setShowBookModal(true);
    } catch {
      // ignore malformed prefill payload
    }
  }, [customers]);

  React.useEffect(() => {
    if (services.length > 0 && !services.some((s) => s.name === serviceName)) {
      setServiceName(services[0].name);
    }
  }, [services, serviceName]);

  React.useEffect(() => {
    if (staff.length === 0) {
      if (staffName) setStaffName("");
      return;
    }
    if (!staff.some((st) => st.name === staffName)) {
      setStaffName(staff[0].name);
    }
  }, [staff, staffName]);

  // Date Navigation State
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  const handlePrevDay = () => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() - 1);
    setSelectedDate(next);
  };

  const handleNextDay = () => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + 1);
    setSelectedDate(next);
  };

  const handleToday = () => {
    setSelectedDate(new Date());
  };

  const formattedDateHeader = selectedDate.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const timelineHours = [
    "10:00 AM",
    "11:00 AM",
    "12:00 PM",
    "01:00 PM",
    "02:00 PM",
    "03:00 PM",
    "04:00 PM",
    "05:00 PM",
    "06:00 PM",
    "07:00 PM",
  ];

  const selectedDateIso = selectedDate.toISOString().split("T")[0];
  const todayIso = new Date().toISOString().split("T")[0];

  const getHour24 = (rawTime?: string) => {
    const raw = String(rawTime || "").trim().toUpperCase();
    const m = raw.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/);
    if (!m) return -1;
    let h = parseInt(m[1], 10);
    const mer = m[3];
    if (mer === "PM" && h < 12) h += 12;
    if (mer === "AM" && h === 12) h = 0;
    return h;
  };

  // Filtering appointments (including selected date in Day / Card modes)
  const filteredAppointments = appointments.filter((apt) => {
    const matchesDate = viewMode === "week" || !apt.date || apt.date === selectedDateIso;
    const matchesStaff = selectedStaffFilter === "All" || apt.staffName === selectedStaffFilter;
    const matchesStatus = selectedStatusFilter === "All" || apt.status === selectedStatusFilter;
    const matchesSearch =
      searchQuery.trim() === "" ||
      apt.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      apt.customerPhone.includes(searchQuery) ||
      apt.serviceName.toLowerCase().includes(searchQuery.toLowerCase());

    const srv = services.find((s) => s.name === apt.serviceName);
    const matchesCategory =
      selectedCategoryFilter === "All" || (srv && srv.category === selectedCategoryFilter);

    return matchesDate && matchesStaff && matchesStatus && matchesSearch && matchesCategory;
  });

  // Double Booking Prevention
  const handleBookSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBookingConflictError(null);

    let resolvedCustomerId = "";
    let resolvedCustName = custName.trim();
    let resolvedCustPhone = custPhone.trim();

    if (customerMode === "existing") {
      if (!selectedExistingCustomer) {
        setBookingConflictError("Please select an existing customer or switch to New Customer.");
        return;
      }
      resolvedCustomerId = selectedExistingCustomer.id;
      resolvedCustName = selectedExistingCustomer.name;
      resolvedCustPhone = selectedExistingCustomer.phone || "";
    } else {
      if (!resolvedCustName) {
        setBookingConflictError("Please provide a valid client name.");
        return;
      }
      if (!resolvedCustPhone || normalizePhoneDigits(resolvedCustPhone).length < 10) {
        setBookingConflictError("Please enter a valid 10-digit WhatsApp / mobile phone number.");
        return;
      }
      if (phoneDuplicateMatch) {
        resolvedCustomerId = phoneDuplicateMatch.id;
      }
    }

    const srv = services.find((s) => s.name === serviceName);
    const st = staff.find((s) => s.name === staffName);
    const durationMins = srv?.durationMinutes || 45;
    const toMins = (raw: string) => {
      const m = String(raw || "").trim().toUpperCase().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/);
      if (!m) return getHour24(raw) * 60;
      let hh = parseInt(m[1], 10);
      const mm = parseInt(m[2], 10);
      if (m[3] === "PM" && hh < 12) hh += 12;
      if (m[3] === "AM" && hh === 12) hh = 0;
      return hh * 60 + mm;
    };
    const newStart = toMins(timeSlot);
    const newEnd = newStart + durationMins;
    const hasConflict = appointments.some((a) => {
      const aDate = a.date || todayIso;
      if (aDate !== selectedDateIso) return false;
      if (a.staffName !== staffName) return false;
      if (String(a.status || "").toLowerCase() === "cancelled") return false;
      const aStart = toMins(a.startTime || a.time);
      const aEnd = a.endTime ? toMins(a.endTime) : aStart + (a.durationMinutes || 45);
      return newStart < aEnd && newEnd > aStart;
    });

    if (hasConflict) {
      setBookingConflictError(
        `Double-booking conflict: ${staffName} is already occupied at ${timeSlot} on ${selectedDateIso}. Please choose a different stylist or time slot.`
      );
      return;
    }

    bookAppointment({
      ...(effectiveBranchId ? { branchId: effectiveBranchId } : {}),
      ...(resolvedCustomerId ? { customerId: resolvedCustomerId } : {}),
      customerName: resolvedCustName,
      customerPhone: resolvedCustPhone,
      serviceName,
      staffName,
      staffId: st?.id || staff[0]?.id || "",
      date: selectedDateIso,
      time: timeSlot,
      startTime: timeSlot,
      durationMinutes: srv?.durationMinutes || 60,
      price: Number(srv?.price ?? 0),
      source: "Front Desk Booking",
      notes: bookingNotes,
    });

    setShowBookModal(false);
    setSelectedExistingCustomerId("");
    setCustomerSearch("");
    setCustName("");
    setCustPhone("");
    setBookingNotes("");
  };

  const handleOpenFormulaCard = (customerName: string) => {
    const found = customers.find(
      (c) => c.name.toLowerCase() === customerName.toLowerCase()
    );

    if (found) {
      setActiveFormulaCustomer(found as any);
    } else {
      const matchingApt = appointments.find(
        (a) => a.customerName.toLowerCase() === customerName.toLowerCase()
      );
      setActiveFormulaCustomer({
        id: "temp_" + Date.now(),
        name: customerName,
        phone: matchingApt?.customerPhone || "",
        email: "",
        gender: "Female",
        visitsCount: 1,
        totalSpent: matchingApt?.price || 0,
        loyaltyPoints: 0,
        lastVisitDate: matchingApt?.date || todayIso,
        lastService: matchingApt?.serviceName || "Salon Treatment",
        preferredStaff: matchingApt?.staffName || staff[0]?.name || "",
        tags: ["First Visit"],
        notes: `Client consultation${salon?.name ? ` at ${salon.name}` : ""}.`,
        formulaNotes: "",
        patchTestStatus: "Pending",
      });
    }
  };

  const getAppointmentForSlotAndStaff = (slotTime: string, stName: string) => {
    const slotH = getHour24(slotTime);
    return filteredAppointments.find((apt) => {
      if (apt.staffName !== stName) return false;
      return getHour24(apt.time || apt.startTime) === slotH;
    });
  };

  const visibleStaff =
    selectedStaffFilter === "All"
      ? staff
      : staff.filter((s) => s.name === selectedStaffFilter);

  return (
    <div className="space-y-6 text-[#36251D]">
      {/* ============================================================ */}
      {/* HEADER & TOP CONTROLS */}
      {/* ============================================================ */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-5 sm:p-6 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#36251D]/10 border border-[#36251D]/30 flex items-center justify-center text-[#36251D] shadow-lg shadow-[#FACC15]/5 shrink-0">
            <CalendarIcon className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-serif font-medium text-[#36251D] tracking-tight">
                Appointment Calendar & Chair Schedule
              </h1>
            </div>
            <p className="text-xs text-[#9A8678] mt-0.5">
              Multi-stylist timeline matrix • Real-time status transitions • Double-booking prevention
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* View Mode Toggle */}
          <div className="flex items-center bg-[#E8D8C4] p-1 rounded-xl border border-[#D9C8B3] text-xs">
            <button
              onClick={() => setViewMode("day")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                viewMode === "day"
                  ? "bg-[#36251D] text-[#F2E7D5] shadow-sm"
                  : "text-[#756257] hover:text-[#36251D]"
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              Day Timeline
            </button>
            <button
              onClick={() => setViewMode("week")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                viewMode === "week"
                  ? "bg-[#36251D] text-[#F2E7D5] shadow-sm"
                  : "text-[#756257] hover:text-[#36251D]"
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              Week View
            </button>
            <button
              onClick={() => setViewMode("cards")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                viewMode === "cards"
                  ? "bg-[#36251D] text-[#F2E7D5] shadow-sm"
                  : "text-[#756257] hover:text-[#36251D]"
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              Card List
            </button>
          </div>

          {/* Date Navigator */}
          <div className="flex items-center gap-1 bg-[#E8D8C4] p-1 rounded-xl border border-[#D9C8B3] text-xs">
            <button
              onClick={handlePrevDay}
              className="p-1.5 text-[#9A8678] hover:text-[#36251D] hover:bg-[#E8D8C4] rounded-lg transition-colors"
              title="Previous Day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleToday}
              className="font-mono text-xs font-semibold px-2 py-1 text-[#36251D] hover:text-[#36251D] transition-colors"
              title="Jump to Today"
            >
              {formattedDateHeader}
            </button>
            <button
              onClick={handleNextDay}
              className="p-1.5 text-[#9A8678] hover:text-[#36251D] hover:bg-[#E8D8C4] rounded-lg transition-colors"
              title="Next Day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Primary Action Button */}
          <button
            id="calendar-new-appointment-btn"
            onClick={openBookModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Booking</span>
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* FILTER BAR: Staff, Status, Category & Search */}
      {/* ============================================================ */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-3 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Search by Customer / Phone */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#9A8678] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search customer, phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-xs text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D]/50 w-44 sm:w-56"
            />
          </div>

          {/* Stylist Filter */}
          <select
            value={selectedStaffFilter}
            onChange={(e) => setSelectedStaffFilter(e.target.value)}
            className="bg-[#E8D8C4] border border-[#D9C8B3] text-xs text-[#36251D] px-2.5 py-1.5 rounded-xl focus:outline-none focus:border-[#36251D]/50"
          >
            <option value="All">All Stylists ({staff.length})</option>
            {staff.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatusFilter}
            onChange={(e) => setSelectedStatusFilter(e.target.value)}
            className="bg-[#E8D8C4] border border-[#D9C8B3] text-xs text-[#36251D] px-2.5 py-1.5 rounded-xl focus:outline-none focus:border-[#36251D]/50"
          >
            <option value="All">All Statuses</option>
            <option value="Confirmed">Confirmed</option>
            <option value="In-Service">In-Service</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {/* Status Legend Pills */}
        <div className="flex items-center gap-3 text-xs font-mono font-medium">
          <span className="flex items-center gap-1.5 text-[#60A5FA]">
            <span className="w-2 h-2 rounded-full bg-[#60A5FA]" /> Confirmed
          </span>
          <span className="flex items-center gap-1.5 text-[#36251D]">
            <span className="w-2 h-2 rounded-full bg-[#36251D] animate-pulse" /> In Chair
          </span>
          <span className="flex items-center gap-1.5 text-[#10B981]">
            <span className="w-2 h-2 rounded-full bg-[#10B981]" /> Completed
          </span>
        </div>
      </div>

      {/* ============================================================ */}
      {/* VIEW MODE 1: DAY TIMELINE MATRIX */}
      {/* ============================================================ */}
      {viewMode === "day" && (
        <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <div className={visibleStaff.length === 1 ? "min-w-full" : "min-w-[850px]"}>
              {/* Columns Header (Stylists) */}
              <div
                className="grid bg-[#E8D8C4] border-b border-[#D9C8B3] text-xs sticky top-0 z-20"
                style={{
                  gridTemplateColumns: `90px repeat(${visibleStaff.length}, minmax(180px, 1fr))`,
                }}
              >
                <div className="p-3 font-mono font-semibold text-[#9A8678] uppercase tracking-wider text-xs flex items-center justify-center border-r border-[#D9C8B3] sticky left-0 z-30 bg-[#E8D8C4]">
                  Time
                </div>
                {visibleStaff.map((st) => (
                  <div
                    key={st.id}
                    className="p-3 border-r border-[#D9C8B3] last:border-r-0 flex items-center justify-between gap-2 bg-[#E8D8C4]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={st.avatar}
                        alt={st.name}
                        className="w-7 h-7 rounded-full object-cover ring-1 ring-[#27272A] shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="font-semibold text-[#36251D] truncate">{st.name}</h4>
                        <span className="text-[10px] text-[#9A8678] block truncate">
                          {st.role}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        st.status === "clocked_in" ? "bg-[#10B981]" : "bg-[#36251D]"
                      }`}
                      title={st.status}
                    />
                  </div>
                ))}
              </div>

              {/* Time Slots Grid */}
              <div className="divide-y divide-[#27272A]">
                {timelineHours.map((hour) => (
                  <div
                    key={hour}
                    className="grid min-h-[96px] transition-colors"
                    style={{
                      gridTemplateColumns: `90px repeat(${visibleStaff.length}, minmax(180px, 1fr))`,
                    }}
                  >
                    {/* Time Label Column (Sticky) */}
                    <div className="p-2 sm:p-3 font-mono text-[#9A8678] text-xs bg-[#FBF8F2]/95 border-r border-[#D9C8B3] flex items-start justify-center pt-3.5 sticky left-0 z-10 backdrop-blur-sm">
                      {hour}
                    </div>

                    {/* Staff Columns for this Hour */}
                    {visibleStaff.map((st) => {
                      const apt = getAppointmentForSlotAndStaff(hour, st.name);

                      return (
                        <div
                          key={st.id}
                          className="p-2 border-r border-[#D9C8B3] last:border-r-0 relative group hover:bg-[#E8D8C4]/40 transition-colors flex flex-col justify-center"
                        >
                          {apt ? (
                            <div
                              onClick={() => setSelectedAppointmentForDetail(apt)}
                              className={`p-3 rounded-xl border transition-all shadow-sm cursor-pointer ${
                                apt.status === "Completed"
                                  ? "bg-[#10B981]/10 border-[#10B981]/30 hover:border-[#10B981]/50 text-[#36251D]"
                                  : apt.status === "In-Service"
                                  ? "bg-[#36251D]/10 border-[#36251D]/40 text-[#36251D] ring-1 ring-[#36251D]/30 hover:ring-[#36251D]/60"
                                  : "bg-[#E8D8C4] border-[#D9C8B3] hover:border-[#60A5FA]/40 text-[#36251D]"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 mb-1.5">
                                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#FBF8F2] border border-[#D9C8B3] text-[#36251D]">
                                  {apt.time}
                                </span>
                                <span
                                  className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded-full border ${
                                    apt.status === "Completed"
                                      ? "bg-[#10B981]/20 text-[#10B981] border-[#10B981]/30"
                                      : apt.status === "In-Service"
                                      ? "bg-[#36251D]/20 text-[#36251D] border-[#36251D]/30 animate-pulse"
                                      : "bg-[#60A5FA]/20 text-[#60A5FA] border-[#60A5FA]/30"
                                  }`}
                                >
                                  {apt.status}
                                </span>
                              </div>

                              <h5 className="font-semibold text-xs text-[#36251D] leading-snug line-clamp-1">
                                {apt.customerName}
                              </h5>
                              <p className="text-[11px] text-[#756257] line-clamp-1 mt-0.5">
                                {apt.serviceName}
                              </p>

                              <div className="mt-2 pt-2 border-t border-[#D9C8B3] flex items-center justify-between text-xs">
                                <span className="font-mono text-[#36251D] font-semibold tabular-nums">
                                  {formatCurrency(apt.price)}
                                </span>

                                <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    onClick={() => handleOpenFormulaCard(apt.customerName)}
                                    className="p-1 hover:bg-[#E8D8C4] rounded-lg text-[#36251D] transition-colors border border-[#D9C8B3]"
                                    title="View Technical Formula Card"
                                  >
                                    <Sparkles className="w-3.5 h-3.5" />
                                  </button>

                                  {onGoToPosBilling && (
                                    <button
                                      onClick={() =>
                                        onGoToPosBilling(
                                          apt.customerName,
                                          apt.serviceName,
                                          apt.staffName
                                        )
                                      }
                                      className="px-2 py-0.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] rounded-lg text-[10px] font-bold transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                                    >
                                      <Receipt className="w-3 h-3" /> Pay
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setStaffName(st.name);
                                setTimeSlot(hour);
                                setBookingConflictError(null);
                                setShowBookModal(true);
                              }}
                              className="w-full h-16 rounded-xl border border-dashed border-[#D9C8B3] hover:border-[#36251D]/40 text-[#9A8678] hover:text-[#36251D] flex items-center justify-center gap-1 text-[11px] opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" /> Reserve
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* VIEW MODE 2: WEEK COLUMN VIEW */}
      {/* ============================================================ */}
      {viewMode === "week" && (
        <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-5 shadow-xl space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {Array.from({ length: 7 }).map((_, idx) => {
              const base = new Date(selectedDate);
              const dayOfWeek = base.getDay();
              const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
              const colDate = new Date(base);
              colDate.setDate(base.getDate() + mondayOffset + idx);
              const colIso = colDate.toISOString().split("T")[0];
              const dayName = colDate.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" });
              const isToday = colIso === todayIso;
              const dayAppointments = filteredAppointments.filter((a) => (a.date || todayIso) === colIso);

              return (
                <div
                  key={dayName}
                  className={`p-3.5 rounded-xl border ${
                    isToday
                      ? "bg-[#E8D8C4] border-[#36251D]/40 shadow-sm"
                      : "bg-[#FBF8F2] border-[#D9C8B3]"
                  } space-y-3 min-h-[360px] flex flex-col justify-between`}
                >
                  <div>
                    <div className="flex items-center justify-between pb-2 border-b border-[#D9C8B3]">
                      <span className="font-mono text-xs font-semibold text-[#36251D]">
                        {dayName}
                      </span>
                      {isToday && (
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[#36251D]/15 text-[#36251D] border border-[#36251D]/30">
                          Today
                        </span>
                      )}
                    </div>

                    <div className="mt-3 space-y-2">
                      {dayAppointments.length === 0 ? (
                        <p className="text-[11px] text-[#9A8678] italic py-4 text-center">
                          No bookings
                        </p>
                      ) : (
                        dayAppointments.map((apt) => (
                          <div
                            key={apt.id}
                            onClick={() => setSelectedAppointmentForDetail(apt)}
                            className="p-2 rounded-lg bg-[#E8D8C4] hover:bg-[#E8D8C4] border border-[#D9C8B3] cursor-pointer text-xs space-y-1 transition-all"
                          >
                            <div className="flex items-center justify-between font-mono text-[10px]">
                              <span className="text-[#36251D]">{apt.time}</span>
                              <span
                                className={`px-1 rounded text-[9px] ${
                                  apt.status === "Completed"
                                    ? "text-[#10B981]"
                                    : "text-[#60A5FA]"
                                }`}
                              >
                                {apt.status}
                              </span>
                            </div>
                            <div className="font-medium text-[#36251D] truncate">
                              {apt.customerName}
                            </div>
                            <div className="text-[10px] text-[#9A8678] truncate">
                              {apt.serviceName}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedDate(colDate);
                      setShowBookModal(true);
                    }}
                    className="w-full py-1.5 rounded-lg border border-dashed border-[#D9C8B3] hover:border-[#36251D]/40 text-[#9A8678] hover:text-[#36251D] text-[10px] flex items-center justify-center gap-1 transition-colors"
                  >
                    <Plus className="w-3 h-3" /> Add Slot
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* VIEW MODE 3: CARD LIST VIEW */}
      {/* ============================================================ */}
      {viewMode === "cards" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAppointments.map((apt) => (
            <div
              key={apt.id}
              onClick={() => setSelectedAppointmentForDetail(apt)}
              className="p-5 rounded-2xl bg-[#FBF8F2] border border-[#D9C8B3] hover:border-[#36251D]/40 transition-all cursor-pointer space-y-3.5 shadow-xl group"
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-lg bg-[#E8D8C4] border border-[#D9C8B3] font-mono text-xs text-[#36251D]">
                  {apt.time}
                </span>
                <span
                  className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${
                    apt.status === "Completed"
                      ? "bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30"
                      : apt.status === "In-Service"
                      ? "bg-[#36251D]/15 text-[#36251D] border-[#36251D]/30 animate-pulse"
                      : "bg-[#60A5FA]/15 text-[#60A5FA] border-[#60A5FA]/30"
                  }`}
                >
                  {apt.status}
                </span>
              </div>

              <div>
                <h3 className="font-semibold text-sm text-[#36251D] group-hover:text-[#36251D] transition-colors">
                  {apt.customerName}
                </h3>
                <p className="text-xs text-[#756257] mt-0.5 flex items-center gap-1.5">
                  <Phone className="w-3 h-3 text-[#9A8678]" />
                  {apt.customerPhone}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] text-[#9A8678] uppercase font-mono block">Service</span>
                  <span className="text-[#36251D] font-medium">{apt.serviceName}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-[#9A8678] uppercase font-mono block">Stylist</span>
                  <span className="text-[#36251D] font-medium">{apt.staffName}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-[#D9C8B3] flex items-center justify-between">
                <span className="font-mono text-sm text-[#36251D] font-bold tabular-nums">
                  {formatCurrency(apt.price)}
                </span>
                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => sendWhatsAppReminder(apt)}
                    className="p-1.5 rounded-lg text-emerald-400 hover:bg-[#E8D8C4] border border-[#D9C8B3] transition-colors"
                    title="Send WhatsApp Reminder"
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleOpenFormulaCard(apt.customerName)}
                    className="p-1.5 rounded-lg text-[#36251D] hover:bg-[#E8D8C4] border border-[#D9C8B3]"
                    title="Formula Card"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                  </button>
                  {onGoToPosBilling && (
                    <button
                      onClick={() =>
                        onGoToPosBilling(
                          apt.customerName,
                          apt.serviceName,
                          apt.staffName
                        )
                      }
                      className="px-3 py-1 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs rounded-lg transition-all"
                    >
                      Checkout
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ============================================================ */}
      {/* APPOINTMENT DETAILS DRAWER / MODAL */}
      {/* ============================================================ */}
      {selectedAppointmentForDetail && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#E8D8C4] border border-[#D9C8B3] rounded-2xl shadow-2xl p-6 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-[#36251D]" />
                <h3 className="font-serif text-lg font-medium text-[#36251D]">
                  Appointment Details
                </h3>
              </div>
              <button
                onClick={() => setSelectedAppointmentForDetail(null)}
                className="p-1.5 rounded-lg text-[#9A8678] hover:text-[#36251D] hover:bg-[#E8D8C4]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[#9A8678] font-mono uppercase text-[10px]">Client</span>
                  <span
                    className={`font-mono text-[10px] uppercase px-2 py-0.5 rounded-full border ${
                      selectedAppointmentForDetail.status === "Completed"
                        ? "bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30"
                        : "bg-[#36251D]/15 text-[#36251D] border-[#36251D]/30"
                    }`}
                  >
                    {selectedAppointmentForDetail.status}
                  </span>
                </div>
                <div className="text-base font-semibold text-[#36251D]">
                  {selectedAppointmentForDetail.customerName}
                </div>
                <div className="text-[#756257] flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#9A8678]" />
                  {selectedAppointmentForDetail.customerPhone}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3]">
                  <span className="text-[10px] text-[#9A8678] uppercase font-mono block">Service</span>
                  <span className="text-xs font-semibold text-[#36251D] block mt-0.5">
                    {selectedAppointmentForDetail.serviceName}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3]">
                  <span className="text-[10px] text-[#9A8678] uppercase font-mono block">Stylist</span>
                  <span className="text-xs font-semibold text-[#36251D] block mt-0.5">
                    {selectedAppointmentForDetail.staffName}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3]">
                  <span className="text-[10px] text-[#9A8678] uppercase font-mono block">Time Slot</span>
                  <span className="text-xs font-mono font-semibold text-[#36251D] block mt-0.5">
                    {selectedAppointmentForDetail.time}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3]">
                  <span className="text-[10px] text-[#9A8678] uppercase font-mono block">Ticket Price</span>
                  <span className="text-xs font-mono font-bold text-[#36251D] block mt-0.5">
                    {formatCurrency(selectedAppointmentForDetail.price)}
                  </span>
                </div>
              </div>

              {/* Status Actions */}
              <div className="pt-2 border-t border-[#D9C8B3] space-y-2">
                <div className="text-[10px] font-mono uppercase text-[#9A8678]">
                  Operational State Transition
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => {
                      updateAppointmentStatus(selectedAppointmentForDetail.id, "In-Service");
                      setSelectedAppointmentForDetail(null);
                    }}
                    className="p-2 rounded-xl bg-[#E8D8C4] hover:bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] font-semibold text-center transition-colors"
                  >
                    Start In-Chair
                  </button>
                  <button
                    onClick={() => {
                      updateAppointmentStatus(selectedAppointmentForDetail.id, "Completed");
                      setSelectedAppointmentForDetail(null);
                    }}
                    className="p-2 rounded-xl bg-[#E8D8C4] hover:bg-[#E8D8C4] border border-[#D9C8B3] text-[#10B981] font-semibold text-center transition-colors"
                  >
                    Mark Done
                  </button>
                  <button
                    onClick={() => {
                      updateAppointmentStatus(selectedAppointmentForDetail.id, "Cancelled");
                      setSelectedAppointmentForDetail(null);
                    }}
                    className="p-2 rounded-xl bg-[#E8D8C4] hover:bg-[#E8D8C4] border border-[#D9C8B3] text-[#F87171] font-semibold text-center transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#D9C8B3] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleOpenFormulaCard(selectedAppointmentForDetail.customerName)}
                  className="px-3 py-2 rounded-xl bg-[#E8D8C4] hover:bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Formula Notes</span>
                </button>

                <button
                  onClick={() => {
                    sendWhatsAppReminder(selectedAppointmentForDetail);
                  }}
                  className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Send 1-Click WhatsApp Appointment Reminder"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Send Reminder</span>
                </button>
              </div>

              {onGoToPosBilling && (
                <button
                  onClick={() => {
                    const apt = selectedAppointmentForDetail;
                    setSelectedAppointmentForDetail(null);
                    onGoToPosBilling(apt.customerName, apt.serviceName, apt.staffName);
                  }}
                  className="px-4 py-2 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Receipt className="w-4 h-4" />
                  <span>Send to POS Billing</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* NEW APPOINTMENT MODAL WITH DOUBLE-BOOKING CHECK */}
      {/* ============================================================ */}
      {showBookModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#E8D8C4] border border-[#D9C8B3] rounded-2xl shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-[#36251D]" />
                <h3 className="font-serif text-lg font-medium text-[#36251D]">
                  Book New Appointment
                </h3>
              </div>
              <button
                onClick={() => setShowBookModal(false)}
                className="p-1.5 rounded-lg text-[#9A8678] hover:text-[#36251D] hover:bg-[#E8D8C4]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {bookingConflictError && (
              <div className="p-3 rounded-xl bg-[#F87171]/10 border border-[#F87171]/30 text-[#F87171] text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{bookingConflictError}</span>
              </div>
            )}

            <form onSubmit={handleBookSubmit} noValidate className="space-y-4 text-xs">
              <div className="space-y-2">
                <label className="text-[11px] font-mono uppercase text-[#9A8678] block">
                  1. Customer Selection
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
                      setSelectedExistingCustomerId("");
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      customerMode === "new"
                        ? "bg-[#36251D] text-[#F2E7D5] shadow-sm font-bold"
                        : "text-[#756257] hover:text-[#36251D]"
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Customer</span>
                  </button>
                </div>
              </div>

              {customerMode === "existing" ? (
                <div className="space-y-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#9A8678]" />
                    <input
                      type="text"
                      placeholder="Search existing customer by name or phone..."
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl text-xs text-[#36251D] focus:outline-none focus:border-[#36251D]"
                    />
                  </div>

                  {selectedExistingCustomer ? (
                    <div className="p-3 rounded-xl bg-[#FBF8F2] border border-[#36251D]/40 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#36251D] flex items-center gap-1.5 truncate">
                          <UserCheck className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                          <span>{selectedExistingCustomer.name}</span>
                        </div>
                        <div className="text-[11px] font-mono text-[#756257] truncate">
                          {selectedExistingCustomer.phone || "No phone"}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedExistingCustomerId("")}
                        className="text-[11px] font-bold text-[#36251D] hover:underline shrink-0 cursor-pointer"
                      >
                        Change
                      </button>
                    </div>
                  ) : (
                    <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl max-h-40 overflow-y-auto divide-y divide-[#D9C8B3]/60">
                      {filteredModalCustomers.length > 0 ? (
                        filteredModalCustomers.slice(0, 25).map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setSelectedExistingCustomerId(c.id);
                              setCustName(c.name);
                              setCustPhone(c.phone || "");
                              if (c.preferredStaff && staff.some((s) => s.name === c.preferredStaff)) {
                                setStaffName(c.preferredStaff);
                              }
                            }}
                            className="w-full px-3 py-2 flex items-center justify-between hover:bg-[#E8D8C4]/70 text-left transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-[#36251D] truncate">{c.name}</div>
                              <div className="text-[11px] font-mono text-[#756257] truncate">
                                {c.phone || "No phone"}
                              </div>
                            </div>
                            <span className="text-[10px] font-mono font-bold text-[#36251D] shrink-0 ml-2">
                              Select
                            </span>
                          </button>
                        ))
                      ) : (
                        <div className="p-3 text-center space-y-2">
                          <p className="text-[11px] text-[#756257]">
                            {customers.length === 0
                              ? "No customers saved yet."
                              : `No customer found matching "${customerSearch}".`}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              const raw = customerSearch.trim();
                              setCustomerMode("new");
                              setSelectedExistingCustomerId("");
                              if (/^[0-9+\s-]+$/.test(raw) && phoneMatchKey(raw)) {
                                setCustPhone(raw);
                                setCustName("");
                              } else if (raw) {
                                setCustName(raw);
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#36251D] text-[#F2E7D5] text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Enter as New Customer</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3 p-3 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#36251D]">New Customer Details</span>
                    <span className="text-[10px] font-mono text-[#756257]">Auto-saved to CRM</span>
                  </div>
                  <div>
                    <label className="text-[11px] font-mono uppercase text-[#9A8678] block mb-1">
                      Client Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Vaishnav Rao"
                      value={custName}
                      onChange={(e) => setCustName(e.target.value)}
                      className="w-full px-3 py-2 bg-[#E8D8C4]/40 border border-[#D9C8B3] rounded-xl text-xs text-[#36251D] focus:outline-none focus:border-[#36251D]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-mono uppercase text-[#9A8678] block mb-1">
                      WhatsApp Contact Number *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={custPhone}
                      onChange={(e) => setCustPhone(e.target.value)}
                      className="w-full px-3 py-2 bg-[#E8D8C4]/40 border border-[#D9C8B3] rounded-xl text-xs text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono"
                    />
                  </div>
                  {phoneDuplicateMatch && (
                    <div className="p-2 rounded-lg bg-[#E8D8C4] border border-[#36251D]/30 text-[11px] text-[#36251D] flex items-center justify-between gap-2">
                      <span>
                        Matches existing customer <b>{phoneDuplicateMatch.name}</b> — will link without creating a duplicate.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomerMode("existing");
                          setSelectedExistingCustomerId(phoneDuplicateMatch.id);
                          setCustName(phoneDuplicateMatch.name);
                          setCustPhone(phoneDuplicateMatch.phone || "");
                        }}
                        className="font-bold underline shrink-0 cursor-pointer"
                      >
                        Select
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="text-[11px] font-mono uppercase text-[#36251D] block mb-1">
                  1. Select Category
                </label>
                <select
                  value={selectedModalCategory}
                  onChange={(e) => {
                    const cat = e.target.value;
                    setSelectedModalCategory(cat);
                    const matched = services.filter((s) => cat === "All" || s.category === cat);
                    if (matched.length > 0 && !matched.some((s) => s.name === serviceName)) {
                      setServiceName(matched[0].name);
                    }
                  }}
                  className="w-full px-3 py-2 bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl text-xs text-[#36251D] focus:outline-none focus:border-[#36251D]"
                >
                  {["All", "Waxing", "Hair", "Beard & Grooming", "Hair Colour", "Nails", "Skin & Spa", "Threading", "Hair Spa", "Massage", "Facial"].map((cat) => (
                    <option key={cat} value={cat}>
                      {cat} {cat === "All" ? `(${services.length})` : `(${services.filter((s) => s.category === cat).length})`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-mono uppercase text-[#9A8678] block mb-1">
                    2. Select Service
                  </label>
                  <select
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl text-xs text-[#36251D] focus:outline-none focus:border-[#36251D]"
                  >
                    {services
                      .filter((s) => selectedModalCategory === "All" || s.category === selectedModalCategory)
                      .map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name} ({formatCurrency(s.price)})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-mono uppercase text-[#9A8678] block mb-1">
                    Assigned Stylist
                  </label>
                  <select
                    value={staffName}
                    onChange={(e) => setStaffName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl text-xs text-[#36251D] focus:outline-none focus:border-[#36251D]"
                  >
                    {staff.map((st) => (
                      <option key={st.id} value={st.name}>
                        {st.name} ({st.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-mono uppercase text-[#9A8678] block mb-1">
                  Time Slot
                </label>
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl text-xs text-[#36251D] focus:outline-none focus:border-[#36251D]"
                >
                  {timelineHours.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-mono uppercase text-[#9A8678] block mb-1">
                  Consultation Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Needs patch test / Prefer ammonia-free color"
                  value={bookingNotes}
                  onChange={(e) => setBookingNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl text-xs text-[#36251D] focus:outline-none focus:border-[#36251D]"
                />
              </div>

              <div className="pt-3 border-t border-[#D9C8B3] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowBookModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#E8D8C4] hover:bg-[#E8D8C4] text-[#756257] hover:text-[#36251D] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer"
                >
                  Confirm Reservation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Clinical Formula Modal */}
      {activeFormulaCustomer && (
        <ClientFormulaModal
          customer={activeFormulaCustomer}
          invoices={invoices}
          onClose={() => setActiveFormulaCustomer(null)}
          onUpdateFormula={(cid, formula) => {
            if (cid.startsWith("temp_")) {
              addCustomer({
                name: activeFormulaCustomer.name,
                phone: activeFormulaCustomer.phone || "",
                formulaNotes: formula,
                lastService: activeFormulaCustomer.lastService,
                preferredStaff: activeFormulaCustomer.preferredStaff,
              });
            } else {
              updateCustomer(cid, { formulaNotes: formula });
            }
            setActiveFormulaCustomer(null);
          }}
        />
      )}
    </div>
  );
}
