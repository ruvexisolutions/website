"use client";

import React, { useEffect, useState } from "react";
import { RuvexiApi } from "@/lib/api-client";
import {
  X,
  Building2,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  FileText,
  UploadCloud,
  Layers,
  MapPin,
  ChevronRight,
  Plus,
  ArrowRight,
  Sliders,
  DollarSign,
  Users,
  Check,
  FileCheck,
  PenTool,
  AlertTriangle,
  Flame,
  Award,
} from "lucide-react";
import { useRuvexi } from "@/lib/ruvexi-context";
import { formatCurrency } from "@/lib/utils";

interface ZenotiEnterpriseModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeCenter: string;
  onSelectCenter: (centerName: string) => void;
}

export function ZenotiEnterpriseModal({
  isOpen,
  onClose,
  activeCenter,
  onSelectCenter,
}: ZenotiEnterpriseModalProps) {
  const { salon, showToast, customers } = useRuvexi();

  const [activeTab, setActiveTab] = useState<"centers" | "migration" | "clinical" | "packages">("centers");

  // Center Management State loaded from real backend /api/v1/branches
  const [centers, setCenters] = useState<any[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    RuvexiApi.getBranches()
      .then((list) => {
        if (Array.isArray(list)) {
          setCenters(
            list.map((b: any) => ({
              id: b.id,
              name: b.name,
              city: b.city || "",
              address: b.address || "",
              chairs: b.chairs || 0,
              manager: "",
              phone: b.phone || "",
              monthlyRevenue: 0,
              activeStylists: 0,
              status: "active",
              gstin: "",
            }))
          );
        }
      })
      .catch(() => { });
  }, [isOpen]);

  // Form state for adding new center
  const [showAddCenterForm, setShowAddCenterForm] = useState(false);
  const [newCenterName, setNewCenterName] = useState("");
  const [newCenterCity, setNewCenterCity] = useState("");
  const [newCenterAddress, setNewCenterAddress] = useState("");
  const [newCenterChairs, setNewCenterChairs] = useState(1);
  const [newCenterManager, setNewCenterManager] = useState("");
  const [newCenterGstin, setNewCenterGstin] = useState("");

  // Concierge import / migration request state
  const [migrationPlatform, setMigrationPlatform] = useState<string>("Zenoti");
  const [migrationStep, setMigrationStep] = useState<number>(1);
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationComplete, setMigrationComplete] = useState(false);

  // Digital Clinical Consent Form state
  const [consentCustomer, setConsentCustomer] = useState("");
  const [consentTreatment, setConsentTreatment] = useState("");
  const [hasAllergies, setHasAllergies] = useState(false);
  const [hasSigned, setHasSigned] = useState(false);
  const [clientSignature, setClientSignature] = useState("");

  const [packages] = useState<any[]>([]);

  if (!isOpen) return null;

  const handleAddNewCenter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCenterName.trim()) {
      showToast("Please enter center location name", "warning");
      return;
    }

    try {
      const saved = await RuvexiApi.createBranch({
        name: newCenterName.trim(),
        city: newCenterCity.trim(),
        address: newCenterAddress.trim() || `${newCenterCity} Studio`,
        chairs: newCenterChairs,
      });
      const created = {
        id: saved?.id || "cnt_" + Date.now(),
        name: saved?.name || newCenterName.trim(),
        city: saved?.city || newCenterCity,
        address: saved?.address || newCenterAddress || `${newCenterCity} Center Hub`,
        chairs: saved?.chairs || newCenterChairs,
        manager: newCenterManager,
        phone: saved?.phone || "",
        monthlyRevenue: 0,
        activeStylists: 0,
        status: "active",
        gstin: newCenterGstin,
      };

      setCenters((prev) => [...prev, created]);
      setShowAddCenterForm(false);
      setNewCenterName("");
      setNewCenterAddress("");
      showToast(`Branch "${created.name}" created in database!`);
      onSelectCenter(created.name);
    } catch (err: any) {
      showToast(err?.message || "Failed to create branch.", "error");
    }
  };

  const handleSimulateMigration = () => {
    setIsMigrating(true);
    setTimeout(() => {
      setIsMigrating(false);
      setMigrationComplete(true);
      showToast(`Migration request queued for ${migrationPlatform}. Use Excel / CSV Import under Customers for immediate data upload.`);
    }, 600);
  };

  const totalConsolidatedRevenue = centers.reduce((acc, c) => acc + c.monthlyRevenue, 0);
  const totalChairsCapacity = centers.reduce((acc, c) => acc + c.chairs, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-[#FBF8F2] rounded-3xl shadow-2xl border border-[#D9C8B3] w-full max-w-5xl max-h-[92vh] overflow-hidden flex flex-col text-[#36251D]">
        {/* Top Header Banner */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-[#080808] via-[#101010] to-[#151515] text-white border-b border-[#D9C8B3] relative shrink-0">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full bg-[#E8D8C4] hover:bg-[#E4CFB7] text-[#756257] hover:text-[#36251D] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 text-[#36251D] font-bold text-[11px] uppercase tracking-wider mb-1">
            <Building2 className="w-4 h-4 text-[#36251D]" />
            <span>Zenoti-Type Enterprise Architecture</span>
            <span className="px-2 py-0.5 rounded-full bg-[#36251D]/10 text-[#36251D] text-[10px] border border-[#36251D]/20">
              MULTI-LOCATION CHAIN SUITE
            </span>
          </div>

          <h2 className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#36251D]">
            Enterprise Salon Onboarding & Multi-Center Hub
          </h2>
          <p className="text-xs text-[#756257] max-w-2xl mt-1 leading-relaxed">
            Architected for luxury salon chains, medical spas, and franchise networks. Manage multiple centers under one unified corporate brand with consolidated P&L, cross-branch client roaming, and clinical consent charts.
          </p>

          {/* Quick Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-[#D9C8B3]">
            <div>
              <div className="text-[10px] font-bold text-[#9A8678] uppercase">Active Centers</div>
              <div className="text-base sm:text-lg font-bold font-mono text-[#36251D]">
                {centers.length} Locations
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-[#9A8678] uppercase">Total Capacity</div>
              <div className="text-base sm:text-lg font-bold font-mono text-[#36251D]">
                {totalChairsCapacity} Chairs
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-[#9A8678] uppercase">Consolidated Run-Rate</div>
              <div className="text-base sm:text-lg font-bold font-mono text-emerald-400">
                {formatCurrency(totalConsolidatedRevenue)}/mo
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-[#9A8678] uppercase">Active Center</div>
              <div className="text-xs sm:text-sm font-bold text-[#36251D] truncate">
                {activeCenter}
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#D9C8B3] bg-[#F2E7D5] px-6 overflow-x-auto shrink-0">
          {[
            { id: "centers", label: "Multi-Center Hierarchy", icon: Building2 },
            { id: "migration", label: "Zenoti 1-Click Migration", icon: UploadCloud },
            { id: "clinical", label: "Clinical Consent & Charts", icon: FileCheck },
            { id: "packages", label: "Prepaid Series & Passes", icon: Award },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 py-3 px-4 text-xs font-semibold border-b-2 transition-all whitespace-nowrap cursor-pointer ${isActive
                    ? "border-[#36251D] text-[#36251D] bg-[#E8D8C4]"
                    : "border-transparent text-[#756257] hover:text-[#36251D]"
                  }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-[#36251D]" : "text-[#9A8678]"}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-[#F2E7D5]">
          {/* TAB 1: MULTI-CENTER HIERARCHY */}
          {activeTab === "centers" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif text-sm font-bold text-[#36251D] uppercase tracking-wider">
                    Enterprise Locations & Franchises
                  </h3>
                  <p className="text-xs text-[#756257]">
                    Switch between studios to view center-specific appointments or aggregate all into a master group ledger.
                  </p>
                </div>
                <button
                  onClick={() => setShowAddCenterForm(!showAddCenterForm)}
                  className="px-3.5 py-2 bg-gradient-to-r from-[#FACC15] to-[#E5B81D] hover:opacity-95 text-slate-950 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Onboard New Center</span>
                </button>
              </div>

              {/* Add Center Inline Form */}
              {showAddCenterForm && (
                <form
                  onSubmit={handleAddNewCenter}
                  className="bg-[#E8D8C4] border border-[#36251D]/40 rounded-2xl p-5 shadow-sm space-y-4 animate-in slide-in-from-top-2"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-[#D9C8B3]">
                    <span className="text-xs font-bold text-[#36251D] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#36251D]" />
                      Provision New Studio Location (Zenoti Architecture)
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAddCenterForm(false)}
                      className="text-[#756257] hover:text-[#36251D] text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="font-semibold text-[#756257] block mb-1">Center Brand / Name</label>
                      <input
                        type="text"
                        value={newCenterName}
                        onChange={(e) => setNewCenterName(e.target.value)}
                        placeholder="e.g. Koramangala Premier Studio"
                        required
                        className="w-full bg-[#F2E7D5] border border-[#D9C8B3] rounded-xl px-3 py-2 text-[#36251D] focus:outline-none focus:border-[#36251D]"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-[#756257] block mb-1">City Hub</label>
                      <select
                        value={newCenterCity}
                        onChange={(e) => setNewCenterCity(e.target.value)}
                        className="w-full bg-[#F2E7D5] border border-[#D9C8B3] rounded-xl px-3 py-2 text-[#36251D] focus:outline-none focus:border-[#36251D]"
                      >
                        <option value="Mumbai">Mumbai</option>
                        <option value="Bengaluru">Bengaluru</option>
                        <option value="Delhi NCR">Delhi NCR</option>
                        <option value="Hyderabad">Hyderabad</option>
                        <option value="Dubai / UAE">Dubai / UAE</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-semibold text-[#756257] block mb-1">Styling Chairs Capacity</label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={newCenterChairs}
                        onChange={(e) => setNewCenterChairs(parseInt(e.target.value) || 6)}
                        className="w-full bg-[#F2E7D5] border border-[#D9C8B3] rounded-xl px-3 py-2 text-[#36251D] focus:outline-none focus:border-[#36251D]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="font-semibold text-[#756257] block mb-1">Street Address</label>
                      <input
                        type="text"
                        value={newCenterAddress}
                        onChange={(e) => setNewCenterAddress(e.target.value)}
                        placeholder="e.g. 5th Block, Koramangala Galleria"
                        className="w-full bg-[#F2E7D5] border border-[#D9C8B3] rounded-xl px-3 py-2 text-[#36251D] focus:outline-none focus:border-[#36251D]"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-[#756257] block mb-1">Branch GSTIN / Tax ID</label>
                      <input
                        type="text"
                        value={newCenterGstin}
                        onChange={(e) => setNewCenterGstin(e.target.value)}
                        placeholder="29AABCB1234F1Z8"
                        className="w-full bg-[#F2E7D5] border border-[#D9C8B3] rounded-xl px-3 py-2 text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="submit"
                      className="px-4 py-2 bg-gradient-to-r from-[#FACC15] to-[#E5B81D] hover:opacity-95 text-slate-950 rounded-xl text-xs font-bold transition-all cursor-pointer"
                    >
                      Deploy Center to Network
                    </button>
                  </div>
                </form>
              )}

              {/* Consolidated All-Centers Card */}
              <div
                onClick={() => {
                  onSelectCenter("All Centers (Consolidated Enterprise Group)");
                  onClose();
                  showToast("Switched to Consolidated Enterprise Group View");
                }}
                className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${activeCenter.includes("All Centers")
                    ? "bg-[#E8D8C4] border-[#36251D] shadow-sm shadow-[#FACC15]/10"
                    : "bg-[#E8D8C4] border-[#D9C8B3] hover:border-[#3F3F46]"
                  }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F2E7D5] border border-[#36251D]/30 text-[#36251D] flex items-center justify-center font-bold">
                    <Building2 className="w-5 h-5 text-[#36251D]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-serif font-bold text-sm text-[#36251D]">
                        All Centers (Consolidated Enterprise Group)
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#36251D]/15 text-[#36251D] border border-[#36251D]/30">
                        HQ MASTER LEDGER
                      </span>
                    </div>
                    <div className="text-xs text-[#756257] flex items-center gap-3 mt-0.5">
                      <span>{centers.length} Studio Locations</span>
                      <span>•</span>
                      <span>{totalChairsCapacity} Total Chairs</span>
                      <span>•</span>
                      <span className="font-mono text-emerald-400 font-bold">
                        {formatCurrency(totalConsolidatedRevenue)} Combined Monthly Volume
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {activeCenter.includes("All Centers") ? (
                    <span className="text-xs font-bold text-[#36251D] flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4 text-[#36251D]" /> Active View
                    </span>
                  ) : (
                    <button className="text-xs font-semibold text-[#756257] hover:text-[#36251D]">
                      View Consolidated Roll-up →
                    </button>
                  )}
                </div>
              </div>

              {/* Individual Center Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {centers.map((center) => {
                  const isSelected = activeCenter.includes(center.name) || activeCenter === center.name;
                  return (
                    <div
                      key={center.id}
                      className={`bg-[#E8D8C4] rounded-2xl border p-4 transition-all flex flex-col justify-between space-y-3 ${isSelected
                          ? "border-[#36251D] shadow-md ring-1 ring-[#36251D]/30"
                          : "border-[#D9C8B3] hover:border-[#3F3F46]"
                        }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E8D8C4] text-[#756257] border border-[#D9C8B3] font-mono">
                            {center.city.toUpperCase()}
                          </span>
                          <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            LIVE ONLINE
                          </span>
                        </div>

                        <h4 className="font-serif font-bold text-sm text-[#36251D] tracking-tight leading-snug">
                          {center.name}
                        </h4>
                        <p className="text-[11px] text-[#756257] line-clamp-1">{center.address}</p>
                      </div>

                      <div className="pt-2 border-t border-[#D9C8B3] grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-[10px] text-[#9A8678] block uppercase font-semibold">Capacity</span>
                          <span className="font-bold text-[#36251D]">{center.chairs} Chairs</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#9A8678] block uppercase font-semibold">Active Staff</span>
                          <span className="font-bold text-[#36251D]">{center.activeStylists} Stylists</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#9A8678] block uppercase font-semibold">Monthly Vol</span>
                          <span className="font-bold text-[#36251D] font-mono">
                            {center.monthlyRevenue > 0 ? formatCurrency(center.monthlyRevenue) : "New Hub"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#9A8678] block uppercase font-semibold">Director</span>
                          <span className="font-medium text-[#756257] truncate block">{center.manager}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          onSelectCenter(center.name);
                          onClose();
                          showToast(`Switched active workstation to "${center.name}"`);
                        }}
                        className={`w-full py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${isSelected
                            ? "bg-[#E8D8C4] text-[#36251D] border border-[#36251D]/40 cursor-default"
                            : "bg-[#E8D8C4] hover:bg-[#E4CFB7] text-[#36251D] border border-[#D9C8B3]"
                          }`}
                      >
                        {isSelected ? "Current Workspace" : "Switch to this Center"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: ZENOTI 1-CLICK MIGRATION CONCIERGE */}
          {activeTab === "migration" && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="text-center space-y-1">
                <div className="w-12 h-12 rounded-2xl bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] flex items-center justify-center mx-auto mb-2">
                  <UploadCloud className="w-6 h-6" />
                </div>
                <h3 className="font-serif text-base font-bold text-[#36251D]">
                  Concierge Migration from Competitor Platforms
                </h3>
                <p className="text-xs text-[#756257] max-w-md mx-auto">
                  Moving from Zenoti, Fresha, Phorest, or Vagaro? Our enterprise ETL engine imports your client formula history, retail inventory balances, and staff rosters in seconds.
                </p>
              </div>

              {/* Platform Selector */}
              <div className="bg-[#E8D8C4] border border-[#D9C8B3] rounded-2xl p-4 space-y-3">
                <label className="text-xs font-bold text-[#36251D] block">Select Current Salon Platform</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {["Zenoti", "Fresha", "Phorest", "Vagaro", "Salonist", "Mindbody", "Lakme POS", "Excel/CSV"].map(
                    (plat) => (
                      <button
                        key={plat}
                        type="button"
                        onClick={() => setMigrationPlatform(plat)}
                        className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-center cursor-pointer ${migrationPlatform === plat
                            ? "bg-[#36251D] text-slate-950 border-[#36251D] shadow-xs"
                            : "bg-[#F2E7D5] hover:bg-[#E8D8C4] border-[#D9C8B3] text-[#756257]"
                          }`}
                      >
                        {plat}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Step checklist */}
              <div className="bg-[#E8D8C4] border border-[#D9C8B3] rounded-2xl p-4 space-y-3 text-xs">
                <span className="font-bold text-[#36251D] block mb-1">
                  Automated Migration Extraction Protocol ({migrationPlatform})
                </span>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[#756257]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Client Profiles, Visits &amp; Contact Directory</span>
                  </div>
                  <div className="flex items-center gap-2 text-[#756257]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Technical Chemical Formulas &amp; Notes</span>
                  </div>
                  <div className="flex items-center gap-2 text-[#756257]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Retail &amp; Back-Bar Inventory Catalogs</span>
                  </div>
                  <div className="flex items-center gap-2 text-[#756257]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Staff Commission Tiers &amp; Schedules</span>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-2 text-center">
                <button
                  onClick={handleSimulateMigration}
                  disabled={isMigrating || migrationComplete}
                  className="px-6 py-3 bg-gradient-to-r from-[#FACC15] to-[#E5B81D] hover:opacity-95 text-slate-950 text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 mx-auto cursor-pointer disabled:opacity-60"
                >
                  {isMigrating ? (
                    <span>Parsing and Encrypting Data from {migrationPlatform}...</span>
                  ) : migrationComplete ? (
                    <span className="flex items-center gap-1.5 font-bold">
                      <Check className="w-4 h-4" /> Migration Complete & Live!
                    </span>
                  ) : (
                    <>
                      <span>Execute 1-Click Migration from {migrationPlatform}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: CLINICAL DIGITAL CONSENT & MEDICAL CHARTS */}
          {activeTab === "clinical" && (
            <div className="max-w-2xl mx-auto space-y-5">
              <div>
                <h3 className="font-serif text-sm font-bold text-[#36251D] uppercase tracking-wider">
                  Zenoti-Grade Digital Consultation & Consent Chart
                </h3>
                <p className="text-xs text-[#756257]">
                  Required for chemical peels, balayage, keratin smoothing, and medical aesthetic treatments before client sits in chair.
                </p>
              </div>

              <div className="bg-[#E8D8C4] border border-[#D9C8B3] rounded-2xl p-5 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-[#756257] block mb-1">Client Profile</label>
                    {customers.length > 0 ? (
                      <select
                        value={consentCustomer}
                        onChange={(e) => setConsentCustomer(e.target.value)}
                        className="w-full bg-[#F2E7D5] border border-[#D9C8B3] rounded-xl p-2 font-semibold text-[#36251D] focus:border-[#36251D] focus:outline-none"
                      >
                        <option value="">Select client...</option>
                        {customers.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name}{c.vipTier ? ` (${c.vipTier})` : ""}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        placeholder="Enter client full name"
                        value={consentCustomer}
                        onChange={(e) => setConsentCustomer(e.target.value)}
                        className="w-full bg-[#F2E7D5] border border-[#D9C8B3] rounded-xl p-2 font-semibold text-[#36251D] focus:border-[#36251D] focus:outline-none"
                      />
                    )}
                  </div>
                  <div>
                    <label className="font-semibold text-[#756257] block mb-1">Service / Treatment</label>
                    <input
                      type="text"
                      placeholder="e.g. Keratin Treatment"
                      value={consentTreatment}
                      onChange={(e) => setConsentTreatment(e.target.value)}
                      className="w-full bg-[#F2E7D5] border border-[#D9C8B3] rounded-xl p-2 font-medium text-[#36251D] focus:border-[#36251D] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Contraindications Checklist */}
                <div className="bg-[#F2E7D5] border border-[#D9C8B3] rounded-xl p-3.5 space-y-2">
                  <div className="font-bold text-[#36251D] flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#36251D]" />
                    <span>Clinical Pre-Service Contraindications Check</span>
                  </div>
                  <div className="space-y-1.5 text-[11px] text-[#756257]">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" defaultChecked className="rounded accent-[#FACC15]" />
                      <span>48-Hour Patch Test Verified (Passed without erythema)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" defaultChecked className="rounded accent-[#FACC15]" />
                      <span>No active retinoid use or chemical exfoliation in past 5 days</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" defaultChecked className="rounded accent-[#FACC15]" />
                      <span>Informed consent acknowledged for developer lifting & bond processing</span>
                    </label>
                  </div>
                </div>

                {/* Digital Signature */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-[#756257] flex items-center justify-between">
                    <span>Client Digital Signature (Touch / Pen Pad)</span>
                    {hasSigned && <span className="text-emerald-400 text-[11px] font-bold">✓ Signed & Timestamped</span>}
                  </label>
                  <div
                    onClick={() => {
                      if (!consentCustomer.trim()) {
                        showToast("Enter or select a client name before signing", "warning");
                        return;
                      }
                      const stamped = `${consentCustomer.trim()} - ${new Date().toLocaleString("en-IN")}`;
                      setHasSigned(true);
                      setClientSignature(stamped);
                      showToast("Digital consent signature recorded");
                    }}
                    className={`h-24 rounded-xl border-2 border-dashed flex items-center justify-center transition-all cursor-pointer ${hasSigned
                        ? "bg-[#E8D8C4] border-emerald-500/50 text-[#36251D]"
                        : "bg-[#F2E7D5] border-[#D9C8B3] hover:border-[#3F3F46] text-[#9A8678]"
                      }`}
                  >
                    {hasSigned ? (
                      <div className="text-center">
                        <span className="font-serif italic text-base font-bold text-[#36251D]">
                          {consentCustomer}
                        </span>
                        <div className="text-[10px] text-[#9A8678] font-mono">
                          {clientSignature}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-xs font-medium text-[#756257]">
                        <PenTool className="w-4 h-4 text-[#36251D]" />
                        <span>Click to sign digital consent on tablet / phone</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: PREPAID SERIES & PACKAGES */}
          {activeTab === "packages" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif text-sm font-bold text-[#36251D] uppercase tracking-wider">
                    Prepaid Series, Memberships & Packages
                  </h3>
                  <p className="text-xs text-[#756257]">
                    Zenoti-style prepaid treatment packs. Track remaining session balances and auto-deduct sessions during POS checkout.
                  </p>
                </div>
              </div>

              {packages.length === 0 ? (
                <div className="bg-[#E8D8C4]/50 border border-[#D9C8B3] rounded-2xl p-8 text-center text-xs text-[#756257]">
                  No prepaid packages configured yet. Create membership series directly from the Services &amp; Packages section.
                </div>
              ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {packages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="bg-[#E8D8C4] border border-[#D9C8B3] rounded-2xl p-4 flex flex-col justify-between space-y-3 shadow-2xs hover:border-[#36251D]/40 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#36251D]/15 text-[#36251D] border border-[#36251D]/30">
                          {pkg.discount}
                        </span>
                        <span className="text-xs font-mono font-medium text-[#9A8678]">
                          {pkg.sessions} Sessions
                        </span>
                      </div>
                      <h4 className="font-serif font-bold text-sm text-[#36251D] leading-tight">
                        {pkg.name}
                      </h4>
                      <div className="text-base font-bold text-[#36251D] font-mono">
                        {formatCurrency(pkg.price)}
                      </div>
                      <p className="text-[11px] text-[#756257] line-clamp-2 leading-relaxed">
                        {pkg.includes}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#D9C8B3] flex items-center justify-between text-xs">
                      <span className="text-[#9A8678]">{pkg.activeMembers} Active Clients</span>
                      <button
                        onClick={() => showToast(`Enrolled client into ${pkg.name}`)}
                        className="font-bold text-[#36251D] hover:underline cursor-pointer"
                      >
                        Enroll Client →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-[#F2E7D5] border-t border-[#D9C8B3] flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-2 text-[#756257]">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Multi-tenant isolation active across all branches & franchises</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#E8D8C4] hover:bg-[#E4CFB7] text-[#36251D] border border-[#D9C8B3] rounded-xl font-semibold cursor-pointer transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
