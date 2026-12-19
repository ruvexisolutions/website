"use client";

import React, { useEffect, useState } from "react";
import { RuvexiApi } from "@/lib/api-client";
import { useRuvexi } from "@/lib/ruvexi-context";
import { useBranchScope } from "@/lib/branch-scope";
import { getRoleConfig } from "@/lib/role-permissions";
import { formatCurrency } from "@/lib/utils";
import {
  Banknote,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  DollarSign,
  FileText,
  Printer,
  Shield,
  Users,
  X,
} from "lucide-react";

interface PayrollViewProps {
  activeBranch?: string;
}

export function PayrollView({ activeBranch }: PayrollViewProps) {
  const { user, salon, showToast } = useRuvexi();
  const { effectiveBranchId } = useBranchScope(user, activeBranch, salon.branch);
  const isManager = getRoleConfig(user?.role).capabilities.canEditSalonSettings;

  const currentMonth = new Date().toISOString().slice(0, 7);
  const todayDate = new Date().toISOString().slice(0, 10);

  const [month, setMonth] = useState<string>(currentMonth);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Settle Payout Modal
  const [payoutStaff, setPayoutStaff] = useState<any>(null);
  const [bonusAmount, setBonusAmount] = useState<string>("0");
  const [deductionAmount, setDeductionAmount] = useState<string>("0");
  const [advanceAmount, setAdvanceAmount] = useState<string>("0");
  const [paidAmount, setPaidAmount] = useState<string>("0");
  const [paymentMethod, setPaymentMethod] = useState<string>("Bank Transfer");
  const [paymentReference, setPaymentReference] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [settling, setSettling] = useState<boolean>(false);

  // Attendance Modal
  const [attStaff, setAttStaff] = useState<any>(null);
  const [attDate, setAttDate] = useState<string>(todayDate);
  const [attStatus, setAttStatus] = useState<"present" | "half_day" | "absent" | "leave">("present");
  const [attHours, setAttHours] = useState<string>("8");
  const [attNotes, setAttNotes] = useState<string>("");
  const [savingAtt, setSavingAtt] = useState<boolean>(false);

  // Payslip View Modal
  const [payslipRow, setPayslipRow] = useState<any>(null);

  const loadPayroll = async () => {
    setLoading(true);
    try {
      const res = isManager
        ? await RuvexiApi.getPayrollSummary(month, effectiveBranchId)
        : await RuvexiApi.getMyPayrollSummary(month);
      setSummary(res);
    } catch (err: any) {
      showToast(err?.message || "Failed to load staff payroll roll", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayroll();
  }, [month, effectiveBranchId, isManager]);

  const rows: any[] = Array.isArray(summary?.staffPayroll) ? summary.staffPayroll : [];
  const totals = summary?.totals || {};

  const openSettleModal = (row: any) => {
    setPayoutStaff(row);
    setBonusAmount("0");
    setDeductionAmount("0");
    setAdvanceAmount("0");
    setPaidAmount(String(row.balanceDue ?? row.netPayable ?? 0));
    setPaymentMethod(row.payoutUpi ? "UPI" : "Bank Transfer");
    setPaymentReference("");
    setNotes(`Salary & Commission Settlement (${month})`);
  };

  const handleSettlePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutStaff) return;
    setSettling(true);
    try {
      await RuvexiApi.createPayrollPayout({
        staffId: payoutStaff.staffId,
        periodMonth: month,
        bonusAmount: Number(bonusAmount) || 0,
        deductionAmount: Number(deductionAmount) || 0,
        advanceAmount: Number(advanceAmount) || 0,
        paidAmount: Number(paidAmount) || 0,
        paymentMethod,
        paymentReference: paymentReference.trim(),
        notes: notes.trim(),
        status: "paid",
      });
      showToast(`Payroll payout recorded for ${payoutStaff.staffName}!`);
      setPayoutStaff(null);
      await loadPayroll();
    } catch (err: any) {
      showToast(err?.message || "Failed to settle payout", "error");
    } finally {
      setSettling(false);
    }
  };

  const handleSaveAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attStaff) return;
    setSavingAtt(true);
    try {
      await RuvexiApi.upsertPayrollAttendance({
        staffId: attStaff.staffId,
        workDate: attDate,
        status: attStatus,
        hoursWorked: Number(attHours) || 0,
        notes: attNotes.trim(),
      });
      showToast(`Attendance marked for ${attStaff.staffName} (${attDate}).`);
      setAttStaff(null);
      await loadPayroll();
    } catch (err: any) {
      showToast(err?.message || "Failed to update attendance muster roll", "error");
    } finally {
      setSavingAtt(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Month Picker */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div>
          <h2 className="font-serif font-bold text-[#36251D] text-lg flex items-center gap-2">
            <Banknote className="w-5 h-5 text-[#36251D]" />
            Staff Muster Roll, Salaries &amp; Commission Payroll
          </h2>
          <p className="text-xs text-[#756257] mt-0.5">
            Track daily attendance, fixed salary + commission splits, tips, deductions, and payout slips
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#756257]" />
          <input
            type="month"
            value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            className="px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-xs font-mono font-bold text-[#36251D]"
          />
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl p-4">
          <span className="text-[10px] font-mono uppercase text-[#9A8678] block">
            Month Staff Sales
          </span>
          <span className="text-xl font-mono font-bold text-[#36251D] mt-1 block">
            {formatCurrency(totals.totalSalesRevenue || 0)}
          </span>
        </div>
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl p-4">
          <span className="text-[10px] font-mono uppercase text-[#9A8678] block">
            Net Payroll Payable
          </span>
          <span className="text-xl font-mono font-bold text-[#36251D] mt-1 block">
            {formatCurrency(totals.totalNetPayable || 0)}
          </span>
        </div>
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl p-4">
          <span className="text-[10px] font-mono uppercase text-[#9A8678] block">
            Paid Out ({month})
          </span>
          <span className="text-xl font-mono font-bold text-[#526B55] mt-1 block">
            {formatCurrency(totals.totalPaid || 0)}
          </span>
        </div>
        <div className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-xl p-4">
          <span className="text-[10px] font-mono uppercase text-[#9A8678] block">
            Pending Balance Due
          </span>
          <span className="text-xl font-mono font-bold text-[#A97843] mt-1 block">
            {formatCurrency(totals.totalBalanceDue || 0)}
          </span>
        </div>
      </div>

      {/* Payroll Table */}
      <div className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl overflow-hidden shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#E8D8C4] text-[#756257] font-mono uppercase text-[10px] tracking-wider border-b border-[#D9C8B3]">
              <tr>
                <th className="py-3.5 px-4">Staff &amp; Role</th>
                <th className="py-3.5 px-4">Muster Roll</th>
                <th className="py-3.5 px-4 text-right">Base Salary</th>
                <th className="py-3.5 px-4 text-right">Sales &amp; Comm</th>
                <th className="py-3.5 px-4 text-right">Tips</th>
                <th className="py-3.5 px-4 text-right">Net Payable</th>
                <th className="py-3.5 px-4 text-right">Paid / Due</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9C8B3]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[#756257]">
                    Calculating payroll &amp; muster roll...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[#756257]">
                    No staff records in this branch for {month}.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.staffId} className="hover:bg-[#E8D8C4]/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#36251D]">{row.staffName}</div>
                      <div className="text-[10px] text-[#756257] flex items-center gap-1.5 mt-0.5">
                        <span>{row.role}</span>
                        {row.systemRole && (
                          <span className="px-1.5 py-0.5 rounded bg-[#E8D8C4] border border-[#D9C8B3] font-mono text-[9px] text-[#36251D]">
                            {row.systemRole}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <div className="text-[#36251D] font-bold">
                        {row.effectiveWorkDays} days
                      </div>
                      <div className="text-[10px] text-[#756257]">
                        P:{row.daysPresent} H:{row.halfDays} L:{row.leaves} A:{row.absents}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono">
                      <div className="font-bold text-[#36251D]">
                        {formatCurrency(row.baseSalaryEarned)}
                      </div>
                      <div className="text-[10px] text-[#9A8678]">{row.salaryType}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono">
                      <div className="font-bold text-[#526B55]">
                        +{formatCurrency(row.commissionEarned)}
                      </div>
                      <div className="text-[10px] text-[#756257]">
                        {row.commissionRate}% of {formatCurrency(row.salesRevenue)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-[#A97843]">
                      {formatCurrency(row.tipsEarned)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-extrabold text-[#36251D]">
                      {formatCurrency(row.netPayable)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono">
                      <div className="text-[#526B55] font-bold">
                        Paid: {formatCurrency(row.paidAmount)}
                      </div>
                      <div
                        className={`text-[10px] font-bold ${
                          row.balanceDue > 0 ? "text-[#A97843]" : "text-[#9A8678]"
                        }`}
                      >
                        Due: {formatCurrency(row.balanceDue)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-center gap-1.5">
                        {isManager && (
                          <button
                            type="button"
                            onClick={() => {
                              setAttStaff(row);
                              setAttDate(todayDate);
                              setAttStatus("present");
                              setAttHours("8");
                              setAttNotes("");
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#E8D8C4] hover:bg-[#D9C8B3] text-[#36251D] font-bold text-[11px] cursor-pointer"
                            title="Mark Attendance"
                          >
                            <ClipboardCheck className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPayslipRow(row)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FFFDF9] border border-[#D9C8B3] hover:bg-[#E8D8C4] text-[#36251D] font-bold text-[11px] cursor-pointer"
                          title="View / Print Payslip"
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </button>
                        {isManager && (
                          <button
                            type="button"
                            onClick={() => openSettleModal(row)}
                            className="px-3 py-1.5 rounded-lg bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold text-[11px] cursor-pointer"
                          >
                            {row.balanceDue > 0 ? "Pay Due" : "Bonus/Pay"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Attendance Modal */}
      {attStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveAttendance}
            className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl shadow-2xl p-5 w-full max-w-sm space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#D9C8B3] pb-2.5">
              <h3 className="font-serif font-bold text-[#36251D] text-base">
                Muster Roll: {attStaff.staffName}
              </h3>
              <button
                type="button"
                onClick={() => setAttStaff(null)}
                className="text-[#756257] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">Date</label>
              <input
                type="date"
                value={attDate}
                onChange={(e) => setAttDate(e.target.value)}
                className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-mono text-[#36251D]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                  Status
                </label>
                <select
                  value={attStatus}
                  onChange={(e) => setAttStatus(e.target.value as any)}
                  className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-bold text-[#36251D]"
                >
                  <option value="present">Present</option>
                  <option value="half_day">Half Day</option>
                  <option value="leave">Leave</option>
                  <option value="absent">Absent</option>
                </select>
              </div>
              <div>
                <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                  Hours Worked
                </label>
                <input
                  type="number"
                  min={0}
                  max={24}
                  step="0.5"
                  value={attHours}
                  onChange={(e) => setAttHours(e.target.value)}
                  className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-mono font-bold text-[#36251D]"
                />
              </div>
            </div>
            <div>
              <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">Notes</label>
              <input
                type="text"
                value={attNotes}
                onChange={(e) => setAttNotes(e.target.value)}
                placeholder="Optional note"
                className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D]"
              />
            </div>
            <button
              type="submit"
              disabled={savingAtt}
              className="w-full py-2.5 bg-[#36251D] text-[#F2E7D5] font-bold rounded-xl cursor-pointer"
            >
              {savingAtt ? "Saving..." : "Save Attendance"}
            </button>
          </form>
        </div>
      )}

      {/* Settle Payout Modal */}
      {payoutStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSettlePayout}
            className="bg-[#FBF8F2] border border-[#D9C8B3] rounded-2xl shadow-2xl p-5 w-full max-w-md space-y-3.5 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#D9C8B3] pb-2.5">
              <div>
                <h3 className="font-serif font-bold text-[#36251D] text-base">
                  Settle Payout — {payoutStaff.staffName}
                </h3>
                <p className="text-[11px] font-mono text-[#756257]">
                  Period: {month} • Balance Due: {formatCurrency(payoutStaff.balanceDue)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayoutStaff(null)}
                className="text-[#756257] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                  Bonus (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={bonusAmount}
                  onChange={(e) => {
                    const next = e.target.value;
                    setBonusAmount(next);
                    const due = Math.max(0, Number(payoutStaff.balanceDue || 0) + (Number(next) || 0) - (Number(deductionAmount) || 0) - (Number(advanceAmount) || 0));
                    setPaidAmount(String(Math.round(due * 100) / 100));
                  }}
                  className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-mono font-bold text-[#36251D]"
                />
              </div>
              <div>
                <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                  Deduction (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={deductionAmount}
                  onChange={(e) => {
                    const next = e.target.value;
                    setDeductionAmount(next);
                    const due = Math.max(0, Number(payoutStaff.balanceDue || 0) + (Number(bonusAmount) || 0) - (Number(next) || 0) - (Number(advanceAmount) || 0));
                    setPaidAmount(String(Math.round(due * 100) / 100));
                  }}
                  className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-mono font-bold text-[#36251D]"
                />
              </div>
              <div>
                <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                  Advance (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={advanceAmount}
                  onChange={(e) => {
                    const next = e.target.value;
                    setAdvanceAmount(next);
                    const due = Math.max(0, Number(payoutStaff.balanceDue || 0) + (Number(bonusAmount) || 0) - (Number(deductionAmount) || 0) - (Number(next) || 0));
                    setPaidAmount(String(Math.round(due * 100) / 100));
                  }}
                  className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-mono font-bold text-[#36251D]"
                />
              </div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-[#E8D8C4]/70 border border-[#D9C8B3] flex items-center justify-between text-[11px] font-mono">
              <span className="text-[#756257]">Net After Adjustments:</span>
              <span className="font-extrabold text-[#36251D]">
                {formatCurrency(
                  Math.max(0, Number(payoutStaff.balanceDue || 0) + (Number(bonusAmount) || 0) - (Number(deductionAmount) || 0) - (Number(advanceAmount) || 0))
                )}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                  Amount Paying Now (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-mono font-extrabold text-[#36251D]"
                />
              </div>
              <div>
                <label className="font-mono text-[10px] uppercase text-[#756257] block mb-1">
                  Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-bold text-[#36251D]"
                >
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>
            </div>

            <input
              type="text"
              placeholder="UTR / Reference # (Optional)"
              value={paymentReference}
              onChange={(e) => setPaymentReference(e.target.value)}
              className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl font-mono text-[#36251D]"
            />
            <input
              type="text"
              placeholder="Payout Note"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 bg-[#E8D8C4] border border-[#D9C8B3] rounded-xl text-[#36251D]"
            />

            <button
              type="submit"
              disabled={settling}
              className="w-full py-2.5 bg-[#36251D] hover:bg-[#241710] text-[#F2E7D5] font-bold rounded-xl cursor-pointer disabled:opacity-50"
            >
              {settling ? "Processing Payout..." : "Confirm Payout & Log Expense"}
            </button>
          </form>
        </div>
      )}

      {/* Printable Payslip Modal */}
      {payslipRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <style jsx global>{`
            @media print {
              body * { visibility: hidden !important; }
              #printable-payslip-content, #printable-payslip-content * { visibility: visible !important; }
              #printable-payslip-content {
                position: absolute !important; left: 0 !important; top: 0 !important;
                width: 100% !important; max-width: 100% !important; margin: 0 !important;
                box-shadow: none !important; border: none !important;
              }
              .no-print-payslip { display: none !important; }
            }
          `}</style>
          <div id="printable-payslip-content" className="bg-[#FFFDF9] border border-[#D9C8B3] rounded-2xl shadow-2xl p-6 w-full max-w-md space-y-4 text-xs text-[#36251D]">
            <div className="flex items-start justify-between border-b border-[#D9C8B3] pb-3">
              <div>
                <h3 className="font-serif font-bold text-lg">{salon.name} — Payslip</h3>
                <p className="font-mono text-[11px] text-[#756257]">
                  Pay Period: {month} • Employee: {payslipRow.staffName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayslipRow(null)}
                className="text-[#756257] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 font-mono">
              <div className="flex justify-between">
                <span className="text-[#756257]">Designation / System Role:</span>
                <span className="font-bold">
                  {payslipRow.role} ({payslipRow.systemRole || "STAFF"})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#756257]">Days Worked (P/H/L/A):</span>
                <span>
                  {payslipRow.effectiveWorkDays} ({payslipRow.daysPresent}/{payslipRow.halfDays}/
                  {payslipRow.leaves || 0}/{payslipRow.absents})
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#D9C8B3]">
                <span>Base Salary Earned:</span>
                <span className="font-bold">{formatCurrency(payslipRow.baseSalaryEarned)}</span>
              </div>
              <div className="flex justify-between">
                <span>Commission ({payslipRow.commissionRate}% of {formatCurrency(payslipRow.salesRevenue)}):</span>
                <span className="font-bold text-[#526B55]">
                  +{formatCurrency(payslipRow.commissionEarned)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Customer Tips:</span>
                <span className="font-bold text-[#A97843]">
                  +{formatCurrency(payslipRow.tipsEarned)}
                </span>
              </div>
              {payslipRow.bonusTotal > 0 && (
                <div className="flex justify-between">
                  <span>Bonus:</span>
                  <span className="font-bold text-[#526B55]">
                    +{formatCurrency(payslipRow.bonusTotal)}
                  </span>
                </div>
              )}
              {(payslipRow.deductionTotal > 0 || payslipRow.advanceTotal > 0) && (
                <div className="flex justify-between text-rose-600">
                  <span>Deductions &amp; Advances:</span>
                  <span>
                    -{formatCurrency((payslipRow.deductionTotal || 0) + (payslipRow.advanceTotal || 0))}
                  </span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t-2 border-[#36251D] text-sm font-extrabold">
                <span>Net Payable:</span>
                <span>{formatCurrency(payslipRow.netPayable)}</span>
              </div>
              <div className="flex justify-between text-[#526B55] font-bold">
                <span>Total Disbursed:</span>
                <span>{formatCurrency(payslipRow.paidAmount)}</span>
              </div>
              <div className="flex justify-between text-[#A97843] font-bold">
                <span>Balance Due:</span>
                <span>{formatCurrency(payslipRow.balanceDue)}</span>
              </div>
            </div>

            <div className="flex gap-2 pt-2 no-print-payslip">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-xl bg-[#36251D] text-[#F2E7D5] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" /> Print Payslip
              </button>
              <button
                type="button"
                onClick={() => setPayslipRow(null)}
                className="px-4 py-2.5 rounded-xl bg-[#E8D8C4] text-[#36251D] font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
