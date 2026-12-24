import { useSearchParams } from "react-router"

import { PageTabs } from "@/components/common/page-tabs"

import { DepotHistoryCard } from "../components/depot-history-card"
import { DepotsCard } from "../components/depots-card"
import { DEPOTS_TABS, parseDepotsTab } from "../depots-tabs"

/** Depots: the list with their DA and route counts, add / edit / switch off, and the history of every change. */
export function DepotsPage() {
  const [searchParams] = useSearchParams()
  const tab = parseDepotsTab(searchParams.get("tab"))

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageTabs tabs={DEPOTS_TABS} active={tab} label="Depots sections" />
      {tab === "depots" ? <DepotsCard /> : <DepotHistoryCard />}
    </div>
  )
}
