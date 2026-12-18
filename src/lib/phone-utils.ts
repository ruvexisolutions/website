export const PLACEHOLDER_CUSTOMER_NAMES = new Set([
  "",
  "walk-in guest",
  "walk-in customer",
  "walkin",
  "guest",
  "anonymous",
  "walk-in",
  "valued guest",
  "valued client",
  "new client",
  "salon guest",
  "block",
  "blocked",
  "break",
  "time block",
]);

export function normalizePhoneDigits(phone: string | null | undefined): string {
  return String(phone || "").replace(/\D/g, "");
}

export function phoneMatchKey(phone: string | null | undefined): string {
  const digits = normalizePhoneDigits(phone);
  if (digits.length >= 10) return digits.slice(-10);
  if (digits.length >= 7) return digits;
  return "";
}

export function isPlaceholderCustomerName(name: string | null | undefined): boolean {
  const clean = String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
  return PLACEHOLDER_CUSTOMER_NAMES.has(clean);
}

export function findCustomerByPhone<T extends { phone?: string | null }>(
  customers: T[],
  phone: string | null | undefined
): T | undefined {
  const target = phoneMatchKey(phone);
  if (!target) return undefined;
  return customers.find((c) => phoneMatchKey(c?.phone) === target);
}

export function upsertCustomerList<
  T extends {
    id: string;
    name: string;
    phone: string;
    branchId?: string;
    email?: string;
    notes?: string;
    preferredStaff?: string;
    lastService?: string;
    lastVisitDate?: string;
  }
>(
  existing: T[],
  candidate: T,
  options?: { replaceId?: string; preferCandidateValues?: boolean }
): { list: T[]; matched: T; created: boolean } {
  const key = phoneMatchKey(candidate.phone);
  const replaceId = options?.replaceId;
  const preferCandidate = Boolean(options?.preferCandidateValues);

  let primaryIdx = -1;
  if (replaceId) {
    primaryIdx = existing.findIndex((c) => c.id === replaceId);
  }
  if (primaryIdx < 0 && candidate.id) {
    primaryIdx = existing.findIndex((c) => c.id === candidate.id);
  }
  if (primaryIdx < 0 && key) {
    primaryIdx = existing.findIndex((c) => phoneMatchKey(c.phone) === key);
  }

  if (primaryIdx >= 0) {
    const prev = existing[primaryIdx];
    const merged: T = preferCandidate
      ? {
          ...prev,
          ...candidate,
          name:
            !isPlaceholderCustomerName(candidate.name)
              ? candidate.name
              : prev.name,
          phone: candidate.phone || prev.phone,
          branchId: candidate.branchId || prev.branchId,
          email: candidate.email || prev.email,
          notes: candidate.notes || prev.notes,
          preferredStaff: candidate.preferredStaff || prev.preferredStaff,
          lastService: candidate.lastService || prev.lastService,
          lastVisitDate: candidate.lastVisitDate || prev.lastVisitDate,
        }
      : {
          ...prev,
          name:
            isPlaceholderCustomerName(prev.name) &&
            !isPlaceholderCustomerName(candidate.name)
              ? candidate.name
              : prev.name,
          phone: prev.phone || candidate.phone,
          branchId: prev.branchId || candidate.branchId,
          email: prev.email || candidate.email,
          notes: prev.notes || candidate.notes,
          preferredStaff: prev.preferredStaff || candidate.preferredStaff,
          lastService: prev.lastService || candidate.lastService,
          lastVisitDate: candidate.lastVisitDate || prev.lastVisitDate,
        };

    // Collapse any duplicate row matching either candidate.id or canonical phone key
    const deduplicated: T[] = [];
    for (let i = 0; i < existing.length; i += 1) {
      if (i === primaryIdx) {
        deduplicated.push(merged);
        continue;
      }
      const row = existing[i];
      if (candidate.id && row.id === candidate.id) continue;
      if (replaceId && row.id === replaceId) continue;
      if (key && phoneMatchKey(row.phone) === key) continue;
      deduplicated.push(row);
    }
    return { list: deduplicated, matched: merged, created: false };
  }

  return {
    list: [candidate, ...existing],
    matched: candidate,
    created: true,
  };
}
