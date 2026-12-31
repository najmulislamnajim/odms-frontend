import type { SortState } from "@/components/common/data-table"
import type { IsoRange } from "@/lib/date-range"
import { daysBetween, dhakaToday } from "@/lib/dhaka-time"
import { useUrlFilters } from "@/lib/use-url-filters"

import { DEFAULT_PAGE_SIZE, MAX_RANGE_DAYS, PAGE_SIZES, SORTS, STATUS_OPTIONS, parseView, type InvoiceView } from "./constants"
import type { InvoiceFilters, InvoiceStatusFilter } from "./types"

/**
 * Everything the invoices page keeps in the URL, e.g.
 * ?view=customers&date_from=2026-12-01&date_to=2026-12-31&depot_code=D001&route_code=400001&customer_id=1000123&search=rahman&status=delivered&sort_by=value&sort_order=desc&page=2
 * No dates in the URL means today, so a plain /invoices link always opens today's invoices.
 */
export function useInvoiceParams() {
  const { read, readDate, readPage, readPageSize, update, reset } = useUrlFilters()
  const view = parseView(read("view"))
  const today = dhakaToday()

  // A hand-edited URL with a bad range (reversed, in the future, too long) falls back to today.
  let range: IsoRange = { from: readDate("date_from") ?? today, to: readDate("date_to") ?? readDate("date_from") ?? today }
  if (range.from > range.to || range.to > today || daysBetween(range.from, range.to) + 1 > MAX_RANGE_DAYS) range = { from: today, to: today }
  const isToday = range.from === today && range.to === today

  const status = STATUS_OPTIONS.find((option) => option.value === read("status"))?.value
  const sorts = SORTS[view]
  const sort: SortState = {
    by: sorts.keys.find((key) => key === read("sort_by")) ?? sorts.default.by,
    order: read("sort_order") === "asc" ? "asc" : read("sort_order") === "desc" ? "desc" : sorts.default.order,
  }

  /** The filters every view shares (no paging or sort). */
  const base = {
    date_from: range.from,
    date_to: range.to,
    depot_code: read("depot_code") || undefined,
    route_code: read("route_code") || undefined,
    customer_id: read("customer_id") || undefined,
    search: read("search") || undefined,
    status: status as InvoiceStatusFilter | undefined,
  }
  const filters: InvoiceFilters = {
    ...base,
    sort_by: sort.by,
    sort_order: sort.order,
    page: readPage(),
    page_size: readPageSize(PAGE_SIZES, DEFAULT_PAGE_SIZE),
  }
  const isFiltered = !isToday || !!(base.depot_code || base.route_code || base.customer_id || base.search || base.status)

  function setRange(next: IsoRange) {
    // Today is the default, so it stays out of the URL.
    const nextIsToday = next.from === today && next.to === today
    update({ date_from: nextIsToday ? undefined : next.from, date_to: nextIsToday ? undefined : next.to })
  }

  // The default sort stays out of the URL.
  function setSort({ by, order }: SortState) {
    const isDefault = by === sorts.default.by && order === sorts.default.order
    update({ sort_by: isDefault ? undefined : by, sort_order: isDefault ? undefined : order })
  }

  /** Another view keeps every filter, but sorting and paging start over (each view sorts by other columns). */
  function setView(next: InvoiceView) {
    update({ view: next === "invoices" ? undefined : next, sort_by: undefined, sort_order: undefined })
  }

  /** Clear the filters (dates back to today) but stay in the same view. */
  function clear() {
    reset(view === "invoices" ? {} : { view })
  }

  return { view, setView, range, setRange, base, filters, sort, setSort, isFiltered, update, clear }
}
