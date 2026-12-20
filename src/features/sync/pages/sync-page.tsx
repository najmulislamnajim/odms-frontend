import { useSearchParams } from "react-router"

import { SyncTabsNav } from "../components/sync-tabs-nav"
import { parseTab } from "../sync-tabs"
import { CustomerRejectsTab } from "../tabs/customer-rejects-tab"
import { LogsTab } from "../tabs/logs-tab"
import { StatusTab } from "../tabs/status-tab"
import { TransformSkipsTab } from "../tabs/transform-skips-tab"

const TAB_CONTENT = {
  status: StatusTab,
  logs: LogsTab,
  "customer-rejects": CustomerRejectsTab,
  "transform-skips": TransformSkipsTab,
}

/** SAP sync in one page: status and run, run history, and the rows a sync could not load. */
export function SyncPage() {
  const [searchParams] = useSearchParams()
  const tab = parseTab(searchParams.get("tab"))
  const Content = TAB_CONTENT[tab]

  return (
    // Full width: tables and the step list use the room on big screens.
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <SyncTabsNav active={tab} />
      <Content />
    </div>
  )
}
