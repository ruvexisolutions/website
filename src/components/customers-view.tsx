"use client";

import React, { useMemo, useState } from "react";
import { useRuvexi } from "@/lib/ruvexi-context";
import { RuvexiApi } from "@/lib/api-client";
import { filterByBranch, useBranchScope } from "@/lib/branch-scope";
import { formatCurrency, getCustomerAvatarSrc, downloadCsvFile } from "@/lib/utils";
import { normalizeRole } from "@/lib/role-permissions";
import { findCustomerByPhone } from "@/lib/phone-utils";
import { CustomerProfile } from "@/lib/types";
import { ClientFormulaModal } from "./client-formula-modal";
import { CustomerDetailView } from "./customers/customer-detail-view";
import { MembershipLoyaltyManager } from "./customers/membership-loyalty-manager";
import { ImportClientsModal } from "./import-clients-modal";
import { WhatsAppCampaignRunnerModal } from "./whatsapp-campaign-runner-modal";
import {
  Users,
  Search,
  Plus,
  Crown,
  Phone,
  Mail,
  Calendar,
  Sparkles,
  Receipt,
  MessageSquare,
  ShieldCheck,
  TrendingUp,
  Tag,
  Clock,
  Send,
  X,
  Filter,
  Download,
  UploadCloud,
  History,
  Gift,
  ChevronDown,
  Award,
  Pencil,
} from "lucide-react";

interface CustomersViewProps {
  onGoToPos?: (customerId: string) => void;
  onGoToBooking?: (customerName: string, customerPhone: string) => void;
  activeBranch?: string;
}

export function CustomersView({ onGoToPos, onGoToBooking, activeBranch }: CustomersViewProps) {
  const {
    user,
    salon,
    customers: rawCustomers,
    invoices: rawInvoices,
    appointments: rawAppointments,
    feedbacks,
    addCustomer,
    updateCustomer,
    showToast,
    refreshWorkspace,
  } = useRuvexi();

  const { branches, effectiveBranchId, isUserLocked } = useBranchScope(user, activeBranch, salon.branch);
  const customers = useMemo(
    () => filterByBranch(rawCustomers, effectiveBranchId, branches.length, isUserLocked),
    [rawCustomers, effectiveBranchId, branches.length, isUserLocked]
  );
  const invoices = useMemo(
    () => filterByBranch(rawInvoices, effectiveBranchId, branches.length, isUserLocked),
    [rawInvoices, effectiveBranchId, branches.length, isUserLocked]
  );
  const appointments = useMemo(
    () => filterByBranch(rawAppointments, effectiveBranchId, branches.length, isUserLocked),
    [rawAppointments, effectiveBranchId, branches.length, isUserLocked]
  );

  const [detailCustomerId, setDetailCustomerId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [tierFilter, setTierFilter] = useState<string>("All");
  const [selectedCustomerForModal, setSelectedCustomerForModal] =
    useState<any>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showWhatsAppCampaignModal, setShowWhatsAppCampaignModal] = useState(false);
  const isManagerRole = normalizeRole(user?.role) === "SALON_MANAGER";
  const [showMembershipLoyalty, setShowMembershipLoyalty] = useState(false);
  const [expandedHistoryCustomerId, setExpandedHistoryCustomerId] = useState<string | null>(null);

  // New customer form state
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("+91 ");
  const [newEmail, setNewEmail] = useState("");
  const [newGender, setNewGender] = useState<"Female" | "Male" | "Other">("Female");
  const [newNotes, setNewNotes] = useState("");

  // Owner Edit Customer modal state
  const [editingCustomer, setEditingCustomer] = useState<any | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editGender, setEditGender] = useState("Female");
  const [editBirthday, setEditBirthday] = useState("");
  const [editVipTier, setEditVipTier] = useState("Standard");
  const [editLoyaltyPoints, setEditLoyaltyPoints] = useState("0");
  const [editPreferredStaff, setEditPreferredStaff] = useState("");
  const [editFormulaNotes, setEditFormulaNotes] = useState("");
  const [editBranchId, setEditBranchId] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const openEditCustomerModal = (cust: any) => {
    setEditingCustomer(cust);
    setEditName(cust.name || "");
    setEditPhone(cust.phone || "");
    setEditEmail(cust.email || "");
    setEditGender(cust.gender || "Female");
    setEditBirthday(cust.birthday || "");
    setEditVipTier(cust.vipTier || "Standard");
    setEditLoyaltyPoints(String(cust.loyaltyPoints ?? 0));
    setEditPreferredStaff(cust.preferredStaff || "");
    setEditFormulaNotes(cust.formulaNotes || "");
    setEditBranchId(cust.branchId || "");
    setEditError(null);
  };

  const handleSaveCustomerEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;
    const cleanName = editName.trim();
    const cleanPhone = editPhone.trim();
    if (!cleanName || !cleanPhone) {
      setEditError("Name and phone number are required.");
      return;
    }
    setIsSavingEdit(true);
    setEditError(null);
    try {
      const payload: Record<string, any> = {
        name: cleanName,
        phone: cleanPhone,
        email: editEmail.trim(),
        gender: editGender,
        birthday: editBirthday.trim(),
        vipTier: editVipTier,
        loyaltyPoints: Math.max(0, Number.parseInt(editLoyaltyPoints || "0", 10) || 0),
        preferredStaff: editPreferredStaff.trim(),
        formulaNotes: editFormulaNotes,
      };
      if (isManagerRole && editBranchId) payload.branchId = editBranchId;
      await RuvexiApi.updateCustomer(editingCustomer.id, payload);
      await refreshWorkspace?.();
      showToast(`Updated details for ${cleanName}.`, "success");
      setEditingCustomer(null);
    } catch (err: any) {
      setEditError(err?.message || "Failed to update customer details.");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const renderEditCustomerModal = () =>
    editingCustomer ? (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
        <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl shadow-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
            <h3 className="font-serif font-bold text-[#36251D] text-base">
              Edit Customer Details
            </h3>
            <button
              type="button"
              onClick={() => !isSavingEdit && setEditingCustomer(null)}
              className="text-[#756257] hover:text-[#36251D] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleSaveCustomerEdit} className="mt-4 space-y-3 text-xs">
            <div>
              <label className="block font-bold text-[#756257] mb-1">Full Name *</label>
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-[#F2E7D5] border border-[#D9C8B3] text-[#36251D] outline-none focus:border-[#36251D]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#756257] mb-1">Phone Number *</label>
              <input
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-[#F2E7D5] border border-[#D9C8B3] text-[#36251D] outline-none focus:border-[#36251D]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[#756257] mb-1">Email</label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F2E7D5] border border-[#D9C8B3] text-[#36251D] outline-none focus:border-[#36251D]"
                />
              </div>
              <div>
                <label className="block font-bold text-[#756257] mb-1">Gender</label>
                <select
                  value={editGender}
                  onChange={(e) => setEditGender(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F2E7D5] border border-[#D9C8B3] text-[#36251D] outline-none focus:border-[#36251D]"
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[#756257] mb-1">Date of Birth</label>
                <input
                  type="date"
                  value={editBirthday}
                  onChange={(e) => setEditBirthday(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F2E7D5] border border-[#D9C8B3] text-[#36251D] outline-none focus:border-[#36251D]"
                />
              </div>
              <div>
                <label className="block font-bold text-[#756257] mb-1">Loyalty Points</label>
                <input
                  type="number"
                  min="0"
                  value={editLoyaltyPoints}
                  onChange={(e) => setEditLoyaltyPoints(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F2E7D5] border border-[#D9C8B3] text-[#36251D] outline-none focus:border-[#36251D]"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[#756257] mb-1">Membership Tier</label>
                <select
                  value={editVipTier}
                  onChange={(e) => setEditVipTier(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F2E7D5] border border-[#D9C8B3] text-[#36251D] outline-none focus:border-[#36251D]"
                >
                  <option value="Standard">Standard</option>
                  <option value="Silver Regular">Silver Regular</option>
                  <option value="Gold Member">Gold Member</option>
                  <option value="Platinum Member">Platinum Member</option>
                  <option value="VIP / Diamond Member">VIP / Diamond Member</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-[#756257] mb-1">Preferred Stylist</label>
                <input
                  value={editPreferredStaff}
                  onChange={(e) => setEditPreferredStaff(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F2E7D5] border border-[#D9C8B3] text-[#36251D] outline-none focus:border-[#36251D]"
                />
              </div>
            </div>
            {isManagerRole && branches.length > 1 && (
              <div>
                <label className="block font-bold text-[#756257] mb-1">Branch</label>
                <select
                  value={editBranchId}
                  onChange={(e) => setEditBranchId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F2E7D5] border border-[#D9C8B3] text-[#36251D] outline-none focus:border-[#36251D]"
                >
                  {branches.map((b: any) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block font-bold text-[#756257] mb-1">Technical Formula & Notes</label>
              <textarea
                rows={3}
                value={editFormulaNotes}
                onChange={(e) => setEditFormulaNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F2E7D5] border border-[#D9C8B3] text-[#36251D] outline-none focus:border-[#36251D]"
              />
            </div>
            {editError && (
              <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-700 font-semibold">
                {editError}
              </div>
            )}
            <div className="pt-2 flex gap-2">
              <button
                type="button"
                disabled={isSavingEdit}
                onClick={() => setEditingCustomer(null)}
                className="flex-1 py-2.5 bg-[#E8D8C4] text-[#756257] hover:text-[#36251D] font-bold rounded-xl border border-[#D9C8B3] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingEdit}
                className="flex-1 py-2.5 bg-[#36251D] hover:bg-[#241710] disabled:opacity-60 text-[#F2E7D5] font-bold rounded-xl cursor-pointer"
              >
                {isSavingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </div>
    ) : null;

  const filteredCustomers = customers.filter((c) => {
    const tags = Array.isArray(c.tags) ? c.tags : [];
    const matchesSearch =
      (c.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.phone || "").includes(searchQuery) ||
      (c.email || "").toLowerCase().includes(searchQuery.toLowerCase());

    const matchesTier =
      tierFilter === "All" ||
      (tierFilter === "VIP" && c.vipTier?.includes("VIP")) ||
      (tierFilter === "At-Risk" && (tags.includes("At-Risk Inactive") || c.vipTier === "At-Risk")) ||
      (tierFilter === "Birthdays" && (c.birthday || tags.some((t) => t.toLowerCase().includes("birthday")))) ||
      c.vipTier === tierFilter;

    return matchesSearch && matchesTier;
  });

  const totalLifetimeValue = customers.reduce((acc, c) => acc + c.totalSpent, 0);
  const vipCount = customers.filter((c) => c.vipTier?.includes("VIP")).length;
  const avgVisits = Math.round(
    customers.reduce((acc, c) => acc + c.visitsCount, 0) / (customers.length || 1)
  );

  const handleExportCSV = () => {
    downloadCsvFile(
      `Ruvexi_clients_${new Date().toISOString().split("T")[0]}.csv`,
      ["Name", "Phone", "Email", "Tier", "Total Visits", "Total Spend (INR)", "Last Service", "Tags"],
      customers.map((c) => [
        c.name || "",
        c.phone || "",
        c.email || "",
        c.vipTier || "Regular",
        c.visitsCount ?? c.totalVisits ?? 0,
        c.totalSpent ?? c.totalSpend ?? 0,
        c.lastService || "",
        Array.isArray(c.tags) ? c.tags.join("; ") : "",
      ])
    );
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      showToast("Please enter the customer's full name.", "error");
      return;
    }
    if (!newPhone.trim() || newPhone.replace(/\D/g, "").length < 7) {
      showToast("Please enter a valid phone number.", "error");
      return;
    }
    const existingMatch = findCustomerByPhone(customers, newPhone);
    if (existingMatch) {
      updateCustomer(existingMatch.id, {
        ...(newEmail.trim() && !existingMatch.email ? { email: newEmail.trim() } : {}),
        ...(newNotes.trim() && !existingMatch.notes ? { notes: newNotes.trim() } : {}),
      });
      showToast(`Customer "${existingMatch.name}" already exists with this number — updated existing profile.`, "info");
      setShowAddModal(false);
      return;
    }
    addCustomer({
      name: newName.trim(),
      phone: newPhone.trim(),
      email: newEmail.trim(),
      gender: newGender,
      lastService: "",
      tags: ["New Client"],
      notes: newNotes.trim(),
      vipTier: "Standard",
      patchTestStatus: "Pending",
      patchTestDate: "",
      rebookingCadenceDays: 30,
    });

    setShowAddModal(false);
    setNewName("");
    setNewPhone("+91 ");
    setNewEmail("");
    setNewGender("Female");
    setNewNotes("");
  };

  const handleWhatsAppClick = (c: any) => {
    const text = encodeURIComponent(
      `Hi ${c.name}! ✨ From Ruvexi: We hope you are loving your look! Your stylist ${c.preferredStaff || "specialist"} wanted to check in. Would you like to reserve a chair for your next visit?`
    );
    const cleanPhone = c.phone.replace(/[^0-9]/g, "");
    window.open(`https://wa.me/${cleanPhone}?text=${text}`, "_blank");
  };

  const handleRecallWhatsAppClick = (c: any) => {
    const text = encodeURIComponent(
      `Hi ${c.name}! ✨ We miss seeing you at Ruvexi! It's been a little while since your last visit. We've reserved an exclusive 15% VIP welcome-back privilege for you this month. Would you like us to save a chair for your next styling session?`
    );
    const cleanPhone = c.phone.replace(/[^0-9]/g, "");
    window.open(`https://wa.me/${cleanPhone}?text=${text}`, "_blank");
  };

  const detailCustomer = detailCustomerId
    ? customers.find((c) => c.id === detailCustomerId) || null
    : null;

  if (detailCustomer) {
    return (
      <>
        <CustomerDetailView
          customer={detailCustomer}
          invoices={invoices}
          appointments={appointments}
          feedbacks={feedbacks}
          onBack={() => setDetailCustomerId(null)}
          onGoToPos={onGoToPos}
          onGoToBooking={onGoToBooking}
          onOpenFormula={(cust) => setSelectedCustomerForModal(cust)}
          onEditCustomer={isManagerRole ? (cust) => openEditCustomerModal(cust) : undefined}
        />
        {selectedCustomerForModal && (
          <ClientFormulaModal
            customer={selectedCustomerForModal}
            invoices={invoices}
            onClose={() => setSelectedCustomerForModal(null)}
            onUpdateFormula={(cid, newFormula) => {
              updateCustomer(cid, { formulaNotes: newFormula });
              showToast(`Updated technical profile & formula for ${selectedCustomerForModal.name}`, "success");
            }}
          />
        )}
        {renderEditCustomerModal()}
      </>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Metrics */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-5 sm:p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#36251D]/10 border border-[#36251D]/30 flex items-center justify-center text-[#36251D] shadow-lg shadow-[#FACC15]/5 shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-serif font-bold text-[#36251D] tracking-tight">
                Client CRM & Formula Registry
              </h1>
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded-full bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3]">
                {customers.length} Clients
              </span>
            </div>
            <p className="text-xs text-[#9A8678] mt-0.5">
              Technical hair/skin formula cards • Lifetime value tracking • Patch test safety records
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => setShowMembershipLoyalty(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#E8D8C4] hover:bg-[#DFCCB3] text-[#36251D] border border-[#36251D]/30 font-bold text-xs rounded-xl transition-all cursor-pointer shadow-sm"
            title="Manage Membership Plans, Loyalty Card Rules & Card Lookup"
          >
            <Award className="w-4 h-4 text-[#A97843]" />
            <span>Memberships &amp; Loyalty</span>
          </button>
          {isManagerRole && (
            <>
              <button
                onClick={() => setShowWhatsAppCampaignModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#122c1a] hover:bg-[#163821] text-[#22c55e] border border-[#22c55e]/40 hover:border-[#22c55e]/70 font-semibold text-xs rounded-xl transition-all cursor-pointer shadow-sm"
                title="Send bulk personalized WhatsApp messages (No API needed)"
              >
                <MessageSquare className="w-4 h-4 text-[#22c55e]" />
                <span className="hidden sm:inline">WhatsApp Campaign</span>
              </button>
              <button
                onClick={() => setShowImportModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#E8D8C4] hover:bg-[#D9C8B3] text-emerald-700 border border-emerald-500/30 hover:border-emerald-500/60 font-semibold text-xs rounded-xl transition-all cursor-pointer shadow-sm"
                title="Import client directory from Excel (.xlsx, .xls) or CSV"
              >
                <UploadCloud className="w-4 h-4 text-emerald-700" />
                <span className="hidden sm:inline">Import Excel / CSV</span>
              </button>
              <button
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] border border-[#D9C8B3] hover:border-[#36251D]/40 font-medium text-xs rounded-xl transition-all cursor-pointer shadow-sm"
                title="Download client directory as CSV spreadsheet"
              >
                <Download className="w-4 h-4 text-[#36251D]" />
                <span className="hidden sm:inline">Export CSV</span>
              </button>
            </>
          )}
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs rounded-xl shadow-lg shadow-[#FACC15]/10 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add New Client
          </button>
        </div>
      </div>

      {/* Summary KPI Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-4 rounded-xl">
          <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider block">
            Client Lifetime Spend
          </span>
          <span className="text-lg font-mono font-bold text-[#36251D] mt-1 block">
            {formatCurrency(totalLifetimeValue)}
          </span>
        </div>
        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-4 rounded-xl">
          <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider block">
            VIP Diamond Tiers
          </span>
          <span className="text-lg font-mono font-bold text-[#36251D] mt-1 block">
            {vipCount} VIP Clients
          </span>
        </div>
        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-4 rounded-xl">
          <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider block">
            Average Chair Visits
          </span>
          <span className="text-lg font-mono font-bold text-[#36251D] mt-1 block">
            {avgVisits} visits / client
          </span>
        </div>
        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-4 rounded-xl">
          <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider block">
            Patch Test Safety Rate
          </span>
          <span className="text-lg font-mono font-bold text-emerald-400 mt-1 block">
            {customers.length
              ? `${Math.round(
                  (customers.filter((c) => c.patchTestStatus === "Valid" || c.patchTestStatus === "Not Required").length /
                    customers.length) *
                    100
                )}% Verified`
              : "No clients yet"}
          </span>
        </div>
      </div>

      {/* Search & Tier Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A8678]" />
          <input
            type="text"
            placeholder="Search by name, phone (+91) or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-xs bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D] font-medium"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1">
          {["All", "VIP", "Gold VIP", "Silver Regular", "At-Risk", "Birthdays"].map((tier) => (
            <button
              key={tier}
              onClick={() => setTierFilter(tier)}
              className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap transition-all border flex items-center gap-1 ${
                tierFilter === tier
                  ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D] shadow-sm"
                  : "bg-[#E8D8C4] text-[#756257] border-[#D9C8B3] hover:text-[#36251D]"
              }`}
            >
              {tier === "Birthdays" && <Gift className="w-3.5 h-3.5" />}
              <span>{tier}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Client Cards Grid */}
      {filteredCustomers.length === 0 ? (
        <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-12 rounded-2xl text-center space-y-4 max-w-md mx-auto shadow-xl">
          <div className="w-16 h-16 rounded-full bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] flex items-center justify-center mx-auto">
            <Users className="w-8 h-8" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-base text-[#36251D]">No Clients Found</h3>
            <p className="text-xs text-[#9A8678] mt-1">
              No salon clients match "{searchQuery}" with tier filter "{tierFilter}".
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              onClick={() => {
                setSearchQuery("");
                setTierFilter("All");
              }}
              className="px-4 py-2 bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3] text-[#36251D] font-bold text-xs rounded-xl transition-all cursor-pointer"
            >
              Reset Filters
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs rounded-xl shadow-xs transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add New Client
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCustomers.map((cust) => (
            <div
              key={cust.id}
              className="bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl p-5 flex flex-col justify-between hover:border-[#36251D]/50 hover:bg-[#E8D8C4] transition-all shadow-lg"
            >
              <div>
                {/* Header with VIP Pill & Initials */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#E8D8C4] border border-[#D9C8B3] overflow-hidden shrink-0 shadow-md">
                      <img
                        src={getCustomerAvatarSrc(cust.gender)}
                        alt={cust.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => setDetailCustomerId(cust.id)}
                        className="font-bold text-[#36251D] hover:underline text-sm leading-tight text-left cursor-pointer"
                      >
                        {cust.name}
                      </button>
                      <p className="text-xs text-[#9A8678] font-mono mt-0.5">{cust.phone}</p>
                    </div>
                  </div>

                  <span
                    className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3]"
                  >
                    <Crown className="w-3 h-3 fill-current text-[#36251D]" />
                    {cust.vipTier || "Gold VIP"}
                  </span>
                </div>

                {/* Tags */}
                <div className="flex flex-wrap gap-1 mt-3">
                  {(cust.tags || []).map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-md bg-[#E8D8C4] text-[#756257] border border-[#D9C8B3]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

                {/* Spend Metrics & Preferred Stylist */}
                <div className="mt-4 pt-3 border-t border-[#D9C8B3] grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-2 rounded-lg">
                    <span className="text-[10px] text-[#9A8678] font-mono uppercase block">SPENT</span>
                    <span className="font-bold text-[#36251D] font-mono text-xs">
                      {formatCurrency(cust.totalSpent)}
                    </span>
                  </div>
                  <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-2 rounded-lg">
                    <span className="text-[10px] text-[#9A8678] font-mono uppercase block">VISITS</span>
                    <span className="font-bold text-[#36251D] font-mono text-xs">{cust.visitsCount}x</span>
                  </div>
                  <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-2 rounded-lg">
                    <span className="text-[10px] text-[#9A8678] font-mono uppercase block">POINTS</span>
                    <span className="font-bold text-[#36251D] font-mono text-xs">{cust.loyaltyPoints}</span>
                    {(cust as any).loyaltyCardNumber && (
                      <span className="block text-[9px] font-mono text-[#A97843] truncate mt-0.5">
                        {(cust as any).loyaltyCardNumber}
                      </span>
                    )}
                  </div>
                </div>

                {/* Technical Formula Snippet */}
                {cust.formulaNotes && (
                  <div className="mt-3 p-2.5 bg-[#FBF8F2] rounded-lg border border-[#D9C8B3] text-[11px]">
                    <span className="font-mono text-[#36251D] flex items-center gap-1 font-bold">
                      <Sparkles className="w-3 h-3 text-[#36251D]" /> Formula:
                    </span>
                    <p className="text-[#756257] line-clamp-1 mt-0.5 font-mono">{cust.formulaNotes}</p>
                  </div>
                )}

                {/* At-Risk Direct Recall WhatsApp Button */}
                {((cust.tags || []).includes("At-Risk Inactive") || cust.vipTier === "At-Risk") && (
                  <button
                    onClick={() => handleRecallWhatsAppClick(cust)}
                    className="w-full mt-3 py-2 px-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 text-rose-400" />
                    <span>Send Recall WhatsApp (15% Off VIP)</span>
                  </button>
                )}

                {/* Expandable Visit History Timeline */}
                <div className="mt-3 pt-2.5 border-t border-[#D9C8B3]/80">
                  <button
                    onClick={() =>
                      setExpandedHistoryCustomerId(
                        expandedHistoryCustomerId === cust.id ? null : cust.id
                      )
                    }
                    className="w-full py-1.5 px-2 rounded-lg bg-[#FBF8F2] hover:bg-[#E8D8C4] border border-[#D9C8B3] text-[11px] text-[#756257] hover:text-[#36251D] flex items-center justify-between transition-colors cursor-pointer font-mono"
                  >
                    <span className="flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-[#36251D]" />
                      <span>Visit History Timeline ({cust.visitsCount})</span>
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#9A8678] transition-transform ${
                        expandedHistoryCustomerId === cust.id ? "rotate-180 text-[#36251D]" : ""
                      }`}
                    />
                  </button>

                  {expandedHistoryCustomerId === cust.id && (
                    <div className="mt-2.5 p-3 rounded-lg bg-[#FBF8F2] border border-[#D9C8B3] space-y-2.5 text-xs animate-in fade-in duration-150">
                      <div className="flex items-center justify-between text-[10px] font-mono uppercase text-[#9A8678] border-b border-[#D9C8B3] pb-1">
                        <span>Past Service Record</span>
                        <span>Amount</span>
                      </div>
                      <div className="space-y-2">
                        {(() => {
                          const custInvoices = invoices.filter(
                            (inv) =>
                              inv.customerId === cust.id ||
                              (cust.phone && inv.customerPhone === cust.phone) ||
                              inv.customerName.toLowerCase() === cust.name.toLowerCase()
                          );
                          if (custInvoices.length === 0) {
                            return (
                              <div className="text-[11px] text-[#9A8678] py-1">
                                No billed invoices yet for {cust.name}.
                              </div>
                            );
                          }
                          return custInvoices.slice(0, 4).map((inv) => (
                            <div
                              key={inv.id}
                              className="flex items-start justify-between gap-2 pt-1 first:pt-0 border-t first:border-t-0 border-white/[0.04]"
                            >
                              <div>
                                <div className="font-medium text-[#36251D] text-[11px]">
                                  {(inv.items || []).map((i: any) => i.name).join(" + ") || inv.invoiceNumber}
                                </div>
                                <div className="text-[10px] text-[#9A8678] font-mono">
                                  {inv.date || inv.createdAt?.slice(0, 10) || "Recent"} • {inv.paymentMethod}
                                </div>
                              </div>
                              <span className="font-mono text-[#36251D] text-[11px] font-semibold">
                                {formatCurrency(inv.grandTotal || inv.total || 0)}
                              </span>
                            </div>
                          ));
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions Bar */}
              <div className="mt-4 pt-3 border-t border-[#D9C8B3] flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDetailCustomerId(cust.id)}
                    className="inline-flex items-center gap-1 font-bold text-[#36251D] hover:underline cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" /> View Profile
                  </button>
                  <button
                    onClick={() => setSelectedCustomerForModal(cust)}
                    className="inline-flex items-center gap-1 font-bold text-[#756257] hover:text-[#36251D] hover:underline cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Formula
                  </button>
                  {isManagerRole && (
                    <button
                      type="button"
                      onClick={() => openEditCustomerModal(cust)}
                      className="inline-flex items-center gap-1 font-bold text-[#756257] hover:text-[#36251D] hover:underline cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleWhatsAppClick(cust)}
                    className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/30 transition-colors cursor-pointer"
                    title="WhatsApp Client"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>

                  {onGoToBooking && (
                    <button
                      onClick={() => onGoToBooking(cust.name, cust.phone)}
                      className="px-2.5 py-1.5 bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3] text-[#36251D] rounded-lg text-[11px] font-bold transition-all shadow-sm flex items-center gap-1 cursor-pointer"
                    >
                      <Calendar className="w-3 h-3" /> Book
                    </button>
                  )}

                  {onGoToPos && (
                    <button
                      onClick={() => onGoToPos(cust.id)}
                      className="px-2.5 py-1.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] rounded-lg text-[11px] font-bold transition-all shadow-sm flex items-center gap-1 cursor-pointer"
                    >
                      <Receipt className="w-3 h-3" /> Bill
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 360 Client Technical Formula Modal */}
      {selectedCustomerForModal && (
        <ClientFormulaModal
          customer={selectedCustomerForModal}
          invoices={invoices}
          onClose={() => setSelectedCustomerForModal(null)}
          onUpdateFormula={(cid, newFormula) => {
            updateCustomer(cid, { formulaNotes: newFormula });
          }}
        />
      )}

      {/* Add Client Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in">
          <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl shadow-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
              <h3 className="font-serif font-bold text-[#36251D] text-base">
                Create Client Profile & Technical Record
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-[#9A8678] hover:text-[#36251D] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} noValidate className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-mono text-[11px] text-[#756257] block mb-1">Full Client Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shalini Roy"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono"
                  />
                </div>
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="client@mail.com"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Gender</label>
                  <select
                    value={newGender}
                    onChange={(e) => setNewGender(e.target.value as "Female" | "Male" | "Other")}
                    className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-medium"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Notes / Formula</label>
                  <input
                    type="text"
                    placeholder="Optional client notes"
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-medium"
                  />
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 bg-[#E8D8C4] text-[#756257] hover:text-[#36251D] font-bold rounded-xl border border-[#D9C8B3] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold rounded-xl shadow-md shadow-[#FACC15]/10 cursor-pointer"
                >
                  Create Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Excel / CSV Import Modal */}
      <ImportClientsModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onSuccess={() => {
          refreshWorkspace?.();
        }}
      />

      {/* 1-Click WhatsApp Campaign Runner (No Meta API) */}
      <WhatsAppCampaignRunnerModal
        isOpen={showWhatsAppCampaignModal}
        onClose={() => setShowWhatsAppCampaignModal(false)}
        customers={customers}
        salonName={salon?.name || ""}
        salonSlug={salon?.slug || ""}
      />

      <MembershipLoyaltyManager
        isOpen={showMembershipLoyalty}
        onClose={() => setShowMembershipLoyalty(false)}
        onOpenCustomer={(cid) => {
          setShowMembershipLoyalty(false);
          setDetailCustomerId(cid);
        }}
      />
      {renderEditCustomerModal()}
    </div>
  );
}
