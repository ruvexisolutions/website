export interface StaffCreditTarget {
  id: string;
  name?: string;
  commissionRate?: number;
}

export interface StaffCreditItemInput {
  id?: string;
  name?: string;
  type?: string;
  price?: number;
  unitPrice?: number;
  total?: number;
  quantity?: number;
  qty?: number;
  staffId?: string;
  staffName?: string;
  staffList?: Array<{ staffId?: string; staffName?: string }>;
}

export interface StaffAttributionEntry {
  revenue: number;
  servicesCount: number;
}

/**
 * Computes net per-staff revenue and serviced item counts from an invoice's line items,
 * distributing discounted/net totals proportionally and handling multi-stylist `staffList` splits.
 */
export function computePerStaffInvoiceCredits(
  staffList: StaffCreditTarget[],
  items: StaffCreditItemInput[],
  opts: {
    subtotal?: number;
    grandTotal?: number;
    fallbackStaffId?: string;
    fallbackStaffName?: string;
  } = {}
): Map<string, StaffAttributionEntry> {
  const result = new Map<string, StaffAttributionEntry>();
  if (!Array.isArray(items) || items.length === 0 || !Array.isArray(staffList) || staffList.length === 0) {
    return result;
  }

  const byId = new Map<string, string>();
  const byLowerName = new Map<string, string>();
  for (const st of staffList) {
    if (st.id) byId.set(String(st.id).trim(), st.id);
    if (st.name) byLowerName.set(String(st.name).trim().toLowerCase(), st.id);
  }

  const resolveStaffId = (sid?: string, sname?: string): string | null => {
    const cleanId = String(sid || "").trim();
    if (cleanId && byId.has(cleanId)) return byId.get(cleanId)!;
    const cleanName = String(sname || "").trim().toLowerCase();
    if (cleanName && byLowerName.has(cleanName)) return byLowerName.get(cleanName)!;
    return null;
  };

  const itemTotals = items.map((item) => {
    const qty = Number(item?.quantity ?? item?.qty ?? 1) || 1;
    const unit = Number(item?.unitPrice ?? item?.price ?? 0) || 0;
    return item?.total !== undefined && item?.total !== null ? Number(item.total) || 0 : unit * qty;
  });

  const computedSubtotal = itemTotals.reduce((sum, val) => sum + val, 0);
  const baseSubtotal = Number(opts.subtotal ?? computedSubtotal) || computedSubtotal;
  const grandTotal = Number(opts.grandTotal ?? baseSubtotal);
  const netScale = baseSubtotal > 0 && grandTotal >= 0 ? grandTotal / baseSubtotal : 1;

  const credit = (resolvedId: string, revenueDelta: number, serviceCountDelta: number) => {
    const existing = result.get(resolvedId) || { revenue: 0, servicesCount: 0 };
    result.set(resolvedId, {
      revenue: Math.round((existing.revenue + revenueDelta) * 100) / 100,
      servicesCount: existing.servicesCount + serviceCountDelta,
    });
  };

  items.forEach((item, idx) => {
    const qty = Number(item?.quantity ?? item?.qty ?? 1) || 1;
    const lineRev = itemTotals[idx] * netScale;
    const isService = String(item?.type || "service").toLowerCase() === "service";
    const serviceDelta = isService ? qty : 0;

    if (Array.isArray(item?.staffList) && item.staffList.length > 0) {
      const shareRev = lineRev / item.staffList.length;
      const seenInItem = new Set<string>();
      for (const entry of item.staffList) {
        const sid = resolveStaffId(entry?.staffId, entry?.staffName);
        if (sid && !seenInItem.has(sid)) {
          seenInItem.add(sid);
          credit(sid, shareRev, serviceDelta);
        }
      }
      return;
    }

    const hasItemStaff = Boolean(
      String(item?.staffId || "").trim() || String(item?.staffName || "").trim()
    );
    const sid = hasItemStaff
      ? resolveStaffId(item?.staffId, item?.staffName)
      : resolveStaffId(opts.fallbackStaffId, opts.fallbackStaffName);
    if (sid) {
      credit(sid, lineRev, serviceDelta);
    }
  });

  return result;
}
