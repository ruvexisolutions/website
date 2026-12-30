"use client";

import React, { useState, useMemo } from "react";
import { useRuvexi } from "@/lib/ruvexi-context";
import { getRoleConfig } from "@/lib/role-permissions";
import { formatCurrency } from "@/lib/utils";
import { ServiceItem } from "@/lib/types";
import { uploadSalonMedia } from "@/lib/supabase/storage";
import { generateTreatmentDescription } from "@/lib/gemini-ai";
import {
  Scissors,
  Plus,
  Search,
  Sparkles,
  Clock,
  Tag,
  Star,
  CheckCircle2,
  X,
  Edit2,
  DollarSign,
  TrendingUp,
  Package,
  Image as ImageIcon,
  UploadCloud,
} from "lucide-react";

export function ServicesView() {
  const { services, inventory, salon, user, addService, updateService, showToast } = useRuvexi();
  const canEditServices = getRoleConfig(
    user?.role,
    (salon as any)?.effectiveBillingMode || (salon as any)?.billingMode
  ).capabilities.canEditServices;

  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editingPrice, setEditingPrice] = useState<number>(0);

  // New service form state
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<
    "Hair" | "Skin & Spa" | "Nails" | "Beard & Grooming" | "Makeup"
  >("Hair");
  const [newDuration, setNewDuration] = useState<number>(60);
  const [newPrice, setNewPrice] = useState<number>(2500);
  const [newDescription, setNewDescription] = useState("");
  const [newMaterialUsed, setNewMaterialUsed] = useState("");
  const [newMaterialItemId, setNewMaterialItemId] = useState("");
  const [newMaterialQuantity, setNewMaterialQuantity] = useState<number>(0);
  const [newMaterialUnit, setNewMaterialUnit] = useState("ml");
  const [newPopular, setNewPopular] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [isGeneratingAiDesc, setIsGeneratingAiDesc] = useState(false);
  const [isGeneratingAiCover, setIsGeneratingAiCover] = useState(false);

  const brandCoverImageWithSalonName = async (
    baseDataUrl: string,
    salonLabel: string,
    serviceLabel: string
  ): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 1024;
        canvas.height = 576;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(baseDataUrl);
          return;
        }
        // Cover crop
        const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);

        // Editorial bottom gradient vignette
        const grad = ctx.createLinearGradient(0, canvas.height * 0.42, 0, canvas.height);
        grad.addColorStop(0, "rgba(8, 8, 8, 0)");
        grad.addColorStop(0.55, "rgba(8, 8, 8, 0.55)");
        grad.addColorStop(1, "rgba(8, 8, 8, 0.92)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Top-left salon pill badge
        const safeSalon = (salonLabel || "Salon Studio").toUpperCase();
        ctx.font = "700 18px ui-monospace, SFMono-Regular, Menlo, monospace";
        const pillTextW = ctx.measureText(safeSalon).width;
        const pillW = Math.min(pillTextW + 44, canvas.width - 72);
        ctx.fillStyle = "rgba(16, 16, 16, 0.82)";
        ctx.strokeStyle = "rgba(250, 204, 21, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(36, 32, pillW, 40, 20);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#FACC15";
        ctx.textBaseline = "middle";
        ctx.fillText(safeSalon, 58, 53, pillW - 44);

        // Bottom service title + salon signature
        ctx.fillStyle = "#F8FAFC";
        ctx.font = "700 40px Georgia, serif";
        ctx.textBaseline = "alphabetic";
        ctx.fillText(serviceLabel || "Signature Treatment", 36, canvas.height - 54, canvas.width - 72);

        ctx.fillStyle = "#FACC15";
        ctx.font = "600 16px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(`CURATED BY ${safeSalon}`, 36, canvas.height - 26, canvas.width - 72);

        resolve(canvas.toDataURL("image/jpeg", 0.9));
      };
      img.onerror = () => resolve(baseDataUrl);
      img.src = baseDataUrl;
    });
  };

  const handleGenerateAiCover = async () => {
    const targetName = newName.trim() || `${newCategory} Signature Treatment`;
    setIsGeneratingAiCover(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("Ruvexi_token") : null;
      const res = await fetch("/api/ai/service-cover", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          serviceName: targetName,
          category: newCategory,
          description: newDescription,
          salonName: salon.name,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.imageDataUrl) {
        throw new Error(data.error || "Could not generate AI cover.");
      }
      const brandedDataUrl = await brandCoverImageWithSalonName(
        data.imageDataUrl,
        salon.name,
        targetName
      );
      setNewImageUrl(brandedDataUrl);
      showToast(`AI cover generated with "${salon.name}" branding!`);
    } catch (err: any) {
      showToast(err?.message || "Failed to generate AI cover image.", "error");
    } finally {
      setIsGeneratingAiCover(false);
    }
  };

  const categories = useMemo<string[]>(() => {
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

  const filteredServices = services.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesCategory = activeCategory === "All" || s.category === activeCategory;
    if (!q) return matchesCategory;
    const matchesSearch =
      (s.name || "").toLowerCase().includes(q) ||
      (s.description || "").toLowerCase().includes(q) ||
      (s.category || "").toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const avgPrice = Math.round(
    services.reduce((acc, s) => acc + s.price, 0) / (services.length || 1)
  );
  const popularCount = services.filter((s) => s.popular).length;

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditServices) {
      showToast("Only the Salon Manager can modify services.", "error");
      return;
    }
    if (!newName.trim()) {
      showToast("Please enter the treatment name.", "error");
      return;
    }
    if (!newPrice || newPrice <= 0) {
      showToast("Please enter a valid treatment price.", "error");
      return;
    }
    addService({
      name: newName.trim(),
      category: newCategory,
      durationMinutes: Number(newDuration) || 45,
      price: Number(newPrice),
      description: newDescription,
      materialUsed: newMaterialUsed,
      materialItemId: newMaterialItemId || undefined,
      materialQuantity: newMaterialQuantity || 0,
      materialUnit: newMaterialUnit,
      averageMaterialUsed: newMaterialUsed,
      popular: newPopular,
      imageUrl: newImageUrl || undefined,
    });

    setShowAddModal(false);
    setNewName("");
    setNewDescription("");
    setNewImageUrl("");
    setNewMaterialUsed("");
    setNewMaterialItemId("");
    setNewMaterialQuantity(0);
    setNewMaterialUnit("ml");
  };

  const handleSavePriceEdit = (id: string) => {
    if (!canEditServices) {
      setEditingServiceId(null);
      return;
    }
    if (editingPrice > 0) {
      updateService(id, { price: editingPrice });
    }
    setEditingServiceId(null);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] p-5 sm:p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#36251D]/10 border border-[#36251D]/30 flex items-center justify-center text-[#36251D] shadow-lg shadow-[#FACC15]/5 shrink-0">
            <Scissors className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-serif font-bold text-[#36251D] tracking-tight">
                Services & Menu Catalog
              </h1>
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded-full bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3]">
                {services.length} Services Available
              </span>
            </div>
            <p className="text-xs text-[#9A8678] mt-0.5">
              Service times • Direct pricing (0% Tax) • Ready for front desk & online bookings
            </p>
          </div>
        </div>

        {canEditServices && (
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs rounded-xl shadow-lg shadow-[#FACC15]/10 transition-all self-start md:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add New Service
          </button>
        )}
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-4 rounded-xl">
          <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider block">
            Total Services
          </span>
          <span className="text-lg font-mono font-bold text-[#36251D] mt-1 block">
            {services.length} Items
          </span>
        </div>
        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-4 rounded-xl">
          <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider block">
            Average Price
          </span>
          <span className="text-lg font-mono font-bold text-[#36251D] mt-1 block">
            {formatCurrency(avgPrice)}
          </span>
        </div>
        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-4 rounded-xl">
          <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider block">
            Most Popular
          </span>
          <span className="text-lg font-mono font-bold text-[#36251D] mt-1 block">
            {popularCount} Favorites
          </span>
        </div>
        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-4 rounded-xl">
          <span className="text-[10px] font-mono font-bold text-[#9A8678] uppercase tracking-wider block">
            Tax Model
          </span>
          <span className="text-lg font-mono font-bold text-emerald-600 mt-1 block">
            0% GST
          </span>
        </div>
      </div>

      {/* Search & Category Filter Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A8678]" />
          <input
            type="text"
            placeholder="Search services by name, category, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-9 py-2.5 text-xs bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] placeholder-[#9A8678] focus:outline-none focus:border-[#36251D] font-medium"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear service search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#9A8678] hover:text-[#36251D] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1">
          {categories.map((cat: string) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap transition-all border ${
                activeCategory === cat
                  ? "bg-[#36251D] text-[#F2E7D5] border-[#36251D] shadow-sm"
                  : "bg-[#E8D8C4] text-[#756257] border-[#D9C8B3] hover:text-[#36251D]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Services Grid */}
      {filteredServices.length === 0 ? (
        <div className="bg-[#E8D8C4] border border-[#D9C8B3] p-12 rounded-2xl text-center space-y-4 max-w-md mx-auto shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-[#E8D8C4] border border-[#D9C8B3] text-[#36251D] flex items-center justify-center mx-auto">
            <Scissors className="w-8 h-8" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-base text-[#36251D]">No Services Found</h3>
            <p className="text-xs text-[#9A8678] mt-1">
              {searchQuery.trim()
                ? `No services match "${searchQuery.trim()}". Try clearing your search or switching categories.`
                : "Your service catalog is completely clean. Click below to add your first service from scratch."}
            </p>
          </div>
          <div className="pt-1 flex items-center justify-center gap-2">
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveCategory("All");
                }}
                className="px-4 py-2.5 bg-[#FBF8F2] border border-[#D9C8B3] hover:border-[#36251D] text-[#36251D] font-bold text-xs rounded-xl transition-all inline-flex items-center gap-1.5 cursor-pointer"
              >
                Clear Search
              </button>
            )}
            <button
              onClick={() => setShowAddModal(true)}
              className="px-5 py-2.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-xs rounded-xl shadow-xs transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Your First Service
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredServices.map((service) => (
          <div
            key={service.id}
            className="bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#36251D]/50 hover:bg-[#E8D8C4] transition-all shadow-lg"
          >
            {/* Service Cover Photo Thumbnail if uploaded */}
            {service.imageUrl && (
              <div className="w-full h-36 relative bg-[#FBF8F2] overflow-hidden border-b border-[#D9C8B3]">
                <img
                  src={service.imageUrl}
                  alt={service.name}
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                />
              </div>
            )}
            <div className="p-5 flex-1 flex flex-col justify-between">
              <div>
                {/* Category Pill & Popular Badge */}
                <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3] tracking-wider">
                  {service.category}
                </span>

                <div className="flex items-center gap-1.5">
                  {service.popular && (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#E8D8C4] text-[#36251D] border border-[#D9C8B3] flex items-center gap-1">
                      <Star className="w-3 h-3 fill-[#FACC15] text-[#36251D]" /> Bestseller
                    </span>
                  )}
                  <span className="text-xs font-mono text-[#9A8678] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#9A8678]" /> {service.durationMinutes}m
                  </span>
                </div>
              </div>

              {/* Title & Description */}
              <div className="mt-3.5">
                <h3 className="font-serif font-bold text-[#36251D] text-base leading-snug">
                  {service.name}
                </h3>
                <p className="text-xs text-[#9A8678] mt-1 line-clamp-2 leading-relaxed">
                  {service.description}
                </p>

                {(service.materialUsed || service.averageMaterialUsed || service.materialItemId) && (() => {
                  const linkedItem = service.materialItemId
                    ? inventory.find((i) => i.id === service.materialItemId)
                    : undefined;
                  const usageQty = Number(service.materialQuantity || 0);
                  const stockLeft = linkedItem ? Number(linkedItem.currentStock || 0) : null;
                  const estServicesLeft =
                    stockLeft !== null && usageQty > 0 ? Math.floor(stockLeft / usageQty) : null;
                  const isLow = estServicesLeft !== null && estServicesLeft <= 3;

                  return (
                    <div className="mt-2.5 px-2.5 py-1.5 rounded-lg bg-[#FBF8F2] border border-[#D9C8B3] space-y-1 text-[11px] text-[#756257]">
                      <div className="flex items-center gap-1.5">
                        <Package className="w-3.5 h-3.5 text-[#36251D] shrink-0" />
                        <span className="truncate">
                          <span className="text-[#9A8678]">Avg Usage:</span>{" "}
                          <span className="text-[#36251D] font-medium font-mono">
                            {service.materialUsed || service.averageMaterialUsed || `${usageQty} ${service.materialUnit || "ml"}`}
                          </span>
                        </span>
                      </div>
                      {linkedItem && stockLeft !== null && (
                        <div className="flex items-center justify-between text-[10px] font-mono pt-1 border-t border-[#D9C8B3]/60">
                          <span className="text-[#756257] truncate">
                            Left: <strong className="text-[#36251D]">{stockLeft} {linkedItem.unit}</strong>
                          </span>
                          {estServicesLeft !== null && (
                            <span className={`font-bold ${isLow ? "text-[#A64D42]" : "text-[#526B55]"}`}>
                              ~{estServicesLeft} services left
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Price & Edit Section */}
            <div className="mt-5 pt-3 border-t border-[#D9C8B3] flex items-center justify-between">
              {editingServiceId === service.id ? (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={editingPrice}
                    onChange={(e) => setEditingPrice(Number(e.target.value))}
                    className="w-24 px-2 py-1 text-xs bg-[#E8D8C4] border border-[#36251D] text-[#36251D] rounded-lg font-mono font-bold"
                  />
                  <button
                    onClick={() => handleSavePriceEdit(service.id)}
                    className="px-2.5 py-1 bg-[#36251D] text-[#F2E7D5] rounded-lg text-xs font-bold cursor-pointer"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingServiceId(null)}
                    className="p-1 text-[#9A8678] hover:text-[#36251D] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-baseline gap-1">
                  <span className="font-mono font-bold text-[#36251D] text-lg">
                    {formatCurrency(service.price)}
                  </span>
                  <span className="text-[10px] text-[#9A8678] font-mono">0% GST</span>
                </div>
              )}

              {canEditServices && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditingServiceId(service.id);
                      setEditingPrice(service.price);
                    }}
                    className="p-1.5 text-[#9A8678] hover:text-[#36251D] hover:bg-[#E8D8C4] rounded-lg transition-colors cursor-pointer"
                    title="Edit Price"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => updateService(service.id, { popular: !service.popular })}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      service.popular
                        ? "text-[#36251D] hover:bg-[#E8D8C4]"
                        : "text-[#9A8678] hover:text-[#36251D]"
                    }`}
                    title="Toggle Popular Status"
                  >
                    <Star className="w-3.5 h-3.5 fill-current" />
                  </button>
                </div>
              )}
            </div>
            </div>
          </div>
        ))}
        </div>
      )}

      {/* Add Treatment Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in">
          <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl shadow-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9C8B3]">
              <h3 className="font-serif font-bold text-[#36251D] text-base">
                Add New Salon Treatment
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-[#9A8678] hover:text-[#36251D] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} noValidate className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-mono text-[11px] text-[#756257] block mb-1">Treatment Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Japanese Silk Keratin Infusion"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e: any) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-bold"
                  >
                    <option value="Hair" className="bg-[#E8D8C4] text-[#36251D]">Hair</option>
                    <option value="Skin & Spa" className="bg-[#E8D8C4] text-[#36251D]">Skin & Spa</option>
                    <option value="Nails" className="bg-[#E8D8C4] text-[#36251D]">Nails</option>
                    <option value="Beard & Grooming" className="bg-[#E8D8C4] text-[#36251D]">Beard & Grooming</option>
                    <option value="Makeup" className="bg-[#E8D8C4] text-[#36251D]">Makeup</option>
                  </select>
                </div>
                <div>
                  <label className="font-mono text-[11px] text-[#756257] block mb-1">Duration (Minutes)</label>
                  <input
                    type="number"
                    required
                    value={newDuration}
                    onChange={(e) => setNewDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-mono text-[11px] text-[#756257] block mb-1">Price (₹ INR) *</label>
                <input
                  type="number"
                  required
                  value={newPrice}
                  onChange={(e) => setNewPrice(Number(e.target.value))}
                  className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono font-bold"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-mono text-[11px] text-[#756257]">Description</label>
                  <button
                    type="button"
                    disabled={isGeneratingAiDesc || !newName.trim()}
                    onClick={async () => {
                      if (!newName.trim()) return;
                      setIsGeneratingAiDesc(true);
                      const res = await generateTreatmentDescription(newName, newCategory);
                      setIsGeneratingAiDesc(false);
                      if (res.description) {
                        setNewDescription(res.description);
                      }
                    }}
                    className="text-[10px] font-mono text-[#36251D] hover:text-[#EAB308] flex items-center gap-1 font-bold disabled:opacity-40 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-[#36251D]" />
                    <span>{isGeneratingAiDesc ? "Gemini AI Crafting..." : "Generate with Gemini AI"}</span>
                  </button>
                </div>
                <textarea
                  rows={2}
                  placeholder="Bespoke service details, benefits and steps..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] focus:outline-none focus:border-[#36251D]"
                />
              </div>

              {/* Service Media & Photo Upload */}
              <div className="p-3.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="font-mono text-[11px] text-[#36251D] font-bold flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Service Photo & Media</span>
                  </label>
                  <button
                    type="button"
                    disabled={isGeneratingAiCover}
                    onClick={handleGenerateAiCover}
                    className="px-2.5 py-1 rounded-lg bg-[#36251D]/15 hover:bg-[#36251D]/25 border border-[#36251D]/30 text-[#36251D] text-[10px] font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>
                      {isGeneratingAiCover ? "Generating AI Cover..." : `AI Cover (${salon.name})`}
                    </span>
                  </button>
                </div>

                {newImageUrl ? (
                  <div className="relative rounded-xl overflow-hidden border border-[#D9C8B3] aspect-video bg-[#FBF8F2]">
                    <img
                      src={newImageUrl}
                      alt="Service preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setNewImageUrl("")}
                      className="absolute top-2 right-2 p-1.5 bg-black/70 hover:bg-black text-white rounded-lg transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="border-2 border-dashed border-[#D9C8B3] hover:border-[#36251D]/40 rounded-xl p-4 flex flex-col items-center justify-center gap-1.5 cursor-pointer bg-[#FBF8F2]/50 hover:bg-[#FBF8F2] transition-all">
                      <UploadCloud className="w-6 h-6 text-[#9A8678]" />
                      <span className="text-xs font-medium text-[#36251D]">Upload image file from device</span>
                      <span className="text-[10px] text-[#9A8678]">Click to select from your media library</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            // First set instant local preview
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              if (event.target?.result) {
                                setNewImageUrl(event.target.result as string);
                              }
                            };
                            reader.readAsDataURL(file);

                            // Then upload to Supabase storage asynchronously
                            const res = await uploadSalonMedia(file, "services");
                            if (res.url) {
                              setNewImageUrl(res.url);
                            }
                          }
                        }}
                      />
                    </label>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-[#9A8678] font-mono uppercase">Or URL:</span>
                      <input
                        type="url"
                        placeholder="https://images.unsplash.com/photo-..."
                        value={newImageUrl}
                        onChange={(e) => setNewImageUrl(e.target.value)}
                        className="flex-1 px-3 py-1.5 bg-[#FBF8F2] border border-[#D9C8B3] rounded-lg text-xs text-[#36251D] focus:outline-none focus:border-[#36251D]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Consumable Material / Stock Monitoring */}
              <div className="p-3 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-mono text-[11px] text-[#36251D] font-bold flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5" />
                    <span>Avg Salon Product Usage (Optional)</span>
                  </label>
                  <span className="text-[10px] text-[#526B55] font-mono font-bold">Auto-calculates Stock Left</span>
                </div>

                {inventory && inventory.length > 0 && (
                  <div>
                    <select
                      value={newMaterialItemId}
                      onChange={(e) => {
                        const itemId = e.target.value;
                        setNewMaterialItemId(itemId);
                        const matched = inventory.find((i) => i.id === itemId);
                        if (matched) {
                          const qty = newMaterialQuantity || 1;
                          const unit = matched.unit || newMaterialUnit;
                          if (matched.unit) setNewMaterialUnit(matched.unit);
                          if (!newMaterialQuantity) setNewMaterialQuantity(1);
                          setNewMaterialUsed(`${matched.name} (${qty} ${unit})`);
                        } else {
                          setNewMaterialUsed("");
                        }
                      }}
                      className="w-full px-2.5 py-2 bg-[#FBF8F2] border border-[#D9C8B3] rounded-lg text-xs text-[#36251D] focus:outline-none focus:border-[#36251D]"
                    >
                      <option value="">-- Link Salon Product (Optional) --</option>
                      {inventory.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} ({item.brand}) • {item.currentStock} {item.unit} left
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <input
                      type="text"
                      placeholder="Salon product note (e.g. Keratin Serum)"
                      value={newMaterialUsed}
                      onChange={(e) => setNewMaterialUsed(e.target.value)}
                      className="w-full px-3 py-2 bg-[#FBF8F2] border border-[#D9C8B3] rounded-lg text-xs text-[#36251D] focus:outline-none focus:border-[#36251D]"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      placeholder="Qty"
                      value={newMaterialQuantity || ""}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setNewMaterialQuantity(val);
                        const matched = inventory.find((i) => i.id === newMaterialItemId);
                        if (matched && val > 0) {
                          setNewMaterialUsed(`${matched.name} (${val} ${newMaterialUnit})`);
                        } else if (!newMaterialUsed && val > 0) {
                          setNewMaterialUsed(`${val} ${newMaterialUnit}`);
                        }
                      }}
                      className="w-16 px-2 py-2 bg-[#FBF8F2] border border-[#D9C8B3] rounded-lg text-xs text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono"
                    />
                    <select
                      value={newMaterialUnit}
                      onChange={(e) => setNewMaterialUnit(e.target.value)}
                      className="flex-1 px-1.5 py-2 bg-[#FBF8F2] border border-[#D9C8B3] rounded-lg text-xs text-[#36251D] focus:outline-none focus:border-[#36251D] font-mono"
                    >
                      <option value="ml">ml</option>
                      <option value="g">g</option>
                      <option value="units">units</option>
                      <option value="bottles">btl</option>
                      <option value="ampoules">amp</option>
                    </select>
                  </div>
                </div>

                {newMaterialItemId && (() => {
                  const matched = inventory.find((i) => i.id === newMaterialItemId);
                  if (!matched) return null;
                  const qty = newMaterialQuantity || 1;
                  const estLeft = qty > 0 ? Math.floor((matched.currentStock || 0) / qty) : 0;
                  return (
                    <div className="p-2.5 rounded-lg bg-[#FBF8F2] border border-[#526B55]/30 text-[11px] text-[#526B55] font-mono">
                      POS billing will auto-deduct <strong>{qty} {newMaterialUnit}</strong> from <strong>{matched.name}</strong> ({matched.currentStock} {matched.unit} left → ~{estLeft} services remaining).
                    </div>
                  );
                })()}

                <p className="text-[10px] text-[#9A8678] leading-relaxed">
                  Ruvexi monitors this quantity to forecast salon product depletion whenever this service is completed.
                </p>
              </div>

              <label className="flex items-center gap-2 cursor-pointer font-bold text-[#36251D]">
                <input
                  type="checkbox"
                  checked={newPopular}
                  onChange={(e) => setNewPopular(e.target.checked)}
                  className="rounded text-[#36251D] focus:ring-[#36251D]"
                />
                <span>Feature as Signature Bestseller</span>
              </label>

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
                  Add Treatment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
