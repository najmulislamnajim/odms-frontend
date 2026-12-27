// Shapes of the /panel/customers API (backend app/modules/customer/schemas.py).

export interface CustomerRecord {
  /** SAP customer code, e.g. "1000123". */
  customer_id: string
  shop_name: string
  /** The owner / contact person. */
  customer_name: string | null
  mobile_no: string | null
  /** Street address from SAP. */
  address: string | null
  upazila: string | null
  district: string | null
  customer_group: string | null
  route_code: string
  route_name: string
  depot_code: string
  depot_name: string
  /** false = switched off in SAP / the panel; kept for its invoices. */
  active: boolean
  /** Saved shop location, null until a DA saves it. */
  latitude: number | null
  longitude: number | null
  /** Shop photo taken by a DA, null when none. Root-relative (/api/v1/media/...). */
  photo_url: string | null
  /** An invoice billed today is not delivered yet (any DA). */
  has_pending_delivery: boolean
  /** An invoice billed today is delivered but its cash is not collected yet (any DA). */
  has_pending_collection: boolean
  /** An invoice from an earlier day is still unpaid (any DA). */
  has_overdue: boolean
  has_location: boolean
  has_photo: boolean
}

/** The status flags of a customer, used as optional list filters too. */
export type CustomerFlag = "has_pending_delivery" | "has_pending_collection" | "has_overdue" | "has_location" | "has_photo"

/** Columns GET /panel/customers can sort by. route = route, then shop name (the default). */
export type CustomerSortBy = "route" | "depot" | "shop_name" | "customer_id"

/** Filters of GET /panel/customers. Every one is optional. */
export interface CustomerFilters extends Partial<Record<CustomerFlag, boolean>> {
  /** Shop name (contains) or exact customer id. */
  search?: string
  depot_code?: string
  route_code?: string
  active?: boolean
  sort_by?: CustomerSortBy
  sort_order?: "asc" | "desc"
  page: number
  page_size: number
}

/** An active depot in the user's scope (GET /panel/customers/depot-options). */
export interface CustomerDepotOption {
  depot_code: string
  depot_name: string
}

/** A route of one depot, inactive ones included (GET /panel/customers/route-options?depot_code=). */
export interface CustomerRouteOption {
  route_code: string
  route_name: string
  active: boolean
}
