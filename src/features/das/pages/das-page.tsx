import { useSearchParams } from "react-router"

import { PageTabs } from "@/components/common/page-tabs"

import { DaHistoryCard } from "../components/da-history-card"
import { DasCard } from "../components/das-card"
import { DAS_TABS, parseDasTab } from "../das-tabs"

/** DAs: who delivers from which depot, their app sign-in, and the history of every change. */
export function DasPage() {
  const [searchParams] = useSearchParams()
  const tab = parseDasTab(searchParams.get("tab"))

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageTabs tabs={DAS_TABS} active={tab} label="DAs sections" />
      {tab === "das" ? <DasCard /> : <DaHistoryCard />}
    </div>
  )
}
