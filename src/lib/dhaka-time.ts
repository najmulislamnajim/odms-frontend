// Every date and time the panel shows is Bangladesh time, whatever the computer's own zone is.
const TIME_ZONE = "Asia/Dhaka"

const isoDateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
})

const dayMonthFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
})

const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
})

/** Today's date in Bangladesh as "YYYY-MM-DD" (the format the API and <input type="date"> use). */
export function dhakaToday(): string {
  return isoDateFormat.format(new Date())
}

/** "2026-12-20" -> "20 Dec 2026". The date is read as a calendar day, not a moment. */
export function formatDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "—"
  // Noon UTC is the same calendar day in Dhaka (UTC+6), so the day never shifts.
  return dateFormat.format(new Date(`${isoDate}T12:00:00Z`))
}

/** Server timestamp -> "20 Dec, 3:05:09 PM" in Bangladesh time. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—"
  const date = new Date(iso)
  return `${dayMonthFormat.format(date)}, ${timeFormat.format(date)}`
}

/** Server timestamp -> "20 Dec 2026", the day it was in Bangladesh. */
export function formatDay(iso: string | null | undefined): string {
  if (!iso) return "—"
  return dateFormat.format(new Date(iso))
}

/** Server timestamp -> "3:05:09 PM" in Bangladesh time. */
export function formatTime(iso: string | null | undefined): string {
  if (!iso) return "—"
  return timeFormat.format(new Date(iso))
}

/** Time between two timestamps as "45s", "3m 20s" or "1h 5m". Uses now when `end` is empty. */
export function formatDuration(start: string | null | undefined, end?: string | null): string {
  if (!start) return "—"
  const ms = (end ? new Date(end).getTime() : Date.now()) - new Date(start).getTime()
  const seconds = Math.max(0, Math.round(ms / 1000))
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

/** Whole days from one "YYYY-MM-DD" to another (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)
}
