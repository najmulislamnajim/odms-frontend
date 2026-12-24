import type { PageTab } from "@/components/common/page-tabs"

/** Tabs of the Roles page. The id is the ?tab= value; the first tab keeps it out of the URL. */
export type RolesTab = "roles" | "history"

export const ROLES_TABS: PageTab<RolesTab>[] = [
  { id: "roles", label: "Roles", to: "/roles" },
  { id: "history", label: "Change history", to: "/roles?tab=history" },
]

export function parseRolesTab(value: string | null): RolesTab {
  return value === "history" ? "history" : "roles"
}

/** Link to the change history, e.g. of one role: rolesHistoryHref("hub-dhaka"). */
export function rolesHistoryHref(roleCode?: string): string {
  const search = new URLSearchParams({ tab: "history" })
  if (roleCode) search.set("role_code", roleCode)
  return `/roles?${search.toString()}`
}
