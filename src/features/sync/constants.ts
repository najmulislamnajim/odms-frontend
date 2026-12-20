import type { SkipReason, SyncDayStatus } from "./types"

/** Steps of a full sync in run order (backend SYNC_STEPS in sync_runner.py). */
export const SYNC_STEPS = ["material", "customer", "sales", "delivery_info", "transform"] as const

const STEP_INFO: Record<string, { label: string; description: string }> = {
  material: { label: "Materials", description: "Product list from SAP" },
  customer: { label: "Customers", description: "Customers and their routes" },
  sales: { label: "Sales", description: "Invoice lines (billing documents)" },
  delivery_info: { label: "Delivery info", description: "Which DA and vehicle carry each invoice" },
  transform: { label: "Build invoices", description: "Turns SAP copies into the app's invoices" },
}

export function stepLabel(step: string): string {
  return STEP_INFO[step]?.label ?? step.replace(/_/g, " ")
}

export function stepDescription(step: string): string {
  return STEP_INFO[step]?.description ?? ""
}

export const SKIP_REASONS: Record<SkipReason, string> = {
  customer_missing: "Customer missing",
  da_missing: "DA missing",
}

export function skipReasonLabel(reason: string): string {
  return SKIP_REASONS[reason as SkipReason] ?? reason.replace(/_/g, " ")
}

/** Customer reject reasons come from the customer sync; show them as words. */
export function rejectReasonLabel(reason: string): string {
  const text = reason.replace(/_/g, " ")
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export const STATUS_LABELS: Record<SyncDayStatus, string> = {
  not_run: "Not run",
  running: "Running",
  success: "Success",
  partial: "Partial",
  failed: "Failed",
}

/** The list APIs refuse a longer date range (backend MAX_RANGE_DAYS). */
export const MAX_RANGE_DAYS = 92

export const PAGE_SIZES = [25, 50, 100, 200] as const
export const DEFAULT_PAGE_SIZE = 50
