import type { PageTab } from "@/components/common/page-tabs"

/** Tabs of the Depots page. The id is the ?tab= value; the first tab keeps it out of the URL. */
export type DepotsTab = "depots" | "history"

export const DEPOTS_TABS: PageTab<DepotsTab>[] = [
  { id: "depots", label: "Depots", to: "/depots" },
  { id: "history", label: "Change history", to: "/depots?tab=history" },
]

export function parseDepotsTab(value: string | null): DepotsTab {
  return value === "history" ? "history" : "depots"
}

/** Link to the change history, e.g. of one depot: depotsHistoryHref("RD28"). */
export function depotsHistoryHref(depotCode?: string): string {
  const search = new URLSearchParams({ tab: "history" })
  if (depotCode) search.set("depot_code", depotCode)
  return `/depots?${search.toString()}`
}
