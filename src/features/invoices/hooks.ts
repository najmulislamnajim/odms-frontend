import { keepPreviousData, useQuery } from "@tanstack/react-query"

import * as invoicesApi from "./api"
import type { SummaryFilters } from "./api"
import type { InvoiceFilters } from "./types"

export const invoiceKeys = {
  all: ["invoices"] as const,
  list: ["invoices", "list"] as const,
  byCustomer: ["invoices", "by-customer"] as const,
  byGatePass: ["invoices", "by-gate-pass"] as const,
  summary: ["invoices", "summary"] as const,
  depotOptions: ["invoices", "depot-options"] as const,
  routeOptions: ["invoices", "route-options"] as const,
  customerOptions: ["invoices", "customer-options"] as const,
}

// Lists refresh every minute: delivery and collection change during the day.
const LIVE = { placeholderData: keepPreviousData, refetchInterval: 60_000 } as const

export function useInvoices(filters: InvoiceFilters, enabled = true) {
  return useQuery({ queryKey: [...invoiceKeys.list, filters], queryFn: () => invoicesApi.listInvoices(filters), enabled, ...LIVE })
}

export function useInvoicesByCustomer(filters: InvoiceFilters) {
  return useQuery({ queryKey: [...invoiceKeys.byCustomer, filters], queryFn: () => invoicesApi.listInvoicesByCustomer(filters), ...LIVE })
}

export function useInvoicesByGatePass(filters: InvoiceFilters) {
  return useQuery({ queryKey: [...invoiceKeys.byGatePass, filters], queryFn: () => invoicesApi.listInvoicesByGatePass(filters), ...LIVE })
}

export function useInvoiceSummary(filters: SummaryFilters) {
  return useQuery({ queryKey: [...invoiceKeys.summary, filters], queryFn: () => invoicesApi.getInvoiceSummary(filters), ...LIVE })
}

export function useInvoiceDepotOptions() {
  return useQuery({ queryKey: invoiceKeys.depotOptions, queryFn: invoicesApi.listInvoiceDepotOptions, staleTime: 5 * 60_000 })
}

/** Routes of the picked depot. Off until a depot is picked. */
export function useInvoiceRouteOptions(depotCode: string | undefined) {
  return useQuery({
    queryKey: [...invoiceKeys.routeOptions, depotCode],
    queryFn: () => invoicesApi.listInvoiceRouteOptions(depotCode!),
    enabled: !!depotCode,
    staleTime: 5 * 60_000,
  })
}

/** Customers for the customer filter, searched on the server (there are too many to load at once). */
export function useInvoiceCustomerOptions(params: { search?: string; depot_code?: string; route_code?: string }, enabled: boolean) {
  return useQuery({
    queryKey: [...invoiceKeys.customerOptions, params],
    queryFn: () => invoicesApi.listInvoiceCustomerOptions(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
}
