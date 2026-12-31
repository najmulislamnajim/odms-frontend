import { api, unwrap, unwrapPage } from "@/lib/api-client"
import type { ApiResponse } from "@/types/api"

import type {
  CustomerInvoiceGroup,
  GatePassInvoiceGroup,
  InvoiceCustomerOption,
  InvoiceDepotOption,
  InvoiceFilters,
  InvoicePage,
  InvoiceRecord,
  InvoiceRouteOption,
  InvoiceSummary,
} from "./types"

// Raw HTTP calls for /panel/invoices. Components use the hooks in hooks.ts, not these.
// The backend only returns invoices of the user's own depots (a depot user sees its own DAs' invoices).

const BASE = "/panel/invoices"

type ListBody<T> = ApiResponse<T[]>

function toInvoicePage<T>(body: ListBody<T>): InvoicePage<T> {
  return unwrapPage<T>(body)
}

/** Paging and sorting do not change the totals, so the summary takes only the filters. */
export type SummaryFilters = Omit<InvoiceFilters, "page" | "page_size" | "sort_by" | "sort_order">

/** Count and money totals of every invoice in the filter. */
export async function getInvoiceSummary(filters: SummaryFilters) {
  const res = await api.get(`${BASE}/summary`, { params: filters })
  return unwrap<InvoiceSummary>(res.data)
}

/** One page of invoices. Empty filters are left out by axios. */
export async function listInvoices(filters: InvoiceFilters) {
  const res = await api.get<ListBody<InvoiceRecord>>(BASE, { params: filters })
  return toInvoicePage(res.data)
}

/** One page of customers, each with the totals of their invoices in the filter. */
export async function listInvoicesByCustomer(filters: InvoiceFilters) {
  const res = await api.get<ListBody<CustomerInvoiceGroup>>(`${BASE}/by-customer`, { params: filters })
  return toInvoicePage(res.data)
}

/** One page of gate passes, each with the totals of its invoices in the filter. */
export async function listInvoicesByGatePass(filters: InvoiceFilters) {
  const res = await api.get<ListBody<GatePassInvoiceGroup>>(`${BASE}/by-gate-pass`, { params: filters })
  return toInvoicePage(res.data)
}

export async function listInvoiceDepotOptions() {
  const res = await api.get(`${BASE}/depot-options`)
  return unwrap<InvoiceDepotOption[]>(res.data)
}

export async function listInvoiceRouteOptions(depotCode: string) {
  const res = await api.get(`${BASE}/route-options`, { params: { depot_code: depotCode } })
  return unwrap<InvoiceRouteOption[]>(res.data)
}

/** Customers matching a search (shop name or id, at least 2 letters), top 20, for the customer filter. */
export async function listInvoiceCustomerOptions(params: { search?: string; depot_code?: string; route_code?: string }) {
  const res = await api.get(`${BASE}/customer-options`, { params })
  return unwrap<InvoiceCustomerOption[]>(res.data)
}
