export interface BookedSlotEntry {
  staffId?: string;
  staffName?: string;
  branchId?: string;
  startTime?: string;
  endTime?: string;
}

export function toLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseTimeToMinutes(raw: string): number {
  const match = String(raw || "")
    .trim()
    .toUpperCase()
    .match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/);
  if (!match) return 11 * 60;
  let hours = parseInt(match[1], 10);
  const mins = match[2] ? parseInt(match[2], 10) : 0;
  const meridiem = match[3];
  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return hours * 60 + mins;
}

export function parseTimingWindow(
  timing?: string | null
): { openMinutes: number; closeMinutes: number } | null {
  const clean = String(timing || "").trim();
  if (!clean) return null;
  if (/24\s*h|always\s*open/i.test(clean)) return null;
  const parts = clean.split(/\s*(?:-|–|—|to)\s*/i);
  if (parts.length !== 2) return null;

  const timePattern = /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i;
  const left = parts[0].trim().match(timePattern);
  const right = parts[1].trim().match(timePattern);
  if (!left || !right) return null;
  // Require either a colon or AM/PM on both endpoints to avoid false matches
  if ((!left[2] && !left[3]) || (!right[2] && !right[3])) return null;

  const openMinutes = parseTimeToMinutes(parts[0]);
  const closeMinutes = parseTimeToMinutes(parts[1]);
  if (closeMinutes <= openMinutes) return null;
  return { openMinutes, closeMinutes };
}

export interface SlotAvailabilityResult {
  disabled: boolean;
  reason?: "past" | "outside_hours" | "booked";
}

export function evaluateBookingSlotAvailability(params: {
  slotLabel: string;
  selectedDateIso: string;
  todayIso: string;
  nowMinutes: number;
  durationMinutes: number;
  bookedSlots: BookedSlotEntry[];
  chairLimit: number;
  selectedStaffId: string;
  staff: Array<{ id: string; name?: string }>;
  salonTiming?: string | null;
}): SlotAvailabilityResult {
  const {
    slotLabel,
    selectedDateIso,
    todayIso,
    nowMinutes,
    durationMinutes,
    bookedSlots,
    chairLimit,
    selectedStaffId,
    staff,
    salonTiming,
  } = params;

  const slotStart = parseTimeToMinutes(slotLabel);
  const slotEnd = slotStart + Math.max(15, durationMinutes || 45);

  if (selectedDateIso && todayIso && selectedDateIso === todayIso && slotStart <= nowMinutes + 15) {
    return { disabled: true, reason: "past" };
  }

  const window = parseTimingWindow(salonTiming);
  if (window && (slotStart < window.openMinutes || slotEnd > window.closeMinutes)) {
    return { disabled: true, reason: "outside_hours" };
  }

  if (bookedSlots.length > 0) {
    const overlapping = bookedSlots.filter((b) => {
      const bStart = parseTimeToMinutes(b.startTime || "11:00");
      const bEnd = parseTimeToMinutes(b.endTime || "11:45");
      return slotStart < bEnd && slotEnd > bStart;
    });
    if (overlapping.length >= Math.max(1, chairLimit || 6)) {
      return { disabled: true, reason: "booked" };
    }
    if (selectedStaffId !== "any") {
      if (overlapping.some((b) => b.staffId && b.staffId === selectedStaffId)) {
        return { disabled: true, reason: "booked" };
      }
    } else if (staff.length > 0) {
      const allBusy = staff.every((st) =>
        overlapping.some(
          (b) => (b.staffId && b.staffId === st.id) || (b.staffName && b.staffName === st.name)
        )
      );
      if (allBusy) {
        return { disabled: true, reason: "booked" };
      }
    }
  }

  return { disabled: false };
}
