import type { PageTab } from "@/components/common/page-tabs"

/** Tabs of the Panel Users page. The id is the ?tab= value; the first tab keeps it out of the URL. */
export type UsersTab = "users" | "history"

export const USERS_TABS: PageTab<UsersTab>[] = [
  { id: "users", label: "Users", to: "/users" },
  { id: "history", label: "Change history", to: "/users?tab=history" },
]

export function parseUsersTab(value: string | null): UsersTab {
  return value === "history" ? "history" : "users"
}

/** Link to the change history, e.g. of one user: usersHistoryHref(12). */
export function usersHistoryHref(userId?: number): string {
  const search = new URLSearchParams({ tab: "history" })
  if (userId) search.set("user_id", String(userId))
  return `/users?${search.toString()}`
}
