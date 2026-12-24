import { LogChanges, type LogFieldConfigs } from "@/components/common/log-changes"

import type { PermissionInfo, RoleLog } from "../types"

/** What one role log row changed. Field names and values in words; permission codes as their labels. */
export function RoleLogChanges({ log, catalog }: { log: RoleLog; catalog: PermissionInfo[] | undefined }) {
  const fields: LogFieldConfigs = {
    role_name: { label: "Name" },
    all_depot_access: { label: "Depots", format: (v) => (v ? "All depots" : "Selected depots") },
    active: { label: "Status", format: (v) => (v ? "Active" : "Inactive") },
    permissions: { label: "Permissions", item: (code) => catalog?.find((p) => p.code === code)?.label ?? code },
  }
  const mode = log.action === "updated" ? "changed" : log.action
  return <LogChanges changes={log.changes} fields={fields} mode={mode} />
}
