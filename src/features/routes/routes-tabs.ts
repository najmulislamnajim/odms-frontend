import type { PageTab } from "@/components/common/page-tabs"

/** Tabs of the Routes page. The id is the ?tab= value; the first tab keeps it out of the URL. */
export type RoutesTab = "routes" | "history"

export const ROUTES_TABS: PageTab<RoutesTab>[] = [
  { id: "routes", label: "Routes", to: "/routes" },
  { id: "history", label: "Change history", to: "/routes?tab=history" },
]

export function parseRoutesTab(value: string | null): RoutesTab {
  return value === "history" ? "history" : "routes"
}

/** Link to the change history, e.g. of one route: routesHistoryHref("400001"). */
export function routesHistoryHref(routeCode?: string): string {
  const search = new URLSearchParams({ tab: "history" })
  if (routeCode) search.set("route_code", routeCode)
  return `/routes?${search.toString()}`
}

/** Link to the route list of one depot, e.g. from the Depots page. */
export function depotRoutesHref(depotCode: string): string {
  return `/routes?${new URLSearchParams({ depot_code: depotCode }).toString()}`
}
