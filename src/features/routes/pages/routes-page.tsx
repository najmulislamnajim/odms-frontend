import { useSearchParams } from "react-router"

import { PageTabs } from "@/components/common/page-tabs"

import { RouteHistoryCard } from "../components/route-history-card"
import { RoutesCard } from "../components/routes-card"
import { parseRoutesTab, ROUTES_TABS } from "../routes-tabs"

/** Routes: which depot each route belongs to, add / edit / move / switch off, and the history of every change. */
export function RoutesPage() {
  const [searchParams] = useSearchParams()
  const tab = parseRoutesTab(searchParams.get("tab"))

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageTabs tabs={ROUTES_TABS} active={tab} label="Routes sections" />
      {tab === "routes" ? <RoutesCard /> : <RouteHistoryCard />}
    </div>
  )
}
