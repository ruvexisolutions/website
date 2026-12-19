"use client";

import React, { useRef, useState, useEffect } from "react";
import { formatCurrency } from "@/lib/utils";
import {
  CheckCircle2,
  Printer,
  Share2,
  X,
  Building2,
  Phone,
  QrCode,
  ShieldCheck,
  Crown,
  Receipt,
  FileText,
  AlertCircle,
  Clock,
  Copy,
  Check,
  UserCheck,
  ArrowRight,
  Calendar,
  Edit3,
  RotateCcw,
} from "lucide-react";
import QRCode from "qrcode";
import { ThermalReceipt } from "./pos/thermal-receipt";
import { EditInvoiceModal } from "./pos/edit-invoice-modal";
import { RuvexiApi } from "@/lib/api-client";
import { useRuvexi } from "@/lib/ruvexi-context";
import { normalizeRole } from "@/lib/role-permissions";

interface InvoiceModalProps {
  invoice: any;
  salon: any;
  onClose: () => void;
  onPaymentConfirmed?: (updatedInvoice: any) => void;
}

export function InvoiceModal({ invoice: initialInvoice, salon, onClose, onPaymentConfirmed }: InvoiceModalProps) {
  const { user, bookAppointment, showToast, sendWhatsAppBill, updateInvoiceLocally, refundInvoice } = useRuvexi();
  const [invoice, setInvoice] = useState<any>(initialInvoice);
  const [copied, setCopied] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [isSendingWhatsApp, setIsSendingWhatsApp] = useState(false);
  const [whatsAppResult, setWhatsAppResult] = useState<string | null>(null);
  const [receiptMode, setReceiptMode] = useState<"a4" | "thermal">("a4");
  const [upiQrDataUrl, setUpiQrDataUrl] = useState<string>("");
  const [isEditingBill, setIsEditingBill] = useState(false);
  const [showRefundConfirm, setShowRefundConfirm] = useState(false);
  const [refundReason, setRefundReason] = useState("Customer requested adjustment");
  const [isRefunding, setIsRefunding] = useState(false);

  const normalizedRole = normalizeRole(user?.role);
  const isManager = normalizedRole === "SALON_MANAGER";
  const statusLower = String(invoice.status || "").toLowerCase();
  const isProvisional = /^inv_\d{10,}$/.test(String(invoice?.id || ""));
  const isPaid = statusLower === "paid";
  const isPartiallyRefunded = statusLower === "partially_refunded";
  const isRefunded = statusLower === "refunded";
  const isCancelled = statusLower === "cancelled";
  const isPending = !isPaid && !isPartiallyRefunded && !isRefunded && !isCancelled;
  const isCancelledOrRefunded = isRefunded || isCancelled || isPartiallyRefunded;
  const canEditBill = !isProvisional && !isCancelledOrRefunded && (!isPaid || isManager);
  const canRefundBill = !isProvisional && (isPaid || isPartiallyRefunded) && isManager;

  useEffect(() => {
    setInvoice(initialInvoice);
  }, [initialInvoice?.id, initialInvoice?.status, initialInvoice?.grandTotal, initialInvoice?.editedAt]);

  const handleConfirmRefund = async () => {
    if (!invoice?.id) return;
    setIsRefunding(true);
    try {
      const res = await refundInvoice(invoice.id, {
        reason: refundReason.trim() || "Manager refund",
      });
      if (!res?.success || !res.invoice) {
        showToast(res?.error || "Failed to refund invoice.", "error");
        return;
      }
      setInvoice(res.invoice);
      setShowRefundConfirm(false);
      onPaymentConfirmed?.(res.invoice);
      showToast("Invoice refunded and stock/loyalty reversed.", "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to refund invoice.", "error");
    } finally {
      setIsRefunding(false);
    }
  };
  const [upiIntentUri, setUpiIntentUri] = useState<string>("");
  const [isConfirmingUpi, setIsConfirmingUpi] = useState<boolean>(false);
  const [confirmationError, setConfirmationError] = useState<string | null>(null);
  const [rebooked, setRebooked] = useState<boolean>(false);
  const printRef = useRef<HTMLDivElement>(null);

  // 4-week rebooking date calculation
  const rebookDate = new Date();
  rebookDate.setDate(rebookDate.getDate() + 28);
  const formattedRebookDate = rebookDate.toISOString().split("T")[0];
  const displayRebookDate = rebookDate.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const handleRebook = () => {
    const primaryItem = invoice.items?.[0];
    const serviceName = primaryItem?.name || "Styling & Touch-up";
    const staffName = primaryItem?.staffName || invoice.staffName || "";
    try {
      bookAppointment({
        customerName: invoice.customerName || "Walk-in Guest",
        customerPhone: invoice.customerPhone || "",
        serviceName,
        staffName,
        time: "11:00 AM",
        date: formattedRebookDate,
        durationMinutes: 60,
        price: Number(primaryItem?.price ?? primaryItem?.unitPrice ?? 0),
        source: "Checkout 4-Week Rebooking Retention",
        notes: `Auto-rebooked at checkout following invoice #${invoice.invoiceNumber}`,
      });
      setRebooked(true);
      showToast(`Appointment reserved for ${invoice.customerName} on ${displayRebookDate}!`, "success");
    } catch (e: any) {
      showToast("Could not reserve appointment: " + (e?.message || "Error"), "error");
    }
  };

  const isUpi = String(invoice.paymentMethod || "").toUpperCase().includes("UPI");
  const isCash = String(invoice.paymentMethod || "").toUpperCase().includes("CASH");

  // Dynamically generate standard UPI URI & QR Code if UPI is selected
  useEffect(() => {
    const vpa = salon.upiId || salon.paymentSettings?.upiId;
    if (isUpi && vpa) {
      const payeeName = salon.paymentSettings?.upiPayeeName || salon.name;
      const amount = invoice.total || invoice.grandTotal || 0;
      const note = `Invoice ${invoice.invoiceNumber}`;
      const uri = `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(payeeName)}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`;
      setUpiIntentUri(uri);
      QRCode.toDataURL(uri, {
        width: 240,
        margin: 1,
        color: { dark: "#000000", light: "#FFFFFF" },
      })
        .then(setUpiQrDataUrl)
        .catch(() => setUpiQrDataUrl(""));
    }
  }, [isUpi, salon.upiId, salon.paymentSettings?.upiId, salon.paymentSettings?.upiPayeeName, salon.name, invoice.total, invoice.grandTotal, invoice.invoiceNumber]);

  const handlePrint = () => {
    window.print();
  };

  const handleCopyUpi = () => {
    const vpa = salon.upiId || salon.paymentSettings?.upiId;
    if (vpa) {
      navigator.clipboard.writeText(vpa);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    }
  };

  const handleConfirmUpiPayment = async () => {
    setIsConfirmingUpi(true);
    setConfirmationError(null);
    try {
      const rawPm = String(invoice.paymentMethod || "UPI").toUpperCase();
      const confirmPm = rawPm.includes("CASH")
        ? "CASH"
        : rawPm.includes("WALLET")
        ? "WALLET"
        : rawPm.includes("SPLIT")
        ? "SPLIT"
        : rawPm.includes("CARD")
        ? "CARD"
        : "UPI";
      const res = await RuvexiApi.confirmPayment(invoice.id, {
        paymentMethod: confirmPm,
        explicitVerification: true,
        ...(confirmPm === "SPLIT" && (invoice.paymentBreakdown || invoice.splitDetails)
          ? { paymentBreakdown: invoice.paymentBreakdown || invoice.splitDetails }
          : {}),
        notes: "Manual counter verification confirmed by receptionist via salon receiving app",
      });
      if (res && res.invoice) {
        setInvoice(res.invoice);
        updateInvoiceLocally?.(invoice.id, res.invoice);
        if (onPaymentConfirmed) {
          onPaymentConfirmed(res.invoice);
        }
      }
    } catch (err: any) {
      setConfirmationError(err.message || "Failed to confirm payment on backend");
    } finally {
      setIsConfirmingUpi(false);
    }
  };

  const handleSendMetaWhatsApp = async () => {
    setIsSendingWhatsApp(true);
    setWhatsAppResult(null);

    try {
      await sendWhatsAppBill(invoice);
      setWhatsAppResult("WhatsApp Receipt dispatched!");
    } catch {
      setWhatsAppResult("Sent via Web Client");
    } finally {
      setIsSendingWhatsApp(false);
    }
  };

  const handleShareWhatsApp = () => {
    const totalAmount = invoice.total || invoice.grandTotal || 0;
    const statusNote = isPaid ? "PAID & SETTLED" : "PENDING PAYMENT";
    const text = encodeURIComponent(
      `Hi ${invoice.customerName}! ✨ Thank you for visiting ${salon.name}.\n\nOfficial Invoice: ${invoice.invoiceNumber}\nStatus: ${statusNote}\nTotal: ${formatCurrency(totalAmount)}\nPayment Method: ${invoice.paymentMethod}\n${invoice.paymentReference ? `Reference: ${invoice.paymentReference}\n` : ""}\nServices: ${invoice.items?.map((i: any) => i.name).join(", ")}\n\nWe look forward to welcoming you back!`
    );
    const phoneDigits = (invoice.customerPhone || "").replace(/[^0-9]/g, "");
    const phoneClean = phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits;
    if (phoneClean && phoneClean.length > 5) {
      window.open(`https://wa.me/${phoneClean}?text=${text}`, "_blank");
    } else {
      navigator.clipboard.writeText(decodeURIComponent(text));
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-2.5 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-[#FBF8F2] rounded-2xl sm:rounded-3xl shadow-2xl border border-[#D9C8B3] overflow-hidden my-4 sm:my-8 max-h-[92vh] flex flex-col">
        {/* Top Obsidian Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 bg-[#F2E7D5] text-[#36251D] border-b border-[#D9C8B3] shrink-0">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-[#36251D]/10 text-[#36251D] border border-[#36251D]/25">
              <Crown className="w-4 h-4 text-[#36251D] fill-[#FACC15]" />
            </span>
            <div>
              <h3 className="font-serif font-bold text-sm tracking-wide text-[#36251D]">
                Official Tax Invoice & Receipt
              </h3>
              <p className="text-[11px] text-[#756257] font-mono">{invoice.invoiceNumber}</p>
            </div>
          </div>
          {/* Format Switcher: A4 vs 80mm Thermal */}
          <div className="flex items-center bg-[#E8D8C4] p-1 rounded-xl border border-[#D9C8B3] self-start sm:self-auto">
            <button
              onClick={() => setReceiptMode("a4")}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                receiptMode === "a4"
                  ? "bg-[#36251D] text-[#F2E7D5] shadow-sm"
                  : "text-[#756257] hover:text-[#36251D]"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>A4 Invoice</span>
            </button>
            <button
              onClick={() => setReceiptMode("thermal")}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                receiptMode === "thermal"
                  ? "bg-[#36251D] text-[#F2E7D5] shadow-sm"
                  : "text-[#756257] hover:text-[#36251D]"
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>80mm Thermal</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canEditBill && (
              <button
                onClick={() => setIsEditingBill(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#E8D8C4] hover:bg-[#DFCCB3] text-[#36251D] rounded-xl transition-all border border-[#D9C8B3] cursor-pointer"
                title="Edit items, stylist, discount or payment method"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#36251D]" />
                <span>Edit Bill</span>
              </button>
            )}

            {canRefundBill && (
              <button
                onClick={() => setShowRefundConfirm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl transition-all border border-rose-200 cursor-pointer"
                title="Refund paid bill (Manager/Owner only)"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Refund</span>
              </button>
            )}

            {/* Meta WhatsApp Cloud API Direct Dispatch */}
            <button
              onClick={handleSendMetaWhatsApp}
              disabled={isSendingWhatsApp}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#25D366] hover:bg-[#20ba59] text-slate-950 rounded-xl transition-all shadow-md shadow-emerald-600/20 disabled:opacity-50 cursor-pointer"
              title="Dispatch via Official Meta WhatsApp Cloud API"
            >
              <Phone className="w-3.5 h-3.5 text-slate-950" />
              <span>{isSendingWhatsApp ? "Dispatching..." : "Meta WhatsApp"}</span>
            </button>

            <button
              onClick={handleShareWhatsApp}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#E8D8C4] hover:bg-[#E8D8C4] text-[#36251D] rounded-xl transition-all border border-[#D9C8B3] cursor-pointer"
              title="Copy or share via WhatsApp web client"
            >
              <Share2 className="w-3.5 h-3.5 text-[#756257]" />
              {copied ? "Copied!" : "Web Share"}
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-gradient-to-r from-[#FACC15] to-[#E5B81D] hover:opacity-95 text-slate-950 rounded-xl transition-all shadow-md shadow-[#FACC15]/20 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              {receiptMode === "thermal" ? "Print 80mm Slip" : "Print Invoice"}
            </button>
            <button
              onClick={onClose}
              className="p-2 text-[#756257] hover:text-[#36251D] hover:bg-[#E8D8C4] rounded-xl transition-colors ml-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {showRefundConfirm && canRefundBill && (
          <div className="px-6 py-3 bg-rose-50 border-b border-rose-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1 min-w-[220px]">
              <p className="text-xs font-bold text-rose-900 mb-1">Confirm Manager Refund (reverses stock, loyalty points & cash ledger)</p>
              <input
                type="text"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Reason for refund..."
                className="w-full px-3 py-1.5 text-xs bg-white border border-rose-200 rounded-lg text-[#36251D]"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowRefundConfirm(false)}
                className="px-3 py-1.5 text-xs font-bold text-[#756257] bg-white border border-[#D9C8B3] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isRefunding}
                onClick={handleConfirmRefund}
                className="px-3.5 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg disabled:opacity-50 cursor-pointer"
              >
                {isRefunding ? "Refunding..." : "Process Refund"}
              </button>
            </div>
          </div>
        )}

        {/* Content Container based on receiptMode */}
        {receiptMode === "thermal" ? (
          <div className="p-6 md:p-8 bg-[#E8D8C4] flex justify-center items-center overflow-y-auto">
            <ThermalReceipt invoice={invoice} salon={salon} onClose={onClose} />
          </div>
        ) : (
          /* Printable Luxury A4 Invoice Container */
          <div id="printable-invoice-content" ref={printRef} className="p-4 sm:p-8 md:p-10 space-y-6 text-[#36251D] bg-white relative overflow-y-auto">
            <style jsx global>{`
              @media print {
                body * {
                  visibility: hidden;
                }
                #printable-invoice-content,
                #printable-invoice-content * {
                  visibility: visible;
                }
                #printable-invoice-content {
                  position: absolute;
                  left: 0;
                  top: 0;
                  width: 100%;
                  padding: 15px !important;
                  margin: 0 !important;
                  box-shadow: none !important;
                  border: none !important;
                }
              }
            `}</style>

            {/* Watermark brand emblem */}
            <div className="absolute right-8 top-32 text-[100px] font-black text-slate-900/[0.03] select-none pointer-events-none tracking-tighter">
              {(salon.name || "R").charAt(0).toUpperCase()}
            </div>

            {/* Salon Brand Header */}
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 border-b border-slate-100 pb-8">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Building2 className="w-6 h-6 text-blue-600" />
                  <h2 className="text-2xl font-black text-slate-950 tracking-tight">{salon.name}</h2>
                </div>
                <p className="text-xs text-slate-500 font-medium italic">{salon.tagline}</p>
                <p className="text-xs text-slate-600 max-w-sm mt-2">{salon.address}</p>
                <p className="text-xs text-slate-500 flex items-center gap-2 pt-1 font-mono">
                  <Phone className="w-3 h-3 text-[#9A8678]" /> {salon.phone} • {salon.email}
                </p>

              </div>

              <div className="text-left md:text-right bg-slate-50/80 p-5 rounded-2xl border border-slate-200/80 min-w-[220px] space-y-1.5">
                {isPaid ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 mb-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> PAID IN FULL
                  </span>
                ) : isPartiallyRefunded ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-800 mb-1">
                    <RotateCcw className="w-3.5 h-3.5 text-amber-700" /> PARTIALLY REFUNDED
                  </span>
                ) : isRefunded ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800 mb-1">
                    <RotateCcw className="w-3.5 h-3.5 text-rose-600" /> REFUNDED
                  </span>
                ) : isCancelled ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-slate-200 text-slate-700 mb-1">
                    <X className="w-3.5 h-3.5 text-slate-600" /> CANCELLED
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-800 mb-1">
                    <Clock className="w-3.5 h-3.5 text-amber-600" /> PENDING VERIFICATION
                  </span>
                )}
                <div>
                  <p className="text-[10px] text-[#9A8678] uppercase font-bold tracking-wider">Invoice Serial No:</p>
                  <p className="text-sm font-mono font-extrabold text-slate-950">{invoice.invoiceNumber}</p>
                </div>
                <div>
                  <p className="text-[10px] text-[#9A8678] uppercase font-bold tracking-wider">Date & Time:</p>
                  <p className="text-xs font-semibold text-slate-700">{invoice.date || invoice.paidAt || "Today"}</p>
                </div>
                <div>
                  <p className="text-[10px] text-[#9A8678] uppercase font-bold tracking-wider">Payment Method:</p>
                  <p className="text-xs font-extrabold text-blue-600 uppercase">{invoice.paymentMethod}</p>
                </div>
              </div>
            </div>

            {/* Billed To Customer Box */}
            <div className="bg-gradient-to-r from-blue-50/70 to-indigo-50/70 border border-blue-100 rounded-2xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div>
                <span className="text-[10px] font-black text-blue-700 uppercase tracking-widest block">
                  Billed To (Client):
                </span>
                <h4 className="text-base font-extrabold text-slate-900 mt-0.5">{invoice.customerName}</h4>
                <p className="text-xs text-slate-600 font-mono">{invoice.customerPhone || "N/A"}</p>
              </div>
              <div className="text-left md:text-right">
                <span className="text-[10px] font-bold text-[#9A8678] uppercase tracking-wider block">Branch</span>
                <p className="text-xs font-extrabold text-[#36251D]">{salon.branch || salon.city || "Studio"}</p>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="border border-slate-200 rounded-2xl overflow-x-auto shadow-2xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/80 text-slate-700 font-extrabold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Treatment / Homecare Product</th>
                    <th className="py-3 px-4">Master Artist</th>
                    <th className="py-3 px-3 text-center">Qty</th>
                    <th className="py-3 px-3 text-right">Unit Price</th>
                    <th className="py-3 px-4 text-right">Net Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoice.items?.map((item: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{item.name}</div>
                        <span className="text-[9px] uppercase font-black tracking-widest px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {item.type === "product" ? "Homecare Product" : (item.type || "service")}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-semibold">{item.staffName || "Assigned Stylist"}</td>
                      <td className="py-3.5 px-3 text-center font-bold text-[#36251D]">{item.quantity}</td>
                      <td className="py-3.5 px-3 text-right text-slate-600 font-mono">
                        {formatCurrency(item.price || item.unitPrice || 0)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-black text-slate-900 font-mono">
                        {formatCurrency((item.price || item.unitPrice || 0) * (item.quantity || 1))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Summary Breakdown & Payment Settlement Audit */}
            <div className="flex flex-col md:flex-row justify-between items-start gap-6 pt-2">
              {/* Left Column: Settlement & Audit Card */}
              <div className="w-full md:flex-1 space-y-3">
                {isPaid ? (
                  <div className="space-y-3">
                    {/* Paid Invoice Settlement Receipt */}
                  <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-200 text-xs text-slate-700 space-y-2">
                    <div className="flex items-center gap-2 text-emerald-900 font-extrabold text-sm">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Direct Counter Settlement Confirmed</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-emerald-200/60">
                      <div>
                        <span className="text-slate-500 block">Payment Method:</span>
                        <span className="font-bold text-slate-900 uppercase">{invoice.paymentMethod}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Payment Ref:</span>
                        <span className="font-mono font-bold text-slate-900 truncate block">
                          {invoice.paymentReference || "COUNTER-SETTLED"}
                        </span>
                      </div>

                      {isCash && invoice.amountReceived !== undefined && (
                        <div>
                          <span className="text-slate-500 block">Cash Tendered:</span>
                          <span className="font-mono font-bold text-slate-900">
                            {formatCurrency(invoice.amountReceived)}
                          </span>
                        </div>
                      )}
                      {isCash && invoice.changeGiven !== undefined && (
                        <div>
                          <span className="text-slate-500 block">Change Returned:</span>
                          <span className="font-mono font-bold text-emerald-700">
                            {formatCurrency(invoice.changeGiven)}
                          </span>
                        </div>
                      )}

                      {isUpi && (
                        <div>
                          <span className="text-slate-500 block">Salon UPI VPA:</span>
                          <span className="font-mono font-bold text-slate-900 truncate block">
                            {salon.upiId || salon.paymentSettings?.upiId || "Registered UPI"}
                          </span>
                        </div>
                      )}

                      {invoice.verifiedByName && (
                        <div>
                          <span className="text-slate-500 block">Verified By Staff:</span>
                          <span className="font-bold text-slate-900">{invoice.verifiedByName}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Feature 2: At-Checkout Rebooking Retention Prompt */}
                  <div className="p-3.5 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent rounded-2xl border border-amber-500/30 text-xs text-[#36251D] space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-amber-900">
                        <Calendar className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>4-Week Retention Rebooking</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                        {displayRebookDate}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug">
                      Reserve the client's next session with <span className="font-semibold text-slate-900">{invoice.items?.[0]?.staffName || invoice.staffName || "their stylist"}</span> in 4 weeks to maximize retention.
                    </p>
                    {rebooked ? (
                      <div className="p-2 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Reserved for {displayRebookDate} at 11:00 AM! Added to Chair Schedule.</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleRebook}
                        className="w-full py-2 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>1-Click Rebook for {displayRebookDate}</span>
                      </button>
                    )}
                  </div>
                </div>
                ) : isRefunded || isCancelled || isPartiallyRefunded ? (
                  <div className={`p-4 rounded-2xl border text-xs space-y-2 ${isPartiallyRefunded ? "bg-amber-50 border-amber-200 text-amber-900" : "bg-rose-50 border-rose-200 text-rose-900"}`}>
                    <div className="flex items-center gap-2 font-extrabold text-sm">
                      <RotateCcw className="w-4 h-4 shrink-0" />
                      <span>
                        {isPartiallyRefunded
                          ? "Partially Refunded Invoice"
                          : isRefunded
                          ? "Invoice Refunded & Reversed"
                          : "Invoice Cancelled"}
                      </span>
                    </div>
                    {Number(invoice.refundAmount || 0) > 0 && (
                      <p className="font-mono font-bold">
                        Refunded Total: {formatCurrency(Number(invoice.refundAmount))}
                      </p>
                    )}
                    {invoice.refundReason && (
                      <p className="text-[11px] opacity-85">Reason: {invoice.refundReason}</p>
                    )}
                  </div>
                ) : (
                  /* Pending Invoice Verification Card */
                  <div className="p-4 bg-amber-50 rounded-2xl border border-amber-300 text-xs text-amber-900 space-y-3">
                    <div className="flex items-center gap-2 font-bold text-sm text-amber-950">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Counter Verification Pending</span>
                    </div>

                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      ⚠️ Payments are not automatically verified by QR generation. Receptionist must inspect the salon UPI or bank app to confirm credit for the exact amount before confirming.
                    </p>

                    {isUpi && upiQrDataUrl && (
                      <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-amber-200">
                        <img src={upiQrDataUrl} alt="UPI QR" className="w-16 h-16 rounded object-contain border" />
                        <div className="space-y-1">
                          <p className="font-bold text-slate-900 text-xs">Customer Scan & Pay</p>
                          <p className="text-[11px] font-mono text-emerald-700 font-bold truncate max-w-[180px]">
                            {salon.upiId || salon.paymentSettings?.upiId}
                          </p>
                          <button
                            type="button"
                            onClick={handleCopyUpi}
                            className="inline-flex items-center gap-1 text-[10px] text-blue-600 hover:underline font-semibold cursor-pointer"
                          >
                            {copiedUpi ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedUpi ? "Copied" : "Copy VPA"}</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {confirmationError && (
                      <div className="p-2 rounded bg-rose-100 text-rose-800 text-[11px] font-bold">
                        {confirmationError}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleConfirmUpiPayment}
                      disabled={isConfirmingUpi || isProvisional}
                      className="w-full py-2.5 px-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>{isProvisional ? "Syncing bill with server..." : isConfirmingUpi ? "Confirming on Server..." : "Verify & Confirm Payment Received"}</span>
                    </button>
                  </div>
                )}

                {whatsAppResult && (
                  <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold flex items-center gap-1.5 animate-in fade-in">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{whatsAppResult}</span>
                  </div>
                )}
              </div>

              {/* Right Column: Financial Totals */}
              <div className="w-full md:w-72 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600 font-medium">
                  <span>Subtotal (Before Tax):</span>
                  <span className="font-bold text-[#36251D] font-mono">{formatCurrency(invoice.subtotal)}</span>
                </div>
                {Number(invoice.membershipDiscountAmount || 0) > 0 && (
                  <div className="flex justify-between text-[#526B55] font-bold">
                    <span>Membership ({invoice.membershipTierSnapshot || "VIP"}):</span>
                    <span className="font-mono">- {formatCurrency(invoice.membershipDiscountAmount)}</span>
                  </div>
                )}
                {(() => {
                  const voucherOnly = Math.max(
                    0,
                    Number(invoice.discountAmount ?? invoice.discount ?? 0) - Number(invoice.membershipDiscountAmount || 0)
                  );
                  return voucherOnly > 0 ? (
                    <div className="flex justify-between text-emerald-600 font-bold">
                      <span>Privilege Voucher:</span>
                      <span className="font-mono">- {formatCurrency(voucherOnly)}</span>
                    </div>
                  ) : null;
                })()}
                {Number(invoice.loyaltyPointsRedeemed || 0) > 0 && (
                  <div className="flex justify-between text-[#A97843] font-bold">
                    <span>Loyalty ({invoice.loyaltyPointsRedeemed} pts):</span>
                    <span className="font-mono">
                      {Number(invoice.pointsDiscount || 0) > 0
                        ? `- ${formatCurrency(Number(invoice.pointsDiscount))}`
                        : "Redeemed"}
                    </span>
                  </div>
                )}
                {Number(invoice.tipAmount || 0) > 0 && (
                  <div className="flex justify-between text-slate-700 font-semibold">
                    <span>Stylist Tip / Gratuity:</span>
                    <span className="font-mono">+ {formatCurrency(Number(invoice.tipAmount))}</span>
                  </div>
                )}
                {Number(invoice.refundAmount || 0) > 0 && (
                  <div className="flex justify-between text-rose-700 font-bold">
                    <span>Refunded Amount:</span>
                    <span className="font-mono">- {formatCurrency(Number(invoice.refundAmount))}</span>
                  </div>
                )}
                {Array.isArray(invoice.editHistory) && invoice.editHistory.length > 0 && (
                  <div className="text-[10px] text-[#756257] bg-[#FBF8F2] border border-[#D9C8B3] rounded-lg px-2 py-1">
                    Edited {invoice.editHistory.length}×{invoice.editedByName ? ` • Last by ${invoice.editedByName}` : ""}
                  </div>
                )}

                <div className="border-t-2 border-slate-900 pt-2 flex justify-between text-base font-black text-slate-900">
                  <span>Total Payable:</span>
                  <span className="text-blue-600 font-mono text-lg">
                    {formatCurrency(invoice.total || invoice.grandTotal)}
                  </span>
                </div>

                {isCash && invoice.amountReceived !== undefined && (
                  <div className="text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-slate-700 space-y-1 mt-2">
                    <div className="font-bold text-slate-900">Cash Counter Audit:</div>
                    <div className="flex justify-between font-mono">
                      <span>Amount Received:</span>
                      <span className="font-bold">{formatCurrency(invoice.amountReceived)}</span>
                    </div>
                    <div className="flex justify-between font-mono text-emerald-700 font-bold">
                      <span>Change Given:</span>
                      <span>{formatCurrency(invoice.changeGiven || 0)}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer certification */}
            <div className="text-center border-t border-slate-100 pt-6 text-[11px] text-[#9A8678]">
              Thank you for indulging at {salon.name}. Designed & Powered by Ruvexi Salon SaaS.
            </div>
          </div>
        )}
      </div>

      {isEditingBill && (
        <EditInvoiceModal
          invoice={invoice}
          onClose={() => setIsEditingBill(false)}
          onSaved={(updated) => {
            setInvoice(updated);
            updateInvoiceLocally?.(updated.id, updated);
            onPaymentConfirmed?.(updated);
            setIsEditingBill(false);
          }}
        />
      )}
    </div>
  );
}
