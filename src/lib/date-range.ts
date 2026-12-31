import { formatDate } from "@/lib/dhaka-time"

/** A day range as "YYYY-MM-DD" strings, the format the API uses. One day = from and to are the same. */
export interface IsoRange {
  from: string
  to: string
}

// The calendar works with local Date objects; we keep the dates as plain calendar days.
export function toDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d)
}

export function toIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** "2026-12-31" moved by some days ("-1" = the day before). */
export function shiftDay(iso: string, days: number): string {
  const date = toDate(iso)
  date.setDate(date.getDate() + days)
  return toIso(date)
}

/** Quick picks, worked out from today in Bangladesh. */
export function presets(today: string): { label: string; range: IsoRange }[] {
  const firstOfMonth = `${today.slice(0, 8)}01`
  const lastMonthEnd = shiftDay(firstOfMonth, -1)
  return [
    { label: "Today", range: { from: today, to: today } },
    { label: "Yesterday", range: { from: shiftDay(today, -1), to: shiftDay(today, -1) } },
    { label: "Last 7 days", range: { from: shiftDay(today, -6), to: today } },
    { label: "Last 30 days", range: { from: shiftDay(today, -29), to: today } },
    { label: "This month", range: { from: firstOfMonth, to: today } },
    { label: "Last month", range: { from: `${lastMonthEnd.slice(0, 8)}01`, to: lastMonthEnd } },
  ]
}

/** "31 Dec 2026", or "1 Dec 2026 – 31 Dec 2026" for a range. */
export function formatRange({ from, to }: IsoRange): string {
  return from === to ? formatDate(from) : `${formatDate(from)} – ${formatDate(to)}`
}

