"use client";

import React, { useEffect, useMemo, useState } from "react";
import { RuvexiApi } from "@/lib/api-client";
import { useRuvexi } from "@/lib/ruvexi-context";
import {
  Building2,
  CheckCircle2,
  MapPin,
  Plus,
  RefreshCw,
  Users,
  X,
} from "lucide-react";

interface ZenotiEnterpriseModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeCenter: string;
  onSelectCenter: (centerName: string) => void;
}

const ALL_BRANCHES_VALUE = "All Centers (Consolidated Enterprise Group)";

interface BranchItem {
  id: string;
  name: string;
  city: string;
  address: string;
  chairs: number;
  phone: string;
}

export function ZenotiEnterpriseModal({
  isOpen,
  onClose,
  activeCenter,
  onSelectCenter,
}: ZenotiEnterpriseModalProps) {
  const { staff, showToast } = useRuvexi();

  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newChairs, setNewChairs] = useState(6);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoading(true);
    setError(null);
    RuvexiApi.getBranches()
      .then((list) => {
        if (!active) return;
        const rows = Array.isArray(list) ? list : [];
        setBranches(
          rows.map((b: any) => ({
            id: String(b.id || ""),
            name: String(b.name || "").trim(),
            city: String(b.city || "").trim(),
            address: String(b.address || "").trim(),
            chairs: Number(b.chairs) || 0,
            phone: String(b.phone || "").trim(),
          }))
        );
      })
      .catch((err: any) => {
        if (!active) return;
        setError(err?.message || "Could not load branches.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  const staffCountByBranch = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of staff || []) {
      const bid = String((s as any)?.branchId || (s as any)?.branch_id || "").trim();
      if (!bid) continue;
      map.set(bid, (map.get(bid) || 0) + 1);
    }
    return map;
  }, [staff]);

  if (!isOpen) return null;

  const isAllSelected =
    activeCenter.toLowerCase().includes("all centers") ||
    activeCenter.toLowerCase().includes("all branches") ||
    !activeCenter;

  const handleSelect = (val: string, label: string) => {
    onSelectCenter(val);
    onClose();
    showToast(`Switched to ${label}`);
  };

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      showToast("Please enter a branch name.", "warning");
      return;
    }
    setSaving(true);
    try {
      const saved = await RuvexiApi.createBranch({
        name: newName.trim(),
        city: newCity.trim(),
        address: newAddress.trim(),
        chairs: Math.max(1, newChairs || 1),
      });
      const created: BranchItem = {
        id: String(saved?.id || ""),
        name: String(saved?.name || newName.trim()),
        city: String(saved?.city || newCity.trim()),
        address: String(saved?.address || newAddress.trim()),
        chairs: Number(saved?.chairs || newChairs || 1),
        phone: String(saved?.phone || ""),
      };
      setBranches((prev) => [...prev, created]);
      setShowAddForm(false);
      setNewName("");
      setNewCity("");
      setNewAddress("");
      setNewChairs(6);
      showToast(`Branch "${created.name}" added.`);
      onSelectCenter(created.name);
      onClose();
    } catch (err: any) {
      showToast(err?.message || "Failed to add branch.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D130E]/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Switch branch"
      onClick={onClose}
    >
      <div
        className="bg-[#FBF8F2] rounded-3xl shadow-2xl border border-[#D9C8B3] w-full max-w-2xl max-h-[88vh] overflow-hidden flex flex-col text-[#36251D]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean High-Contrast Header */}
        <div className="px-6 py-4 bg-[#241710] text-[#F2E7D5] border-b border-[#A97843]/40 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#A97843]/25 border border-[#A97843]/50 flex items-center justify-center text-[#E4CFB7] shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-lg font-bold text-[#F2E7D5] leading-tight">
                Switch Branch
              </h2>
              <p className="text-[11px] text-[#E4CFB7]/85 truncate">
                {branches.length} branch{branches.length === 1 ? "" : "es"} • Choose a branch or view all combined
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close branch switcher"
            className="p-2 rounded-full bg-[#36251D] hover:bg-[#4A3329] text-[#F2E7D5] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 bg-[#F2E7D5]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-mono uppercase tracking-wider font-bold text-[#756257]">
              Your Branches
            </span>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="px-3.5 py-2 rounded-xl bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddForm ? "Cancel" : "Add Branch"}</span>
            </button>
          </div>

          {/* Add Branch Form */}
          {showAddForm && (
            <form
              onSubmit={handleAddBranch}
              className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-2xl p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="font-semibold text-[#756257] block mb-1">
                    Branch Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Hassan Main Branch"
                    className="w-full bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl px-3 py-2 text-[#36251D] focus:outline-none focus:border-[#A97843]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#756257] block mb-1">
                    City / Area
                  </label>
                  <input
                    type="text"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    placeholder="e.g. Chikmagalur"
                    className="w-full bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl px-3 py-2 text-[#36251D] focus:outline-none focus:border-[#A97843]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#756257] block mb-1">
                    Address
                  </label>
                  <input
                    type="text"
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    placeholder="Street or landmark"
                    className="w-full bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl px-3 py-2 text-[#36251D] focus:outline-none focus:border-[#A97843]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#756257] block mb-1">
                    Chairs
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={newChairs}
                    onChange={(e) => setNewChairs(parseInt(e.target.value, 10) || 1)}
                    className="w-full bg-[#FBF8F2] border border-[#D9C8B3] rounded-xl px-3 py-2 text-[#36251D] focus:outline-none focus:border-[#A97843]"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#A97843] hover:bg-[#916434] disabled:opacity-50 text-[#FFFDF9] text-xs font-bold cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Branch"}
                </button>
              </div>
            </form>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-[#9E3F35]">
              {error}
            </div>
          )}

          {/* All Branches Combined Option */}
          <button
            type="button"
            onClick={() => handleSelect(ALL_BRANCHES_VALUE, "All Branches")}
            className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
              isAllSelected
                ? "bg-[#FFFDF9] border-[#36251D] ring-1 ring-[#36251D]/25"
                : "bg-[#FBF8F2] border-[#D9C8B3] hover:border-[#A97843]"
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#E8D8C4] text-[#36251D] flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-serif font-bold text-sm text-[#241710]">
                  All Branches
                </div>
                <div className="text-[11px] text-[#756257]">
                  Combined view across all {branches.length} location{branches.length === 1 ? "" : "s"}
                </div>
              </div>
            </div>
            {isAllSelected ? (
              <span className="text-xs font-bold text-[#526B55] inline-flex items-center gap-1 shrink-0">
                <CheckCircle2 className="w-4 h-4" /> Active
              </span>
            ) : (
              <span className="text-xs font-semibold text-[#756257] shrink-0">Switch →</span>
            )}
          </button>

          {/* Branch List */}
          {loading ? (
            <div className="py-10 text-center text-xs font-mono text-[#756257] flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin" />
              Loading branches...
            </div>
          ) : branches.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#756257] bg-[#FBF8F2] border border-dashed border-[#D9C8B3] rounded-2xl">
              No branches found yet. Click <strong>Add Branch</strong> above to create one.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {branches.map((branch) => {
                const isSelected =
                  !isAllSelected &&
                  (activeCenter === branch.name || activeCenter === branch.id);
                const staffCount = staffCountByBranch.get(branch.id) || 0;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    onClick={() => handleSelect(branch.name, branch.name)}
                    className={`text-left p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? "bg-[#FFFDF9] border-[#36251D] ring-1 ring-[#36251D]/25"
                        : "bg-[#FBF8F2] border-[#D9C8B3] hover:border-[#A97843]"
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif font-bold text-sm text-[#241710] leading-snug">
                          {branch.name}
                        </h3>
                        {isSelected && (
                          <CheckCircle2 className="w-4 h-4 text-[#526B55] shrink-0 mt-0.5" />
                        )}
                      </div>
                      {(branch.city || branch.address) && (
                        <p className="text-[11px] text-[#756257] flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {[branch.city, branch.address].filter(Boolean).join(" · ")}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-[#D9C8B3]/70 flex items-center justify-between text-[11px] text-[#756257]">
                      <div className="flex items-center gap-3">
                        {branch.chairs > 0 && (
                          <span className="font-mono font-semibold text-[#36251D]">
                            {branch.chairs} chair{branch.chairs === 1 ? "" : "s"}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {staffCount} staff
                        </span>
                      </div>
                      <span
                        className={`font-bold ${
                          isSelected ? "text-[#526B55]" : "text-[#36251D]"
                        }`}
                      >
                        {isSelected ? "Active" : "Switch →"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-[#FBF8F2] border-t border-[#D9C8B3] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] text-xs font-bold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
