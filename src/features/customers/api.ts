import { api, unwrap, unwrapPage } from "@/lib/api-client"

import type { CustomerDepotOption, CustomerFilters, CustomerRecord, CustomerRouteOption } from "./types"

// Raw HTTP calls for /panel/customers. Components use the hooks in hooks.ts, not these.
// Every call only sees customers of the signed-in user's own depots.

const BASE = "/panel/customers"

/** One page of customers with their status flags. Empty filters are left out by axios. */
export async function listCustomers(filters: CustomerFilters) {
  const res = await api.get(BASE, { params: filters })
  return unwrapPage<CustomerRecord>(res.data)
}

/** Depots the user may filter by. */
export async function listCustomerDepotOptions() {
  const res = await api.get(`${BASE}/depot-options`)
  return unwrap<CustomerDepotOption[]>(res.data)
}

/** Routes of one depot, for the route filter. */
export async function listCustomerRouteOptions(depotCode: string) {
  const res = await api.get(`${BASE}/route-options`, { params: { depot_code: depotCode } })
  return unwrap<CustomerRouteOption[]>(res.data)
}
