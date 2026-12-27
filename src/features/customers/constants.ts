import type { CustomerFilters, CustomerSortBy } from "./types"

export const PAGE_SIZES = [25, 50, 100, 200] as const
export const DEFAULT_PAGE_SIZE = 50

export const SORT_KEYS: readonly CustomerSortBy[] = ["route", "depot", "shop_name", "customer_id"]
/** What the API does with no sort_by: route code, then shop name, A to Z. */
export const DEFAULT_SORT = { by: "route", order: "asc" } as const

/**
 * The "Show" filter: one choice at a time, kept in the URL as ?show=<id>.
 * Each one sends a single flag filter to the API.
 */
export const SHOW_OPTIONS = [
  { id: "pending-delivery", label: "Delivery pending today", filter: { has_pending_delivery: true } },
  { id: "pending-collection", label: "Collection pending today", filter: { has_pending_collection: true } },
  { id: "overdue", label: "Has overdue invoice", filter: { has_overdue: true } },
  { id: "no-location", label: "No location", filter: { has_location: false } },
  { id: "no-photo", label: "No photo", filter: { has_photo: false } },
] as const satisfies readonly { id: string; label: string; filter: Partial<CustomerFilters> }[]

export type ShowOptionId = (typeof SHOW_OPTIONS)[number]["id"]

export function showFilter(id: string): Partial<CustomerFilters> {
  return SHOW_OPTIONS.find((option) => option.id === id)?.filter ?? {}
}
