import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
  }).format(new Date(date));
}

export function formatTime(time: string | Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeStyle: "short",
  }).format(new Date(time));
}

export function getCustomerAvatarSrc(gender?: string): string {
  const g = (gender || "").trim().toLowerCase();
  if (g === "male" || g === "m" || g === "man" || g === "boy") {
    return "/images/avatars/customer-male.jpg";
  }
  return "/images/avatars/customer-female.jpg";
}

/**
 * Parses backend ISO timestamps, treating timezone-naive strings as UTC.
 */
export function parseBackendDate(raw?: string | Date | null): Date | null {
  if (!raw) return null;
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : raw;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  const normalized =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(trimmed) && !/[zZ]$|[+-]\d{2}:?\d{2}$/.test(trimmed)
      ? `${trimmed}Z`
      : trimmed;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Checks whether an invoice timestamp/display date falls on the current local calendar day.
 */
export function isSameLocalCalendarDay(raw?: string | Date | null, refDate: Date = new Date()): boolean {
  if (!raw) return false;
  if (typeof raw === "string" && raw.trim().toLowerCase().includes("today")) {
    return true;
  }
  const parsed = parseBackendDate(raw);
  if (!parsed) return false;
  return (
    parsed.getFullYear() === refDate.getFullYear() &&
    parsed.getMonth() === refDate.getMonth() &&
    parsed.getDate() === refDate.getDate()
  );
}
