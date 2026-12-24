// Shapes of the /panel/routes API (backend app/modules/depot/schemas.py).

export interface RouteRecord {
  /** The key, e.g. "400001" (SAP code). It cannot change: customers point to it. */
  route_code: string
  route_name: string
  depot_code: string
  depot_name: string
  /** false = inactive. There is no delete: an inactive route is kept with its history. */
  active: boolean
  created_at: string
  updated_at: string
}

/** Body of PUT. A different depot_code moves the route to that depot. */
export interface RouteUpdateInput {
  route_name: string
  depot_code: string
  active: boolean
}

/** Body of POST. */
export interface RouteCreateInput extends RouteUpdateInput {
  route_code: string
}

/** Filters of GET /panel/routes. */
export interface RouteFilters {
  /** Matches code or name. */
  search?: string
  depot_code?: string
  active?: boolean
  page: number
  page_size: number
}

/** An active depot in the user's scope (GET /panel/routes/depot-options). */
export interface RouteDepotOption {
  depot_code: string
  depot_name: string
}

export type RouteLogAction = "created" | "updated"

export interface RouteLog {
  id: number
  route_code: string
  action: RouteLogAction
  /** Only what changed: {field: {old, new}} for route_name, depot_code, active. */
  changes: Record<string, unknown>
  /** null when the admin who made the change was removed later. */
  actor_id: number | null
  actor_username: string | null
  ip_address: string | null
  created_at: string
}

export interface RouteLogFilters {
  route_code?: string
  action?: RouteLogAction
  date_from?: string
  date_to?: string
  page: number
  page_size: number
}

/** Body of POST /panel/routes/transfer: move these routes from one depot to another, all or none. */
export interface RouteTransferInput {
  from_depot_code: string
  to_depot_code: string
  route_codes: string[]
}

/** One upload row for POST /panel/routes/import. row_number is the Excel row, echoed back. */
export interface RouteImportRow {
  row_number: number
  route_code: string
  route_name: string
  depot_code: string
  /** Left out when the file has no Status: an existing route keeps its own. */
  active?: boolean
}

