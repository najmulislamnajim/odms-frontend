import type { RouteRecord, RouteUpdateInput } from "./types"

// Limits the backend checks too (RouteCreate / RouteUpdate); the form shows them before saving.
export const ROUTE_CODE_MIN = 2
export const ROUTE_CODE_MAX = 10
/** Capital letters and digits only, e.g. "400001". The backend refuses lowercase. */
export const ROUTE_CODE_PATTERN = /^[A-Z0-9]+$/
export const ROUTE_NAME_MAX = 100

export const PAGE_SIZES = [25, 50, 100, 200] as const
export const DEFAULT_PAGE_SIZE = 50

/** The PUT body for a route we already have, e.g. to switch it off. */
export function toUpdateInput(route: RouteRecord): RouteUpdateInput {
  return { route_name: route.route_name, depot_code: route.depot_code, active: route.active }
}
