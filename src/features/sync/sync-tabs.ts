/** Tabs of the Sync page, in the order they show. The id is the ?tab= value in the URL. */
export const SYNC_TABS = [
  { id: "status", label: "Status", group: "Sync" },
  { id: "logs", label: "Run history", group: "Sync" },
  { id: "customer-rejects", label: "Customer rejects", group: "Needs attention" },
  { id: "transform-skips", label: "Invoice skips", group: "Needs attention" },
] as const

export type SyncTab = (typeof SYNC_TABS)[number]["id"]

export const DEFAULT_TAB: SyncTab = "status"

/** ?tab= value -> a known tab; anything else falls back to Status. */
export function parseTab(value: string | null): SyncTab {
  return SYNC_TABS.some((t) => t.id === value) ? (value as SyncTab) : DEFAULT_TAB
}

/**
 * Link to a Sync tab with some filters, e.g.
 * syncTabHref("transform-skips", { date_from: "2026-12-20", resolved: "false" }).
 * Status is the default tab, so it keeps ?tab= out of the URL.
 */
export function syncTabHref(tab: SyncTab, params: Record<string, string | undefined> = {}): string {
  const search = new URLSearchParams()
  if (tab !== DEFAULT_TAB) search.set("tab", tab)
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value)
  }
  const query = search.toString()
  return query ? `/sync?${query}` : "/sync"
}
