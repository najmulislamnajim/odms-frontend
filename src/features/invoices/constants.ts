import type { InvoiceStatusFilter } from "./types"

export const PAGE_SIZES = [25, 50, 100, 200] as const
export const DEFAULT_PAGE_SIZE = 50

/** How many invoices an opened customer or gate pass shows under its row. */
export const GROUP_INVOICE_LIMIT = 200

/** The three ways to look at the same filtered invoices, kept in the URL as ?view=. */
export const VIEWS = ["invoices", "customers", "gate-passes"] as const
export type InvoiceView = (typeof VIEWS)[number]

export function parseView(value: string): InvoiceView {
  return VIEWS.find((view) => view === value) ?? "invoices"
}

/** Columns each view can sort by (the API's sort_by values), and its default sort. */
export const SORTS: Record<InvoiceView, { keys: readonly string[]; default: { by: string; order: "asc" | "desc" } }> = {
  invoices: { keys: ["date", "invoice_no", "customer", "value", "due"], default: { by: "date", order: "desc" } },
  customers: { keys: ["customer", "invoice_count", "value", "due"], default: { by: "customer", order: "asc" } },
  "gate-passes": { keys: ["date", "gate_pass_no", "invoice_count", "value"], default: { by: "date", order: "desc" } },
}

/** The "Show" filter. One at a time; sent as ?status=. */
export const STATUS_OPTIONS: readonly { value: InvoiceStatusFilter; label: string }[] = [
  { value: "delivery_pending", label: "Delivery pending" },
  { value: "delivered", label: "Delivered" },
  { value: "collection_pending", label: "Collection pending" },
  { value: "overdue", label: "Overdue (earlier days)" },
  { value: "collected", label: "Collected" },
  { value: "returned", label: "Has return" },
]

/** The API allows at most this many days in one date range. */
export const MAX_RANGE_DAYS = 31

/** "12345.5" -> "৳12,345.50" (Indian digit grouping, as in BDT). Money comes from the API as Decimal strings. */
const moneyFormat = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export function formatTaka(value: string | number | null | undefined): string {
  return `৳${moneyFormat.format(Number(value ?? 0))}`
}

/** A money value as a number, for "is anything due?" checks. */
export function amount(value: string | number | null | undefined): number {
  return Number(value ?? 0)
}

export function formatCount(value: number): string {
  return value.toLocaleString("en-IN")
}
