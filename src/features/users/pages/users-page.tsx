import { useSearchParams } from "react-router"

import { PageTabs } from "@/components/common/page-tabs"

import { UserHistoryCard } from "../components/user-history-card"
import { UsersCard } from "../components/users-card"
import { parseUsersTab, USERS_TABS } from "../users-tabs"

/** Panel users: who can sign in to the panel, with what role and depots, and the history of every change. */
export function UsersPage() {
  const [searchParams] = useSearchParams()
  const tab = parseUsersTab(searchParams.get("tab"))

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageTabs tabs={USERS_TABS} active={tab} label="Panel users sections" />
      {tab === "users" ? <UsersCard /> : <UserHistoryCard />}
    </div>
  )
}
