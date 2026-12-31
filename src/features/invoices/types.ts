// Shapes of the /panel/invoices API (draft from the API work; may still change).

import type { Page } from "@/types/api"

/** A money amount. The backend sends Decimals as JSON strings, e.g. "1250.00". */
export type Money = string

export type BillingMethod = "cash" | "credit"

/** One invoice (a row of rdl_delivery_collection with its customer, route, depot and DA). */
export interface InvoiceRecord {
  /** SAP billing document number, e.g. "9100012345". */
  billing_doc_no: string
  /** "YYYY-MM-DD". */
  billing_date: string
  gate_pass_no: string
  vehicle_no: string | null
  customer_id: string
  shop_name: string
  customer_name: string | null
  route_code: string
  route_name: string
  depot_code: string
  depot_name: string
  da_code: string
  da_name: string
  /** null until the billing rules have run for this invoice. */
  billing_method: BillingMethod | null
  invoice_value: Money
  total_discount_value: Money
  delivery_status: boolean
  delivery_datetime: string | null
  cash_collection_status: boolean
  cash_collection_datetime: string | null
  cash_collection_value: Money | null
  return_status: boolean
  /** "full" or "partial" when something came back. */
  return_type: string | null
  return_value: Money | null
  due_value: Money | null
}

/** Money totals shared by the grouped rows and the summary. */
export interface InvoiceTotals {
  invoice_value: Money
  cash_collection_value: Money
  return_value: Money
  due_value: Money
}

/** One customer with the totals of their invoices in the filter (GET /panel/invoices/by-customer). */
export interface CustomerInvoiceGroup extends InvoiceTotals {
  customer_id: string
  shop_name: string
  customer_name: string | null
  route_code: string
  route_name: string
  depot_code: string
  depot_name: string
  invoice_count: number
  delivered_count: number
  collected_count: number
}

/** One gate pass (one DA's load for a day) with its totals (GET /panel/invoices/by-gate-pass). */
export interface GatePassInvoiceGroup extends InvoiceTotals {
  gate_pass_no: string
  billing_date: string
  da_code: string
  da_name: string
  vehicle_no: string | null
  depot_code: string
  depot_name: string
  invoice_count: number
  customer_count: number
  delivered_count: number
  collected_count: number
}

/** Totals of every invoice in the filter, not only the current page (GET /panel/invoices/summary). */
export interface InvoiceSummary extends InvoiceTotals {
  invoice_count: number
}

export type InvoicePage<T> = Page<T>

/**
 * The "Show" filter values the API takes as ?status=.
 * collection_pending = delivered, not collected, something still due; overdue = the same from an earlier day.
 */
export type InvoiceStatusFilter = "delivery_pending" | "delivered" | "collection_pending" | "overdue" | "collected" | "returned"

/** Filters shared by all three views. Every one is optional except paging. No dates = today; at most 31 days. */
export interface InvoiceFilters {
  date_from?: string
  date_to?: string
  depot_code?: string
  route_code?: string
  customer_id?: string
  /** Shop / customer name, invoice no, route name or DA name. */
  search?: string
  status?: InvoiceStatusFilter
  /** Used to open one gate pass; works on every list. */
  gate_pass_no?: string
  sort_by?: string
  sort_order?: "asc" | "desc"
  page: number
  page_size: number
}

/** A customer for the customer filter (GET /panel/invoices/customer-options). */
export interface InvoiceCustomerOption {
  customer_id: string
  shop_name: string
  route_code: string
}

export interface InvoiceDepotOption {
  depot_code: string
  depot_name: string
}

export interface InvoiceRouteOption {
  route_code: string
  route_name: string
  active: boolean
}
