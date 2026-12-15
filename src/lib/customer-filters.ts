/** Helpers for excluding salon staff and team user identities from Customer lists. */

export function normalizeContactPhone(phone?: string | null): string {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length >= 10) return digits.slice(-10);
  if (digits.length >= 7) return digits;
  return "";
}

export function normalizeContactEmail(email?: string | null): string {
  const val = String(email || "").trim().toLowerCase();
  return val.includes("@") ? val : "";
}

export function normalizeContactName(name?: string | null): string {
  return String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
}

export interface TeamContactLike {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
}

export interface CustomerContactLike extends TeamContactLike {
  notes?: string | null;
}

export function filterOutStaffCustomers<T extends CustomerContactLike>(
  customers: T[],
  staffList: TeamContactLike[],
  currentUser?: TeamContactLike | null
): T[] {
  if (!customers.length) return customers;
  const members: TeamContactLike[] = [...staffList];
  if (currentUser && (currentUser.name || currentUser.phone || currentUser.email)) {
    members.push(currentUser);
  }
  if (!members.length) return customers;

  const teamPhones = new Set<string>();
  const teamEmails = new Set<string>();
  const membersByName = new Map<string, Array<{ phone: string; email: string }>>();

  for (const m of members) {
    const mPhone = normalizeContactPhone(m.phone);
    const mEmail = normalizeContactEmail(m.email);
    const mName = normalizeContactName(m.name);
    if (mPhone) teamPhones.add(mPhone);
    if (mEmail) teamEmails.add(mEmail);
    if (mName) {
      const list = membersByName.get(mName) || [];
      list.push({ phone: mPhone, email: mEmail });
      membersByName.set(mName, list);
    }
  }

  return customers.filter((c) => {
    const cPhone = normalizeContactPhone(c.phone);
    const cEmail = normalizeContactEmail(c.email);
    const cName = normalizeContactName(c.name);

    if (cPhone && teamPhones.has(cPhone)) return false;
    if (cEmail && teamEmails.has(cEmail)) return false;
    if (!cName || !membersByName.has(cName)) return true;

    if (!cPhone && !cEmail) return false;

    const isAutoCheckout = String(c.notes || "").toLowerCase().includes("auto-registered during checkout");
    const matchedMembers = membersByName.get(cName) || [];
    for (const m of matchedMembers) {
      const phoneConflict = Boolean(cPhone && m.phone && cPhone !== m.phone);
      const emailConflict = Boolean(cEmail && m.email && cEmail !== m.email);
      if (phoneConflict || emailConflict) continue;
      if ((!m.phone && !m.email) || isAutoCheckout || cName.includes(" ")) {
        return false;
      }
    }
    return true;
  });
}
