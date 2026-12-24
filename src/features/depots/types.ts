// Shapes of the /panel/depots API (backend app/modules/depot/schemas.py).

export interface DepotRecord {
  /** The key, e.g. "RD28". It cannot change, and it is also the depot's panel login username. */
  depot_code: string
  depot_name: string
  mobile_no: string | null
  email: string | null
  /** Map point. Both are set or both are null. */
  latitude: number | null
  longitude: number | null
  /** false = inactive. There is no delete: an inactive depot is kept with its history. */
  active: boolean
  /** Active DAs in this depot. A depot with any cannot be switched off. */
  da_count: number
  /** Active routes in this depot. A depot with any cannot be switched off. */
  route_count: number
  /** Photo address under /api (a new name after every upload), or null when there is none. */
  image_url: string | null
  created_at: string
  updated_at: string
}

/** Body of PUT. It replaces everything an admin can change; depot_code never changes. */
export interface DepotUpdateInput {
  depot_name: string
  mobile_no: string | null
  email: string | null
  latitude: number | null
  longitude: number | null
  active: boolean
}

/** Body of POST. Saving also creates the depot's panel login (username = depot code). */
export interface DepotCreateInput extends DepotUpdateInput {
  depot_code: string
}

/** Filters of GET /panel/depots. */
export interface DepotFilters {
  /** Matches code or name. */
  search?: string
  active?: boolean
  page: number
  page_size: number
}

export type DepotLogAction = "created" | "updated"

export interface DepotLog {
  id: number
  depot_code: string
  action: DepotLogAction
  /** Only what changed: {field: {old, new}}. */
  changes: Record<string, unknown>
  /** null when the admin who made the change was removed later. */
  actor_id: number | null
  actor_username: string | null
  ip_address: string | null
  created_at: string
}

export interface DepotLogFilters {
  depot_code?: string
  action?: DepotLogAction
  date_from?: string
  date_to?: string
  page: number
  page_size: number
}
