"use client";

import React, { useState, useEffect } from "react";
import { useRuvexi, type Staff } from "@/lib/ruvexi-context";
import { formatCurrency } from "@/lib/utils";
import { RuvexiApi } from "@/lib/api-client";
import { filterByBranch, isUserBranchLocked, resolveActiveBranchId } from "@/lib/branch-scope";
import { normalizeRole } from "@/lib/role-permissions";
import { StaffDetailView } from "./staff/staff-detail-view";
import { PayrollView } from "./staff/payroll-view";
import {
  Users,
  Clock,
  Award,
  DollarSign,
  TrendingUp,
  UserPlus,
  Star,
  CheckCircle2,
  Coffee,
  LogOut,
  Phone,
  Sparkles,
  Percent,
  X,
  Edit2,
  Calendar,
  Crown,
  ShieldCheck,
  Scissors,
  Lock,
  Mail,
  Copy,
  Check,
  Headphones,
  ExternalLink,
  Building2,
  ArrowRightLeft,
  Store,
  BarChart3,
  Banknote,
  MapPin,
  WifiOff,
} from "lucide-react";

export function StaffView({ activeBranch }: { activeBranch?: string } = {}) {
  const { user, salon, staff: rawStaff, invoices, appointments, feedbacks, toggleStaffStatus, updateStaff, updateStaffCommission, addStaffMember, showToast } = useRuvexi();
  const isOwner = normalizeRole(user?.role) === "SALON_MANAGER";

  const [staffTab, setStaffTab] = useState<"roster" | "payroll">("roster");
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"SALON_RECEPTIONIST" | "SALON_STAFF">("SALON_RECEPTIONIST");
  const [isInviting, setIsInviting] = useState(false);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);

  // Multi-Branch Management States
  const [branches, setBranches] = useState<any[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>("");

  const effectiveBranchId = React.useMemo(
    () => resolveActiveBranchId(branches, user, activeBranch, salon.branch),
    [branches, user, activeBranch, salon.branch]
  );

  const staff = React.useMemo(
    () => filterByBranch(rawStaff as any[], effectiveBranchId, branches.length, isUserBranchLocked(user)),
    [rawStaff, effectiveBranchId, branches.length, user]
  );
  const [showBranchModal, setShowBranchModal] = useState(false);
  const [branchName, setBranchName] = useState("");
  const [branchCity, setBranchCity] = useState("");
  const [branchAddress, setBranchAddress] = useState("");
  const [branchPhone, setBranchPhone] = useState("");
  const [branchChairs, setBranchChairs] = useState(1);
  const [isCreatingBranch, setIsCreatingBranch] = useState(false);

  // Staff Re-allotment State
  const [reallotStaffId, setReallotStaffId] = useState<string | null>(null);
  const [targetBranchId, setTargetBranchId] = useState<string>("");

  const [editingCommissionId, setEditingCommissionId] = useState<string | null>(null);
  const [newCommissionRate, setNewCommissionRate] = useState<number>(15);

  // Load branches
  useEffect(() => {
    async function loadBranches() {
      try {
        const list = await RuvexiApi.getBranches();
        if (Array.isArray(list) && list.length > 0) {
          setBranches(list);
          setSelectedBranchId(list[0].id);
        } else {
          const fallback = [{ id: "brn_flagship", name: salon.branch || "Main Studio", city: salon.city || "" }];
          setBranches(fallback);
          setSelectedBranchId("brn_flagship");
        }
      } catch {
        const fallback = [{ id: "brn_flagship", name: salon.branch || "Main Studio", city: salon.city || "" }];
        setBranches(fallback);
        setSelectedBranchId("brn_flagship");
      }
    }
    loadBranches();
  }, [salon.id, salon.branch, salon.city]);

  // Form State for new staff
  const [name, setName] = useState("");
  const [role, setRole] = useState("Senior Hair Stylist");
  const [specialties, setSpecialties] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [commissionRate, setCommissionRate] = useState(15);
  const [avatar, setAvatar] = useState("");
  const [addSystemRole, setAddSystemRole] = useState<"SALON_STAFF" | "SALON_RECEPTIONIST">("SALON_STAFF");
  const [addSalaryType, setAddSalaryType] = useState<"commission_only" | "fixed_salary" | "base_plus_commission">("base_plus_commission");
  const [addBaseSalary, setAddBaseSalary] = useState("0");
  const [addPayCycle, setAddPayCycle] = useState<"monthly" | "weekly">("monthly");
  const [addPayoutUpi, setAddPayoutUpi] = useState("");

  // Edit Staff Modal State
  const [editingStaffMember, setEditingStaffMember] = useState<any | null>(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState("Senior Hair Stylist");
  const [editPhone, setEditPhone] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editSpecialties, setEditSpecialties] = useState("");
  const [editCommissionRate, setEditCommissionRate] = useState(15);
  const [editBranchId, setEditBranchId] = useState("");
  const [editSystemRole, setEditSystemRole] = useState<"SALON_STAFF" | "SALON_RECEPTIONIST">("SALON_STAFF");
  const [editSalaryType, setEditSalaryType] = useState<"commission_only" | "fixed_salary" | "base_plus_commission">("commission_only");
  const [editBaseSalary, setEditBaseSalary] = useState("0");
  const [editPayCycle, setEditPayCycle] = useState<"monthly" | "weekly">("monthly");
  const [editPayoutUpi, setEditPayoutUpi] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [presenceData, setPresenceData] = useState<any | null>(null);

  useEffect(() => {
    if (!isOwner) return;
    let active = true;
    const loadPresence = () => {
      RuvexiApi.getStaffPresence(effectiveBranchId || undefined)
        .then((res) => {
          if (active && res) setPresenceData(res);
        })
        .catch(() => {});
    };
    loadPresence();
    const timer = setInterval(loadPresence, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [isOwner, effectiveBranchId]);

  const presenceById = React.useMemo(() => {
    const map = new Map<string, any>();
    for (const row of presenceData?.staff || []) {
      if (row?.id) map.set(row.id, row);
    }
    return map;
  }, [presenceData]);

  const isStaffMemberOnline = (s: Staff) => {
    const live = presenceById.get(s.id) || s;
    if (typeof live.isOnline === "boolean") return live.isOnline;
    return live.status === "clocked_in" || live.isClockedIn;
  };

  const getEffectiveCommission = (s: Staff) =>
    s.todayCommission && s.todayCommission > 0
      ? s.todayCommission
      : Math.round(((s.todayRevenue || s.todayEarnings || 0) * (s.commissionRate || 0)) / 100);

  // Aggregated totals
  const totalTodayRevenue = staff.reduce((acc, s) => acc + (s.todayRevenue || s.todayEarnings || 0), 0);
  const totalCommissionPayout = staff.reduce((acc, s) => acc + getEffectiveCommission(s), 0);
  const clockedInCount = staff.filter((s) => isStaffMemberOnline(s)).length;
  const outOfBoundsCount = staff.filter((s) => Boolean((presenceById.get(s.id) || s).outOfBounds)).length;
  const onBreakCount = staff.filter((s) => s.status === "on_break").length;

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast("Please enter staff member's full name.", "error");
      return;
    }
    if (!phone.trim() || phone.replace(/\D/g, "").length < 7) {
      showToast("Please enter a valid contact phone number.", "error");
      return;
    }

    addStaffMember({
      ...(effectiveBranchId ? { branchId: effectiveBranchId } : {}),
      name: name.trim(),
      role,
      systemRole: addSystemRole,
      salaryType: addSalaryType,
      baseSalary: Math.max(0, Number(addBaseSalary) || 0),
      payCycle: addPayCycle,
      payoutUpi: addPayoutUpi.trim(),
      specialty: specialties.split(",").map((s) => s.trim()).filter(Boolean),
      phone: phone.trim(),
      email: email.trim().toLowerCase(),
      avatar,
      commissionRate,
      status: "clocked_in",
      clockInTime: "Just now",
    } as any);

    setName("");
    setPhone("");
    setEmail("");
    setSpecialties("");
    setAddBaseSalary("0");
    setAddPayoutUpi("");
    setShowAddModal(false);
  };

  const openEditStaffModal = (member: any) => {
    setEditingStaffMember(member);
    setEditName(member.name || "");
    setEditRole(member.role || "Senior Hair Stylist");
    setEditPhone(member.phone || "");
    setEditEmail(member.email || "");
    setEditSpecialties(Array.isArray(member.specialty) ? member.specialty.join(", ") : "");
    setEditCommissionRate(Number(member.commissionRate ?? 15));
    setEditSystemRole(
      String(member.systemRole || "").toUpperCase() === "SALON_RECEPTIONIST"
        ? "SALON_RECEPTIONIST"
        : "SALON_STAFF"
    );
    setEditSalaryType((member.salaryType as any) || "commission_only");
    setEditBaseSalary(String(member.baseSalary ?? 0));
    setEditPayCycle((member.payCycle as any) || "monthly");
    setEditPayoutUpi(member.payoutUpi || "");
    setEditBranchId(
      member.branchId ||
        (branches[0]?.id && branches[0].id !== "brn_flagship" ? branches[0].id : "")
    );
  };

  const handleSaveEditStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaffMember) return;
    if (!editName.trim()) {
      showToast("Please enter staff member's full name.", "error");
      return;
    }
    if (editEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editEmail.trim())) {
      showToast("Please enter a valid email address.", "error");
      return;
    }
    setIsSavingEdit(true);
    try {
      const ok = await updateStaff(editingStaffMember.id, {
        name: editName.trim(),
        role: editRole.trim() || "Stylist",
        systemRole: editSystemRole,
        salaryType: editSalaryType,
        baseSalary: Math.max(0, Number(editBaseSalary) || 0),
        payCycle: editPayCycle,
        payoutUpi: editPayoutUpi.trim(),
        phone: editPhone.trim(),
        email: editEmail.trim().toLowerCase(),
        commissionRate: editCommissionRate,
        specialty: editSpecialties.split(",").map((s) => s.trim()).filter(Boolean),
        ...(editBranchId && editBranchId !== "brn_flagship" ? { branchId: editBranchId } : {}),
      } as any);
      if (ok !== false) {
        setEditingStaffMember(null);
      }
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleSaveCommission = (id: string) => {
    updateStaffCommission(id, newCommissionRate);
    setEditingCommissionId(null);
  };

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName.trim()) {
      showToast("Please enter branch studio name", "error");
      return;
    }
    setIsCreatingBranch(true);
    try {
      const newBrn = await RuvexiApi.createBranch({
        name: branchName.trim(),
        city: branchCity.trim(),
        address: branchAddress.trim(),
        phone: branchPhone.trim(),
        chairs: branchChairs,
      });
      setBranches((prev) => [...prev, newBrn]);
      showToast(`Branch "${newBrn.name}" created successfully!`, "success");
      setShowBranchModal(false);
      setBranchName("");
      setBranchAddress("");
      setBranchPhone("");
    } catch (err: any) {
      showToast(err.message || "Failed to create branch studio", "error");
    } finally {
      setIsCreatingBranch(false);
    }
  };

  const handleReallotBranch = async (staffId: string, newBranchId: string) => {
    try {
      if (!newBranchId || newBranchId === "brn_flagship") {
        showToast("Create a studio branch first before re-allotting staff.", "error");
        return;
      }
      await updateStaff(staffId, { branchId: newBranchId });
      const branchObj = branches.find((b) => b.id === newBranchId);
      showToast(`Staff allotted to ${branchObj?.name || "new branch studio"}!`, "success");
      setReallotStaffId(null);
    } catch (err: any) {
      showToast(err.message || "Failed to update branch allotment", "error");
    }
  };

  const handleGenerateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const contact = inviteEmail.trim();
    const digits = contact.replace(/\D/g, "");
    const isEmail = contact.includes("@") && contact.includes(".");
    const isPhone = !contact.includes("@") && digits.length >= 10 && digits.length <= 15;
    if (!isEmail && !isPhone) {
      showToast("Please enter a valid 10-digit phone number or email address", "error");
      return;
    }
    setIsInviting(true);
    try {
      const res = await RuvexiApi.createInvitation(contact, selectedBranchId || undefined, inviteRole);
      if (res.success && res.inviteUrl) {
        const fullUrl = typeof window !== "undefined"
          ? `${window.location.origin}${res.inviteUrl}`
          : res.inviteUrl;
        setGeneratedLink(fullUrl);
        showToast(res.message || "Team invite link generated successfully!", "success");
      } else {
        showToast(res.message || "Could not generate invitation", "error");
      }
    } catch (err: any) {
      showToast(err.message || "Failed to generate receptionist invite", "error");
    } finally {
      setIsInviting(false);
    }
  };

  const handleCopyLink = () => {
    if (!generatedLink) return;
    navigator.clipboard.writeText(generatedLink);
    setHasCopied(true);
    showToast("Invite link copied to clipboard!", "success");
    setTimeout(() => setHasCopied(false), 2500);
  };

  const selectedMember = selectedStaffId
    ? staff.find((s) => s.id === selectedStaffId) || null
    : null;

  const editStaffModal = editingStaffMember ? (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in">
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl shadow-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
        <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
          <h3 className="font-serif font-bold text-[#36251D] text-base">Edit Staff Profile</h3>
          <button
            type="button"
            onClick={() => setEditingStaffMember(null)}
            className="text-[#9A8678] hover:text-[#36251D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSaveEditStaff} noValidate className="mt-4 space-y-3.5 text-xs">
          <div>
            <label className="font-mono text-[11px] text-[#756257] block mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-mono text-[11px] text-[#756257] block mb-1">Role / Designation</label>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value)}
                className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-bold"
              >
                {[
                  "Senior Hair Stylist",
                  "Master Colorist",
                  "Senior Barber",
                  "Clinical Aesthetician",
                  "Nail Artiste",
                  "Salon Receptionist",
                  "Stylist",
                  "Manager",
                  ...(editRole &&
                  ![
                    "Senior Hair Stylist",
                    "Master Colorist",
                    "Senior Barber",
                    "Clinical Aesthetician",
                    "Nail Artiste",
                    "Salon Receptionist",
                    "Stylist",
                    "Manager",
                  ].includes(editRole)
                    ? [editRole]
                    : []),
                ].map((r) => (
                  <option key={r} value={r} className="bg-[#E8D8C4] text-[#36251D]">
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-mono text-[11px] text-[#756257] block mb-1">Commission Rate (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={editCommissionRate}
                onChange={(e) => setEditCommissionRate(Number(e.target.value))}
                className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono font-bold"
              />
            </div>
          </div>

          <div>
            <label className="font-mono text-[11px] text-[#756257] block mb-1">Mobile Number</label>
            <input
              type="tel"
              placeholder="+91 10-digit mobile number"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono font-medium"
            />
          </div>

          <div>
            <label className="font-mono text-[11px] text-[#756257] block mb-1">Email Address</label>
            <input
              type="email"
              placeholder="staff@yoursalon.com"
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono font-medium"
            />
          </div>

          <div>
            <label className="font-mono text-[11px] text-[#756257] block mb-1">Specialties (comma-separated)</label>
            <input
              type="text"
              placeholder="e.g. Haircut, Styling"
              value={editSpecialties}
              onChange={(e) => setEditSpecialties(e.target.value)}
              className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="font-mono text-[11px] text-[#756257] block mb-1">App Access Role</label>
              <select
                value={editSystemRole}
                onChange={(e) => setEditSystemRole(e.target.value as any)}
                className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-bold"
              >
                <option value="SALON_STAFF">Stylist / Staff</option>
                <option value="SALON_RECEPTIONIST">Front Desk / Receptionist</option>
              </select>
            </div>
            <div>
              <label className="font-mono text-[11px] text-[#756257] block mb-1">Salary Structure</label>
              <select
                value={editSalaryType}
                onChange={(e) => setEditSalaryType(e.target.value as any)}
                className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-bold"
              >
                <option value="base_plus_commission">Base + Commission</option>
                <option value="fixed_salary">Fixed Salary Only</option>
                <option value="commission_only">Commission Only</option>
              </select>
            </div>
            <div>
              <label className="font-mono text-[11px] text-[#756257] block mb-1">Base Salary (₹)</label>
              <input
                type="number"
                min={0}
                value={editBaseSalary}
                onChange={(e) => setEditBaseSalary(e.target.value)}
                className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-mono font-bold"
              />
            </div>
            <div>
              <label className="font-mono text-[11px] text-[#756257] block mb-1">Pay Cycle</label>
              <select
                value={editPayCycle}
                onChange={(e) => setEditPayCycle(e.target.value as any)}
                className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-bold"
              >
                <option value="monthly">Monthly</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-mono text-[11px] text-[#756257] block mb-1">Staff Payout UPI ID</label>
            <input
              type="text"
              placeholder="stylist@okaxis"
              value={editPayoutUpi}
              onChange={(e) => setEditPayoutUpi(e.target.value)}
              className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-mono"
            />
          </div>

          {branches.length > 0 && branches[0]?.id !== "brn_flagship" && (
            <div>
              <label className="font-mono text-[11px] text-[#756257] block mb-1">Assigned Branch Studio</label>
              <select
                value={editBranchId}
                onChange={(e) => setEditBranchId(e.target.value)}
                className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono text-xs font-bold"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id} className="bg-[#E8D8C4] text-[#36251D]">
                    {b.name}{b.city ? ` (${b.city})` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="pt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setEditingStaffMember(null)}
              disabled={isSavingEdit}
              className="flex-1 py-2.5 bg-[#E8D8C4] text-[#756257] hover:text-[#36251D] font-bold rounded-xl border border-[#D9C8B3] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingEdit}
              className="flex-1 py-2.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold rounded-xl shadow-md cursor-pointer disabled:opacity-50"
            >
              {isSavingEdit ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  ) : null;

  if (selectedMember) {
    const memberBranchName =
      branches.find((b) => b.id === selectedMember.branchId)?.name ||
      selectedMember.branchId ||
      salon.branch ||
      "Flagship Studio";
    return (
      <>
        <StaffDetailView
          member={selectedMember}
          branchName={memberBranchName}
          invoices={invoices}
          appointments={appointments}
          feedbacks={feedbacks}
          onBack={() => setSelectedStaffId(null)}
          onToggleShift={toggleStaffStatus}
          onEditStaff={isOwner ? openEditStaffModal : undefined}
        />
        {editStaffModal}
      </>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Metrics */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-5 sm:p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#36251D]/10 border border-[#36251D]/30 flex items-center justify-center text-[#36251D] shadow-lg shadow-[#FACC15]/5 shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-serif font-bold text-[#36251D] tracking-tight">Staff & Stylists</h1>
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded-full bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3]">
                Attendance & Earnings
              </span>
            </div>
            <p className="text-xs text-[#9A8678] mt-0.5">
              Multi-branch locations ({branches.length} Active Studios) • Branch allotment • 1-tap clock in
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
          {isOwner && (
            <>
              <button
                onClick={() => {
                  setBranchName("");
                  setBranchAddress("");
                  setBranchPhone("");
                  setShowBranchModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-[#E8D8C4] hover:bg-[#1E1E1E] text-[#756257] hover:text-[#36251D] border border-[#D9C8B3] hover:border-slate-500 font-semibold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                title="Create a new studio branch location"
              >
                <Building2 className="w-4 h-4 text-[#36251D]" /> Add Branch
              </button>
              <button
                onClick={() => {
                  setInviteEmail("");
                  setInviteRole((salon as any)?.billingMode === "staff_self_billing" ? "SALON_STAFF" : "SALON_RECEPTIONIST");
                  setGeneratedLink(null);
                  setSelectedBranchId(branches[0]?.id || "");
                  setShowInviteModal(true);
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-[#E8D8C4] hover:bg-[#1E1E1E] text-[#36251D] border border-[#36251D]/30 hover:border-[#36251D] font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
              >
                <Headphones className="w-4 h-4 text-[#36251D]" /> Invite Staff / Front Desk
              </button>
              <button
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs rounded-xl shadow-lg shadow-[#FACC15]/10 transition-all cursor-pointer"
              >
                <UserPlus className="w-4 h-4" /> Add Stylist
              </button>
            </>
          )}
        </div>
      </div>

      {/* Sub-Tab Navigation: Roster vs Staff Roll & Payroll */}
      <div className="flex items-center gap-2 bg-[#E8D8C4] p-1.5 rounded-2xl border border-[#D9C8B3] w-fit">
        <button
          type="button"
          onClick={() => setStaffTab("roster")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            staffTab === "roster"
              ? "bg-[#36251D] text-[#F2E7D5] shadow-sm"
              : "text-[#756257] hover:text-[#36251D]"
          }`}
        >
          <Users className="w-3.5 h-3.5" /> Team Roster &amp; Sales
        </button>
        <button
          type="button"
          onClick={() => setStaffTab("payroll")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            staffTab === "payroll"
              ? "bg-[#36251D] text-[#F2E7D5] shadow-sm"
              : "text-[#756257] hover:text-[#36251D]"
          }`}
        >
          <Banknote className="w-3.5 h-3.5" /> Staff Roll &amp; Payroll
        </button>
      </div>

      {staffTab === "payroll" ? (
        <PayrollView activeBranch={activeBranch} />
      ) : (
        <>
      {isOwner && Array.isArray(presenceData?.events) && presenceData.events.filter((e: any) => e.eventType === "out_of_bounds" || e.eventType === "billing_blocked").length > 0 && (
        <div className="bg-[#FBF8F2] border border-red-500/30 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-red-700 flex items-center gap-1.5">
              <WifiOff className="w-3.5 h-3.5" /> Recent Out-of-Bounds Alerts (Last 24h)
            </span>
            <span className="text-[10px] font-mono text-[#756257]">
              Radius: {presenceData?.geofence?.radiusMeters || 100}m
            </span>
          </div>
          <div className="space-y-1">
            {presenceData.events
              .filter((e: any) => e.eventType === "out_of_bounds" || e.eventType === "billing_blocked")
              .slice(0, 4)
              .map((ev: any) => (
                <div key={ev.id} className="text-[11px] font-mono text-[#36251D] flex items-center justify-between gap-2">
                  <span>
                    <strong>{ev.staffName}</strong>{" "}
                    {ev.eventType === "billing_blocked" ? "billing blocked" : "left salon radius"}
                    {ev.distanceMeters != null ? ` (${Math.round(ev.distanceMeters)}m away)` : ""}
                  </span>
                  <span className="text-red-700 shrink-0">{ev.timeLabel}</span>
                </div>
              ))}
          </div>
        </div>
      )}
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-5 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider">Working Right Now</span>
            <span className="p-2 bg-[#E8D8C4] text-emerald-400 rounded-lg border border-[#D9C8B3]">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-mono font-bold text-[#36251D] mt-2">
            {clockedInCount} <span className="text-xs text-[#9A8678]">/ {staff.length} Present</span>
          </div>
          <p className="text-[11px] text-[#526B55] font-mono mt-1">
            {outOfBoundsCount > 0 ? `${outOfBoundsCount} out of bounds • ` : ""}
            {onBreakCount} on break • {Math.max(0, staff.length - clockedInCount - onBreakCount)} offline
          </p>
        </div>

        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-5 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider">Today's Stylist Sales</span>
            <span className="p-2 bg-[#E8D8C4] text-[#36251D] rounded-lg border border-[#D9C8B3]">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-mono font-bold text-[#36251D] mt-2">{formatCurrency(totalTodayRevenue)}</div>
          <p className="text-[11px] text-[#756257] mt-1 font-mono">Services & products sold today</p>
        </div>

        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-5 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider">Total Commission</span>
            <span className="p-2 bg-[#E8D8C4] text-[#36251D] rounded-lg border border-[#D9C8B3]">
              <Percent className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-mono font-bold text-[#36251D] mt-2">{formatCurrency(totalCommissionPayout)}</div>
          <p className="text-[11px] text-[#9A8678] mt-1 font-mono">Calculated from today's bills</p>
        </div>

        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-5 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider">Client Reviews</span>
            <span className="p-2 bg-[#E8D8C4] text-[#36251D] rounded-lg border border-[#D9C8B3]">
              <Star className="w-4 h-4 fill-[#FACC15]" />
            </span>
          </div>
          <div className="text-2xl font-mono font-bold text-[#36251D] mt-2">
            {feedbacks.length
              ? `${(feedbacks.reduce((sum, f) => sum + Number(f.rating || f.serviceRating || 5), 0) / feedbacks.length).toFixed(2)} ★`
              : "—"}
          </div>
          <p className="text-[11px] text-[#9A8678] mt-1 font-mono">
            {feedbacks.length ? `Across ${feedbacks.length} client reviews` : "No client reviews yet"}
          </p>
        </div>
      </div>

      {/* Staff Grid */}
      {staff.length === 0 ? (
        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-12 rounded-2xl text-center space-y-4 max-w-md mx-auto shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] flex items-center justify-center mx-auto">
            <Users className="w-8 h-8" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-base text-[#36251D]">No Team Members Yet</h3>
            <p className="text-xs text-[#9A8678] mt-1">
              Add your stylists, barbers, nail artists, and team to start tracking attendance and commissions.
            </p>
          </div>
          <div className="pt-1">
            <button
              onClick={() => setShowAddModal(true)}
              className="px-5 py-2.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs rounded-xl shadow-xs transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" /> Add Your First Team Member
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {staff.map((member) => (
          <div
            key={member.id}
            className="bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl p-5 flex flex-col justify-between hover:border-[#36251D]/50 hover:bg-[#E8D8C4] transition-all shadow-lg"
          >
            <div>
              {/* Member Top Bar */}
              <div className="flex items-start gap-4">
                {member.avatar ? (
                  <img
                    src={member.avatar}
                    alt={member.name}
                    className="w-16 h-16 rounded-xl object-cover border border-[#D9C8B3] shadow-md shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-[#36251D] text-[#F2E7D5] flex items-center justify-center font-serif font-bold text-xl border border-[#D9C8B3] shadow-md shrink-0">
                    {member.name ? member.name.slice(0, 2).toUpperCase() : "ST"}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedStaffId(member.id)}
                      className="text-base font-bold text-[#36251D] hover:underline truncate text-left cursor-pointer"
                    >
                      {member.name}
                    </button>
                    {/* Live Online / Offline Presence Badge */}
                    {(() => {
                      const live = presenceById.get(member.id) || member;
                      const online = isStaffMemberOnline(member);
                      const isOob = Boolean(live.outOfBounds);
                      const leftLbl = live.leftGeofenceLabel || "";
                      const distM = live.lastDistanceMeters != null ? `${Math.round(Number(live.lastDistanceMeters))}m` : "";
                      return (
                        <div className="flex flex-col items-end gap-0.5 shrink-0">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider ${
                              online
                                ? "bg-emerald-500/15 text-emerald-700 border border-emerald-500/30"
                                : isOob
                                ? "bg-red-500/15 text-red-700 border border-red-500/30"
                                : member.status === "on_break"
                                ? "bg-[#36251D]/15 text-[#36251D] border border-[#36251D]/30"
                                : "bg-[#E8D8C4] text-[#756257] border border-[#D9C8B3]"
                            }`}
                          >
                            {online && <CheckCircle2 className="w-3.5 h-3.5" />}
                            {!online && isOob && <WifiOff className="w-3.5 h-3.5" />}
                            {!online && !isOob && member.status === "on_break" && <Coffee className="w-3.5 h-3.5" />}
                            {!online && !isOob && member.status !== "on_break" && <LogOut className="w-3.5 h-3.5" />}
                            {online
                              ? "Online"
                              : isOob
                              ? "Offline"
                              : member.status === "on_break"
                              ? "On Break"
                              : live.signalLost
                              ? "Offline (No GPS)"
                              : "Offline"}
                          </span>
                          {isOob && (
                            <span className="text-[10px] font-mono text-red-700 inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              Left {leftLbl || "outside"}{distM ? ` • ${distM}` : ""}
                            </span>
                          )}
                          {online && distM && (
                            <span className="text-[10px] font-mono text-[#526B55]">
                              In salon • {distM}
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                  <p className="text-xs text-[#36251D] font-bold mt-0.5">{member.role}</p>

                  {/* Branch Studio Allotment Badge */}
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E8D8C4] border border-[#D9C8B3] text-[10px] font-mono text-[#36251D]">
                      <Building2 className="w-3 h-3 text-[#36251D]" />
                      <span>{branches.find((b) => b.id === member.branchId)?.name || member.branchId || salon.branch || "Main Studio"}</span>
                    </span>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => {
                          setReallotStaffId(member.id);
                          setTargetBranchId(member.branchId || branches[0]?.id || "");
                        }}
                        className="text-[10px] font-mono text-[#36251D] hover:underline flex items-center gap-0.5 cursor-pointer"
                        title="Re-allot to a different studio branch"
                      >
                        <ArrowRightLeft className="w-3 h-3" /> Re-allot
                      </button>
                    )}
                  </div>

                  <div className="text-[11px] text-[#756257] font-mono flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3 h-3 text-[#9A8678]" /> {member.phone || "No mobile"}
                    </span>
                    <span className="inline-flex items-center gap-1 truncate max-w-[240px]">
                      <Mail className="w-3 h-3 text-[#9A8678] shrink-0" /> {member.email || "No email"}
                    </span>
                    {member.rating ? (
                      <span className="text-[#36251D] font-bold inline-flex items-center gap-0.5">
                        <Star className="w-3 h-3 fill-[#FACC15] text-[#36251D]" /> {member.rating}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Specialties */}
              <div className="flex flex-wrap gap-1.5 mt-4">
                {(member.specialty || []).map((spec: any, i: number) => (
                  <span
                    key={i}
                    className="text-[10px] font-mono font-medium bg-[#E8D8C4] text-[#756257] px-2.5 py-0.5 rounded-lg border border-[#D9C8B3]"
                  >
                    {spec}
                  </span>
                ))}
              </div>

              {/* Performance Stats Box */}
              <div className="grid grid-cols-3 gap-2 mt-5 p-3.5 bg-[#FBF8F2] rounded-xl border border-[#D9C8B3] text-center">
                <div>
                  <span className="text-[10px] uppercase font-mono font-bold text-[#9A8678] block tracking-wider">
                    Completed
                  </span>
                  <span className="text-xs font-mono font-bold text-[#36251D] mt-0.5 block">
                    {member.todayServicesCount || member.totalServicesCompleted || 0} sessions
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-mono font-bold text-[#9A8678] block tracking-wider">
                    Attributed
                  </span>
                  <span className="text-xs font-mono font-bold text-[#36251D] mt-0.5 block">
                    {formatCurrency(member.todayRevenue || member.todayEarnings || 0)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-mono font-bold text-[#9A8678] block tracking-wider">
                    Commission
                  </span>
                  <span className="text-xs font-mono font-bold text-[#526B55] mt-0.5 block">
                    {formatCurrency(getEffectiveCommission(member))}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Actions: Shift Toggle & Commission Edit */}
            <div className="mt-5 pt-3.5 border-t border-[#D9C8B3] flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {editingCommissionId === member.id ? (
                  <div className="flex items-center gap-1.5 bg-[#E8D8C4] border border-[#36251D] rounded-xl p-1">
                    <input
                      type="number"
                      value={newCommissionRate}
                      onChange={(e) => setNewCommissionRate(Number(e.target.value))}
                      className="w-12 text-xs font-mono font-bold text-[#36251D] bg-transparent text-center focus:outline-none"
                    />
                    <span className="text-xs font-bold text-[#9A8678]">%</span>
                    <button
                      onClick={() => handleSaveCommission(member.id)}
                      className="px-2.5 py-1 text-[10px] font-bold bg-[#36251D] text-[#F2E7D5] rounded-lg cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setEditingCommissionId(member.id);
                      setNewCommissionRate(member.commissionRate);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs text-[#756257] hover:text-[#36251D] font-mono font-bold bg-[#E8D8C4] px-2.5 py-1.5 rounded-xl border border-[#D9C8B3] transition-all cursor-pointer"
                    title="Click to modify commission rate rule"
                  >
                    <Percent className="w-3.5 h-3.5 text-[#36251D]" />
                    <span>Rate: <b className="text-[#36251D]">{member.commissionRate}%</b></span>
                    <Edit2 className="w-3 h-3 text-[#9A8678]" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap justify-end">
                <button
                  type="button"
                  onClick={() => openEditStaffModal(member)}
                  className="px-3 py-1.5 text-xs font-bold bg-[#FFFDF9] hover:bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] rounded-xl transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                  title="Edit staff profile, mobile & email"
                >
                  <Edit2 className="w-3.5 h-3.5 text-[#36251D]" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStaffId(member.id)}
                  className="px-3 py-1.5 text-xs font-bold bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] rounded-xl transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  Analytics
                </button>
                {/* Status Switcher Button */}
                <button
                  type="button"
                  onClick={() => toggleStaffStatus(member.id)}
                  className="px-3 py-1.5 text-xs font-bold bg-[#E8D8C4] hover:bg-[#E4CFB7] border border-[#D9C8B3] text-[#36251D] rounded-xl transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5 text-[#9A8678]" />
                  Shift
                </button>
              </div>
            </div>
          </div>
        ))}
        </div>
      )}
        </>
      )}

      {/* Add Staff Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in">
          <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl shadow-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
              <h3 className="font-serif font-bold text-[#36251D] text-base">Add New Team Specialist</h3>
              <button onClick={() => setShowAddModal(false)} className="text-[#9A8678] hover:text-[#36251D] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddStaff} noValidate className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-mono text-[11px] text-[#756257] block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Radhika Menon"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Role / Designation</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-bold"
                  >
                    <option value="Senior Hair Stylist" className="bg-[#E8D8C4] text-[#36251D]">Senior Hair Stylist</option>
                    <option value="Master Colorist" className="bg-[#E8D8C4] text-[#36251D]">Master Colorist</option>
                    <option value="Senior Barber" className="bg-[#E8D8C4] text-[#36251D]">Senior Barber</option>
                    <option value="Clinical Aesthetician" className="bg-[#E8D8C4] text-[#36251D]">Clinical Aesthetician</option>
                    <option value="Nail Artiste" className="bg-[#E8D8C4] text-[#36251D]">Nail Artiste</option>
                    <option value="Salon Receptionist" className="bg-[#E8D8C4] text-[#36251D]">Salon Receptionist</option>
                  </select>
                </div>
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Commission Rate (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={commissionRate}
                    onChange={(e) => setCommissionRate(Number(e.target.value))}
                    className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-mono text-[11px] text-[#756257] block mb-1">Phone Number *</label>
                <input
                  type="tel"
                  required
                  placeholder="+91 10-digit mobile number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono font-medium"
                />
              </div>

              <div>
                <label className="font-mono text-[11px] text-[#756257] block mb-1">Email Address (Optional)</label>
                <input
                  type="email"
                  placeholder="staff@yoursalon.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono font-medium"
                />
              </div>

              <div>
                <label className="font-mono text-[11px] text-[#756257] block mb-1">Specialties (comma-separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Keratin, Balayage, Scalp Treatment"
                  value={specialties}
                  onChange={(e) => setSpecialties(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">App Access Role</label>
                  <select
                    value={addSystemRole}
                    onChange={(e) => setAddSystemRole(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-bold"
                  >
                    <option value="SALON_STAFF">Stylist / Staff</option>
                    <option value="SALON_RECEPTIONIST">Front Desk / Receptionist</option>
                  </select>
                </div>
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Salary Structure</label>
                  <select
                    value={addSalaryType}
                    onChange={(e) => setAddSalaryType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-bold"
                  >
                    <option value="base_plus_commission">Base + Commission</option>
                    <option value="fixed_salary">Fixed Salary Only</option>
                    <option value="commission_only">Commission Only</option>
                  </select>
                </div>
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Monthly Base Salary (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={addBaseSalary}
                    onChange={(e) => setAddBaseSalary(e.target.value)}
                    className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Payout UPI ID</label>
                  <input
                    type="text"
                    placeholder="name@okaxis"
                    value={addPayoutUpi}
                    onChange={(e) => setAddPayoutUpi(e.target.value)}
                    className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-mono"
                  />
                </div>
                <div className="col-span-2">
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Pay Cycle</label>
                  <select
                    value={addPayCycle}
                    onChange={(e) => setAddPayCycle(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-bold"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="weekly">Weekly</option>
                  </select>
                  <p className="text-[10px] text-[#9A8678] mt-1">
                    Note: App Access Role only applies to accounts enrolled via an Invitation link.
                  </p>
                </div>
              </div>

              <div className="pt-3 flex gap-2">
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
                  Confirm Registration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invite Receptionist Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in">
          <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl shadow-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#D9C8B3]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#36251D]/10 border border-[#36251D]/30 flex items-center justify-center text-[#36251D]">
                  <Headphones className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-[#36251D] text-base">Invite Team Member</h3>
                  <p className="text-[11px] text-[#756257] font-mono">Binds staff strictly to {salon?.name || "your salon"} branch</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowInviteModal(false);
                  setGeneratedLink(null);
                }}
                className="text-[#9A8678] hover:text-[#36251D] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!generatedLink ? (
              <form onSubmit={handleGenerateInvite} noValidate className="mt-4 space-y-4 text-xs">
                <div className="p-3 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl">
                  <p className="text-[11px] text-[#36251D] leading-snug">
                    Generate a secure, single-use enrollment link (valid 48 hours) tied to their phone or email and assigned branch.
                  </p>
                </div>

                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Access Role</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setInviteRole("SALON_RECEPTIONIST")}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        inviteRole === "SALON_RECEPTIONIST"
                          ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D]"
                          : "bg-[#E8D8C4] text-[#36251D] border-[#D9C8B3]"
                      }`}
                    >
                      <div className="font-bold text-[11px]">Front Desk Receptionist</div>
                      <div className={`text-[10px] mt-0.5 ${inviteRole === "SALON_RECEPTIONIST" ? "text-[#E4CFB7]" : "text-[#756257]"}`}>
                        Bills branch clients &amp; manages desk
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setInviteRole("SALON_STAFF")}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        inviteRole === "SALON_STAFF"
                          ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D]"
                          : "bg-[#E8D8C4] text-[#36251D] border-[#D9C8B3]"
                      }`}
                    >
                      <div className="font-bold text-[11px]">Stylist / Staff</div>
                      <div className={`text-[10px] mt-0.5 ${inviteRole === "SALON_STAFF" ? "text-[#E4CFB7]" : "text-[#756257]"}`}>
                        Own branch, own CRM &amp; self-billing
                      </div>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Staff Phone Number or Email</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#9A8678] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="+91 90000 00000 or staff@your-salon.com"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono text-xs"
                    />
                  </div>
                  <p className="text-[10px] text-[#9A8678] mt-1 font-mono">
                    They&apos;ll set their own password on the link. If invited by phone, they&apos;ll add their email for OTP &amp; password reset.
                  </p>
                </div>

                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Allot to Branch Studio</label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-[#9A8678] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <select
                      value={selectedBranchId}
                      onChange={(e) => setSelectedBranchId(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono text-xs font-bold"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id} className="bg-[#E8D8C4] text-[#36251D]">
                          {b.name}{b.city || salon.city ? ` (${b.city || salon.city})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="text-[10px] text-[#9A8678] mt-1 font-mono">
                    The receptionist will be restricted strictly to this location's appointments, POS cash drawer, and staff.
                  </p>
                </div>

                <div className="p-2.5 rounded-lg bg-[#E8D8C4] border border-[#D9C8B3] flex items-start gap-2 text-[11px] text-[#756257]">
                  <ShieldCheck className="w-4 h-4 text-[#36251D] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#36251D]">Strict Single-Salon Security:</strong> A receptionist can strictly belong to only <strong>one</strong> salon. Their credentials and access are permanently isolated to this salon.
                  </span>
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(false)}
                    className="flex-1 py-2.5 bg-[#E8D8C4] text-[#756257] hover:text-[#36251D] font-bold rounded-xl border border-[#D9C8B3] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isInviting}
                    className="flex-1 py-2.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold rounded-xl shadow-md shadow-[#FACC15]/10 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isInviting ? "Generating Link..." : "Create 1-Click Invite"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-4 space-y-4 text-xs">
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2.5 text-emerald-400 text-xs">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Invitation ready for <strong className="font-mono text-[#36251D]">{inviteEmail}</strong></span>
                </div>

                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Single-Use Enrollment URL (Valid 48 Hours)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={generatedLink}
                      className="flex-1 px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-mono text-xs select-all"
                    />
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="px-3.5 py-2 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {hasCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{hasCopied ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const bName = branches.find((b) => b.id === selectedBranchId)?.name || salon.name;
                      const roleTitle = inviteRole === "SALON_STAFF" ? "Stylist / Staff" : "Front Desk Receptionist";
                      const msg = `Hi! You have been invited to join ${salon?.name || "our salon"} (${bName}) as ${roleTitle} on Ruvexi. Please click this link to set your password and activate your account: ${generatedLink}`;
                      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
                    }}
                    className="py-2.5 bg-[#E8D8C4] hover:bg-[#222] border border-[#D9C8B3] text-emerald-400 font-semibold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Send on WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGeneratedLink(null);
                      setInviteEmail("");
                    }}
                    className="py-2.5 bg-[#E8D8C4] hover:bg-[#222] border border-[#D9C8B3] text-[#756257] font-semibold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" /> Invite Another
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Branch Modal */}
      {showBranchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in">
          <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl shadow-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#D9C8B3]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#36251D]/10 border border-[#36251D]/30 flex items-center justify-center text-[#36251D]">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-[#36251D] text-base">Add New Branch Studio</h3>
                  <p className="text-[11px] text-[#756257] font-mono">Multi-location enterprise management</p>
                </div>
              </div>
              <button onClick={() => setShowBranchModal(false)} className="text-[#9A8678] hover:text-[#36251D] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBranch} noValidate className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-mono text-[11px] text-[#756257] block mb-1">Branch Studio Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Koramangala Atelier & Spa"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">City</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Bengaluru"
                    value={branchCity}
                    onChange={(e) => setBranchCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D]"
                  />
                </div>
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Chairs Capacity</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={branchChairs}
                    onChange={(e) => setBranchChairs(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-mono text-[11px] text-[#756257] block mb-1">Address / Landmark</label>
                <input
                  type="text"
                  placeholder="e.g. 100ft Road, 4th Block, Koramangala"
                  value={branchAddress}
                  onChange={(e) => setBranchAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D]"
                />
              </div>

              <div>
                <label className="font-mono text-[11px] text-[#756257] block mb-1">Contact Phone</label>
                <input
                  type="tel"
                  placeholder="+91 90000 00000"
                  value={branchPhone}
                  onChange={(e) => setBranchPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowBranchModal(false)}
                  className="flex-1 py-2.5 bg-[#E8D8C4] text-[#756257] hover:text-[#36251D] font-bold rounded-xl border border-[#D9C8B3] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingBranch}
                  className="flex-1 py-2.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold rounded-xl shadow-md shadow-[#FACC15]/10 cursor-pointer disabled:opacity-50"
                >
                  {isCreatingBranch ? "Creating Branch..." : "Create Branch Studio"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Re-allot Branch Modal */}
      {reallotStaffId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in">
          <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl shadow-2xl p-6 w-full max-w-sm max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#D9C8B3]">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-[#36251D]" />
                <h3 className="font-serif font-bold text-[#36251D] text-sm">Re-allot Staff Branch</h3>
              </div>
              <button onClick={() => setReallotStaffId(null)} className="text-[#9A8678] hover:text-[#36251D] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs">
              <p className="text-[11px] text-[#756257] leading-relaxed">
                Select the studio branch to allot this staff member / receptionist to:
              </p>
              <div>
                <select
                  value={targetBranchId}
                  onChange={(e) => setTargetBranchId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono text-xs font-bold"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id} className="bg-[#E8D8C4] text-[#36251D]">
                      {b.name}{b.city || salon.city ? ` (${b.city || salon.city})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setReallotStaffId(null)}
                  className="flex-1 py-2 bg-[#E8D8C4] text-[#756257] hover:text-[#36251D] font-bold rounded-xl border border-[#D9C8B3] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleReallotBranch(reallotStaffId, targetBranchId || branches[0]?.id || "")}
                  className="flex-1 py-2 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold rounded-xl shadow-md cursor-pointer"
                >
                  Confirm Allotment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Staff Modal (rendered in both roster and detail views) */}
      {editStaffModal}
    </div>
  );
}
