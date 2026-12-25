export function formatInr(amount: number | string | null | undefined): string {
  const num = typeof amount === "number" ? amount : Number(amount ?? 0);
  if (!Number.isFinite(num)) return "₹0";
  return `₹${num.toLocaleString("en-IN")}`;
}

export function formatDate(
  value: string | number | Date | null | undefined,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" },
  locale = "en-IN",
): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(locale, options);
}

export function formatTime(
  value: string | number | Date | null | undefined,
  fallback = "Recently",
): string {
  if (!value) return fallback;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export function formatRelativeTime(value: string | number | Date | null | undefined): string {
  if (!value) return "Just now";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "Just now";
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return formatDate(d);
}

export const BOOKING_STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  acknowledged: "Acknowledged",
  confirmed: "Accepted",
  "in-progress": "In Stitching",
  delayed: "Delayed",
  hold: "Changes Requested",
  completed: "Completed",
  handed_over: "Handed Over",
  cancelled: "Cancelled",
};

export const BOOKING_STATUS_TINT: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  acknowledged: "bg-sky-100 text-sky-800 border-sky-200",
  confirmed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  accepted: "bg-emerald-100 text-emerald-800 border-emerald-200",
  "in-progress": "bg-indigo-100 text-indigo-800 border-indigo-200",
  "in stitching": "bg-indigo-100 text-indigo-800 border-indigo-200",
  delayed: "bg-orange-100 text-orange-800 border-orange-200",
  hold: "bg-orange-100 text-orange-800 border-orange-200",
  "changes requested": "bg-blue-100 text-blue-700 border-blue-200",
  completed: "bg-green-100 text-green-800 border-green-200",
  handed_over: "bg-emerald-100 text-emerald-900 border-emerald-300",
  "handed over": "bg-emerald-100 text-emerald-900 border-emerald-300",
  cancelled: "bg-rose-100 text-rose-700 border-rose-200",
  rejected: "bg-rose-100 text-rose-700 border-rose-200",
  approved: "bg-emerald-100 text-emerald-800 border-emerald-200",
  verified: "bg-emerald-100 text-emerald-800 border-emerald-200",
  flagged: "bg-rose-100 text-rose-700 border-rose-200",
  paid: "bg-emerald-100 text-emerald-800 border-emerald-200",
  failed: "bg-rose-100 text-rose-700 border-rose-200",
};

export const PRIORITY_TINT: Record<string, string> = {
  normal: "bg-secondary text-secondary-foreground",
  high: "bg-amber-100 text-amber-800",
  vip: "bg-gradient-gold text-navy-deep",
};

export function normalizeBookingStatus(status?: string | null): string {
  if (!status) return "pending";
  return status.trim().toLowerCase();
}

export function getBookingStatusLabel(status?: string | null): string {
  const key = normalizeBookingStatus(status);
  return BOOKING_STATUS_LABEL[key] ?? key.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getBookingStatusTint(status?: string | null): string {
  const key = normalizeBookingStatus(status);
  return BOOKING_STATUS_TINT[key] ?? "bg-secondary text-secondary-foreground";
}
