import { api, unwrap, unwrapPage } from "@/lib/api-client"

import type {
  RouteCreateInput,
  RouteDepotOption,
  RouteFilters,
  RouteLog,
  RouteLogFilters,
  RouteRecord,
  RouteTransferInput,
  RouteUpdateInput,
} from "./types"

// Raw HTTP calls for /panel/routes. Components use the hooks in hooks.ts, not these.
// Every call only sees routes of the signed-in user's own depots.

const BASE = "/panel/routes"

/** One page of routes, sorted by code. Empty filters are left out by axios. */
export async function listRoutes(filters: RouteFilters) {
  const res = await api.get(BASE, { params: filters })
  return unwrapPage<RouteRecord>(res.data)
}

/** 409 when the code exists; 422 when the depot is unknown or inactive. */
export async function createRoute(body: RouteCreateInput) {
  const res = await api.post(BASE, body)
  return unwrap<RouteRecord>(res.data)
}

/**
 * Full replace. A new depot_code moves the route (the backend keeps the old depot
 * period in its history). Switching off is `active: false`; there is no delete.
 */
export async function updateRoute(routeCode: string, body: RouteUpdateInput) {
  const res = await api.put(`${BASE}/${encodeURIComponent(routeCode)}`, body)
  return unwrap<RouteRecord>(res.data)
}

/** Every active route of one depot (the list API pages at 200, so this reads page by page). */
export async function listAllDepotRoutes(depotCode: string) {
  const items: RouteRecord[] = []
  for (let page = 1; ; page++) {
    const { items: batch, pagination } = await listRoutes({ depot_code: depotCode, active: true, page, page_size: 200 })
    items.push(...batch)
    if (!batch.length || items.length >= pagination.total) return items
  }
}

/**
 * Moves several routes from one depot to another in one go: all move or none do.
 * Each route gets the same depot history and log row as a move by PUT.
 */
export async function transferRoutes(body: RouteTransferInput) {
  const res = await api.post(`${BASE}/transfer`, body)
  return unwrap<RouteRecord[]>(res.data)
}

export async function listRouteLogs(filters: RouteLogFilters) {
  const res = await api.get(`${BASE}/logs`, { params: filters })
  return unwrapPage<RouteLog>(res.data)
}

/** Active depots the user may put a route in. */
export async function listRouteDepotOptions() {
  const res = await api.get(`${BASE}/depot-options`)
  return unwrap<RouteDepotOption[]>(res.data)
}
