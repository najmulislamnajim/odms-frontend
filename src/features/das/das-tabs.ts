import type { PageTab } from "@/components/common/page-tabs"

/** Tabs of the DAs page. The id is the ?tab= value; the first tab keeps it out of the URL. */
export type DasTab = "das" | "history"

export const DAS_TABS: PageTab<DasTab>[] = [
  { id: "das", label: "DAs", to: "/das" },
  { id: "history", label: "Change history", to: "/das?tab=history" },
]

export function parseDasTab(value: string | null): DasTab {
  return value === "history" ? "history" : "das"
}

/** Link to the change history, e.g. of one DA: dasHistoryHref("10234"). */
export function dasHistoryHref(daCode?: string): string {
  const search = new URLSearchParams({ tab: "history" })
  if (daCode) search.set("da_code", daCode)
  return `/das?${search.toString()}`
}

/** Link to the DA list of one depot, e.g. from the Depots page. */
export function depotDasHref(depotCode: string): string {
  return `/das?${new URLSearchParams({ depot_code: depotCode }).toString()}`
}
