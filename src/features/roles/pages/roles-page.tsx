import { useSearchParams } from "react-router"

import { PageTabs } from "@/components/common/page-tabs"

import { RoleHistoryCard } from "../components/role-history-card"
import { RolesCard } from "../components/roles-card"
import { parseRolesTab, ROLES_TABS } from "../roles-tabs"

/**
 * Roles: who can do what in the panel, and the history of every change.
 * Built-in roles (system, depot) are shown too, but they cannot be removed.
 */
export function RolesPage() {
  const [searchParams] = useSearchParams()
  const tab = parseRolesTab(searchParams.get("tab"))

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageTabs tabs={ROLES_TABS} active={tab} label="Roles sections" />
      {tab === "roles" ? <RolesCard /> : <RoleHistoryCard />}
    </div>
  )
}
