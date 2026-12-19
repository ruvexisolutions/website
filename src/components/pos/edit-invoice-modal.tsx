"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRuvexi, Invoice, InvoiceItem } from "@/lib/ruvexi-context";
import { formatCurrency } from "@/lib/utils";
import {
  X,
  Plus,
  Minus,
  Trash2,
  Edit3,
  History,
  Save,
  AlertCircle,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

interface EditInvoiceModalProps {
  invoice: Invoice;
  onClose: () => void;
  onSaved?: (updated: Invoice) => void;
}

export function EditInvoiceModal({ invoice, onClose, onSaved }: EditInvoiceModalProps) {
  const { services, inventory, staff, customers, loyaltyConfig, editInvoice } = useRuvexi();
  const pointValueInr = Number(loyaltyConfig?.pointValueInr || 1);

  const initialItems: InvoiceItem[] = useMemo(() => {
    const raw = Array.isArray(invoice.items) ? invoice.items : [];
    return raw.map((it) => ({
      id: it.id || "",
      name: it.name || "Salon Service",
      type: it.type || "service",
      quantity: Math.max(1, Number(it.quantity ?? 1)),
      price: Number(it.price ?? it.unitPrice ?? 0),
      staffId: it.staffId || invoice.staffId || "",
      staffName: it.staffName || invoice.staffName || "",
    }));
  }, [invoice]);

  const [items, setItems] = useState<InvoiceItem[]>(initialItems);
  const [discountMode, setDiscountMode] = useState<"amount" | "percent">(
    Number(invoice.discountPercent || 0) > 0 ? "percent" : "amount"
  );
  const [discountValue, setDiscountValue] = useState<string>(
    Number(invoice.discountPercent || 0) > 0
      ? String(invoice.discountPercent)
      : String(invoice.discountAmount ?? invoice.discount ?? 0)
  );
  const [tipInput, setTipInput] = useState<string>(String(invoice.tipAmount || 0));
  const [pointsRedeemedInput, setPointsRedeemedInput] = useState<string>(
    String(invoice.pointsRedeemed || 0)
  );
  const [paymentMethod, setPaymentMethod] = useState<string>(
    String(invoice.paymentMethod || "CASH").toUpperCase()
  );
  const [splitCash, setSplitCash] = useState<string>(
    String(invoice.paymentBreakdown?.cash ?? invoice.splitDetails?.cash ?? 0)
  );
  const [splitUpi, setSplitUpi] = useState<string>(
    String(invoice.paymentBreakdown?.upi ?? invoice.splitDetails?.upi ?? 0)
  );
  const [splitCard, setSplitCard] = useState<string>(
    String((invoice.paymentBreakdown as any)?.card ?? invoice.splitDetails?.card ?? 0)
  );
  const [splitWallet, setSplitWallet] = useState<string>(
    String((invoice.paymentBreakdown as any)?.wallet ?? (invoice.splitDetails as any)?.wallet ?? 0)
  );
  const [notes, setNotes] = useState<string>(String(invoice.notes || ""));
  const [reason, setReason] = useState<string>("");
  const [addCatalogId, setAddCatalogId] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setItems(initialItems);
    setDiscountMode(Number(invoice.discountPercent || 0) > 0 ? "percent" : "amount");
    setDiscountValue(
      Number(invoice.discountPercent || 0) > 0
        ? String(invoice.discountPercent)
        : String(invoice.discountAmount ?? invoice.discount ?? 0)
    );
    setTipInput(String(invoice.tipAmount || 0));
    setPointsRedeemedInput(String(invoice.pointsRedeemed || 0));
    setPaymentMethod(String(invoice.paymentMethod || "CASH").toUpperCase());
    setSplitCash(String(invoice.paymentBreakdown?.cash ?? invoice.splitDetails?.cash ?? 0));
    setSplitUpi(String(invoice.paymentBreakdown?.upi ?? invoice.splitDetails?.upi ?? 0));
    setSplitCard(String((invoice.paymentBreakdown as any)?.card ?? invoice.splitDetails?.card ?? 0));
    setSplitWallet(String((invoice.paymentBreakdown as any)?.wallet ?? (invoice.splitDetails as any)?.wallet ?? 0));
    setNotes(String(invoice.notes || ""));
    setReason("");
    setErrorMsg(null);
  }, [invoice.id]);

  const branchStaff = useMemo(() => {
    if (!invoice.branchId) return staff;
    const filtered = staff.filter((s) => !s.branchId || s.branchId === invoice.branchId);
    return filtered.length > 0 ? filtered : staff;
  }, [staff, invoice.branchId]);

  const customer = customers.find((c) => c.id === invoice.customerId);
  const maxAvailablePoints =
    (customer?.loyaltyPoints || 0) +
    (String(invoice.status || "").toLowerCase() === "paid" ? Number(invoice.pointsRedeemed || 0) : 0);

  const subtotal = items.reduce(
    (sum, it) => sum + Number(it.price || 0) * Math.max(1, Number(it.quantity || 1)),
    0
  );
  const parsedDisc = Math.max(0, Number(discountValue) || 0);
  const discountAmount =
    discountMode === "percent"
      ? Math.round(((subtotal * Math.min(100, parsedDisc)) / 100) * 100) / 100
      : Math.min(subtotal, parsedDisc);
  const ptsRedeem = Math.min(
    Math.max(0, Math.floor(Number(pointsRedeemedInput) || 0)),
    maxAvailablePoints
  );
  const pointsDiscountPreview = Math.min(
    Math.max(0, subtotal - discountAmount),
    Math.round(ptsRedeem * pointValueInr * 100) / 100
  );
  const tipAmount = Math.max(0, Number(tipInput) || 0);
  const previewTotal = Math.max(0, subtotal - discountAmount - pointsDiscountPreview + tipAmount);

  const catalogOptions = useMemo(() => {
    const svcOpts = services.map((s) => ({
      key: `service:${s.id}`,
      id: s.id,
      name: s.name,
      type: "service" as const,
      price: Number(s.price || 0),
    }));
    const prodOpts = inventory
      .filter((i) => Number(i.retailPrice || i.sellingPrice || 0) > 0 || i.usageType === "Retail Sale")
      .map((i) => ({
        key: `product:${i.id}`,
        id: i.id,
        name: i.name,
        type: "product" as const,
        price: Number(i.retailPrice || i.sellingPrice || 0),
      }));
    return [...svcOpts, ...prodOpts];
  }, [services, inventory]);

  const handleAddLineItem = () => {
    const opt = catalogOptions.find((o) => o.key === addCatalogId);
    if (!opt) return;
    const defaultStaff = staff[0];
    setItems((prev) => [
      ...prev,
      {
        id: opt.id,
        name: opt.name,
        type: opt.type,
        quantity: 1,
        price: opt.price,
        staffId: invoice.staffId || defaultStaff?.id || "",
        staffName: invoice.staffName || defaultStaff?.name || "",
      },
    ]);
    setAddCatalogId("");
  };

  const handleQty = (idx: number, delta: number) => {
    setItems((prev) =>
      prev.map((it, i) =>
        i === idx ? { ...it, quantity: Math.max(1, Number(it.quantity || 1) + delta) } : it
      )
    );
  };

  const handleStaffChange = (idx: number, staffId: string) => {
    const st = staff.find((s) => s.id === staffId);
    setItems((prev) =>
      prev.map((it, i) =>
        i === idx ? { ...it, staffId: st?.id || "", staffName: st?.name || "" } : it
      )
    );
  };

  const handleRemoveItem = (idx: number) => {
    if (items.length <= 1) {
      setErrorMsg("An invoice must have at least one item.");
      return;
    }
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (items.length === 0) {
      setErrorMsg("Add at least one service or homecare product.");
      return;
    }
    if (!reason.trim()) {
      setErrorMsg("Please enter an audit reason for this bill edit.");
      return;
    }
    const splitPayload =
      paymentMethod === "SPLIT"
        ? {
            cash: Math.max(0, Number(splitCash) || 0),
            upi: Math.max(0, Number(splitUpi) || 0),
            card: Math.max(0, Number(splitCard) || 0),
            wallet: Math.max(0, Number(splitWallet) || 0),
          }
        : undefined;

    if (paymentMethod === "SPLIT") {
      const sum =
        (splitPayload?.cash || 0) +
        (splitPayload?.upi || 0) +
        (splitPayload?.card || 0) +
        (splitPayload?.wallet || 0);
      if (sum < previewTotal - 0.01) {
        setErrorMsg(
          `Split amounts (${formatCurrency(sum)}) must cover new total (${formatCurrency(previewTotal)}).`
        );
        return;
      }
    }

    setIsSaving(true);
    const payload: any = {
      items,
      ...(discountMode === "percent"
        ? { discountPercent: Math.min(100, parsedDisc), discountAmount: 0 }
        : { discountPercent: 0, discountAmount: discountAmount }),
      loyaltyPointsRedeemed: ptsRedeem,
      tipAmount,
      paymentMethod,
      ...(splitPayload ? { paymentBreakdown: splitPayload, splitDetails: splitPayload } : {}),
      notes: notes.trim(),
      reason: reason.trim(),
    };

    const res = await editInvoice(invoice.id, payload);
    setIsSaving(false);
    if (res.success && res.invoice) {
      onSaved?.(res.invoice);
      onClose();
    } else if (res.error) {
      setErrorMsg(res.error);
    }
  };

  const editHistory: any[] = Array.isArray((invoice as any).editHistory)
    ? (invoice as any).editHistory
    : [];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4 overflow-y-auto">
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-[#F2E7D5] border-b border-[#D9C8B3]">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#36251D] text-[#F2E7D5]">
              <Edit3 className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-serif font-bold text-[#36251D] text-base">
                Edit Invoice #{invoice.invoiceNumber}
              </h3>
              <p className="text-[11px] font-mono text-[#756257]">
                Client: {invoice.customerName} • Status: {String(invoice.status).toUpperCase()}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#756257] hover:text-[#36251D] hover:bg-[#E8D8C4] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="overflow-y-auto p-5 space-y-5 text-xs flex-1">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Add Service / Product */}
          <div className="bg-[#F2E7D5]/60 border border-[#D9C8B3] rounded-xl p-3.5 space-y-2">
            <label className="text-[11px] font-mono font-bold uppercase text-[#756257] block">
              Add Service or Homecare Product
            </label>
            <div className="flex gap-2">
              <select
                value={addCatalogId}
                onChange={(e) => setAddCatalogId(e.target.value)}
                className="flex-1 px-3 py-2 bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl text-[#36251D] font-semibold"
              >
                <option value="">Select service or homecare item...</option>
                {catalogOptions.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    [{opt.type === "product" ? "Product" : "Service"}] {opt.name} —{" "}
                    {formatCurrency(opt.price)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddLineItem}
                disabled={!addCatalogId}
                className="px-4 py-2 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold rounded-xl disabled:opacity-40 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>

          {/* Line items */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold uppercase text-[#756257]">
                Line Items ({items.length})
              </span>
              <span className="font-mono font-bold text-[#36251D]">
                Subtotal: {formatCurrency(subtotal)}
              </span>
            </div>
            {items.map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className="p-3 bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[#36251D] truncate">
                    {item.name}{" "}
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#E8D8C4] text-[#756257] ml-1">
                      {item.type}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <select
                      value={item.staffId || ""}
                      onChange={(e) => handleStaffChange(idx, e.target.value)}
                      className="px-2.5 py-1 bg-[#E8D8C4] border border-[#D9C8B3] rounded-lg text-[11px] font-semibold text-[#36251D]"
                    >
                      <option value="">Unassigned Stylist</option>
                      {branchStaff.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                    <span className="text-[11px] font-mono text-[#756257]">
                      × {formatCurrency(Number(item.price || 0))}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleQty(idx, -1)}
                    className="p-1.5 rounded-lg bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center font-mono font-bold text-[#36251D]">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleQty(idx, 1)}
                    className="p-1.5 rounded-lg bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-20 text-right font-mono font-bold text-[#36251D]">
                    {formatCurrency(Number(item.price || 0) * Number(item.quantity || 1))}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                    title="Remove line item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Discount, Loyalty, Tip & Payment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="p-3.5 bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-mono font-bold uppercase text-[#756257]">
                  Discount
                </label>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setDiscountMode("amount")}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                      discountMode === "amount"
                        ? "bg-[#36251D] text-[#F2E7D5]"
                        : "bg-[#E8D8C4] text-[#756257]"
                    }`}
                  >
                    ₹ Flat
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiscountMode("percent")}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                      discountMode === "percent"
                        ? "bg-[#36251D] text-[#F2E7D5]"
                        : "bg-[#E8D8C4] text-[#756257]"
                    }`}
                  >
                    % Off
                  </button>
                </div>
              </div>
              <input
                type="number"
                min={0}
                step="0.01"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-mono font-bold"
              />
            </div>

            <div className="p-3.5 bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl space-y-2">
              <label className="text-[11px] font-mono font-bold uppercase text-[#756257] block">
                Tip / Gratuity (₹)
              </label>
              <input
                type="number"
                min={0}
                step="1"
                value={tipInput}
                onChange={(e) => setTipInput(e.target.value)}
                className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-mono font-bold"
              />
            </div>

            <div className="p-3.5 bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl space-y-2">
              <label className="text-[11px] font-mono font-bold uppercase text-[#756257] block">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-bold"
              >
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="CARD">Card</option>
                {paymentMethod === "RAZORPAY" && <option value="RAZORPAY">Razorpay (Online)</option>}
                <option value="SPLIT">Split Payment</option>
                {invoice.customerId && invoice.customerId !== "cst_walkin" && (
                  <option value="WALLET">Customer Wallet</option>
                )}
              </select>
              {paymentMethod === "SPLIT" && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Cash ₹"
                    value={splitCash}
                    onChange={(e) => setSplitCash(e.target.value)}
                    className="px-2.5 py-1.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-lg font-mono text-[#36251D]"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="UPI ₹"
                    value={splitUpi}
                    onChange={(e) => setSplitUpi(e.target.value)}
                    className="px-2.5 py-1.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-lg font-mono text-[#36251D]"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Card ₹"
                    value={splitCard}
                    onChange={(e) => setSplitCard(e.target.value)}
                    className="px-2.5 py-1.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-lg font-mono text-[#36251D]"
                  />
                  {invoice.customerId && invoice.customerId !== "cst_walkin" && (
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="Wallet ₹"
                      value={splitWallet}
                      onChange={(e) => setSplitWallet(e.target.value)}
                      className="px-2.5 py-1.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-lg font-mono text-[#36251D]"
                    />
                  )}
                </div>
              )}
            </div>

            {invoice.customerId && invoice.customerId !== "cst_walkin" && (
              <div className="p-3.5 bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl space-y-2">
                <label className="text-[11px] font-mono font-bold uppercase text-[#756257] block">
                  Loyalty Points Redeemed (Max {maxAvailablePoints})
                </label>
                <input
                  type="number"
                  min={0}
                  max={maxAvailablePoints}
                  value={pointsRedeemedInput}
                  onChange={(e) => setPointsRedeemedInput(e.target.value)}
                  className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-mono font-bold"
                />
              </div>
            )}
          </div>

          {/* Audit Reason & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-[11px] font-mono font-bold uppercase text-[#756257] block mb-1">
                Reason for Bill Edit *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Client added extra hair spa or changed stylist"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-medium"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono font-bold uppercase text-[#756257] block mb-1">
                Invoice Notes
              </label>
              <input
                type="text"
                placeholder="Optional bill note"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D] font-medium"
              />
            </div>
          </div>

          {/* Summary Bar */}
          <div className="p-4 rounded-xl bg-[#36251D] text-[#F2E7D5] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-mono uppercase text-[#E4CFB7]">
                Updated Invoice Total
              </div>
              <div className="text-xl font-mono font-extrabold">
                {formatCurrency(previewTotal)}
              </div>
            </div>
            <div className="text-right font-mono text-[11px] text-[#E4CFB7]">
              <div>Previous: {formatCurrency(invoice.grandTotal || invoice.total || 0)}</div>
              <div>
                Delta:{" "}
                {previewTotal - (invoice.grandTotal || invoice.total || 0) >= 0 ? "+" : ""}
                {formatCurrency(previewTotal - (invoice.grandTotal || invoice.total || 0))}
              </div>
            </div>
          </div>

          {/* Edit History Log */}
          {editHistory.length > 0 && (
            <div className="bg-[#F2E7D5]/50 border border-[#D9C8B3] rounded-xl p-3.5 space-y-2">
              <div className="text-[11px] font-mono font-bold uppercase text-[#756257] flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" /> Audit Edit History ({editHistory.length})
              </div>
              <div className="space-y-1.5 max-h-28 overflow-y-auto">
                {editHistory
                  .slice()
                  .reverse()
                  .map((h, i) => (
                    <div
                      key={i}
                      className="text-[11px] bg-[#FFFDF9] p-2 rounded-lg border border-[#D9C8B3] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-[#36251D]">{h.editedByName}</span>:{" "}
                        <span className="text-[#756257]">{h.reason}</span>
                      </div>
                      <span className="font-mono text-[10px] text-[#756257] shrink-0">
                        {formatCurrency(h.previousGrandTotal)} →{" "}
                        <b className="text-[#36251D]">{formatCurrency(h.newGrandTotal)}</b>
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="flex-1 py-2.5 rounded-xl bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] font-bold border border-[#D9C8B3] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 py-2.5 rounded-xl bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? "Saving & Reconciling..." : "Save Updated Bill"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
