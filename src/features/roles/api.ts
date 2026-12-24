import { api, unwrap, unwrapPage } from "@/lib/api-client"

import type { PermissionInfo, Role, RoleCreateInput, RoleLog, RoleLogFilters, RoleUpdateInput } from "./types"

// Raw HTTP calls for /panel/roles, /panel/role-logs and /panel/permissions. Components use the hooks in hooks.ts.

const BASE = "/panel/roles"

/** Every permission the backend knows, in its own order. */
export async function listPermissions() {
  const res = await api.get("/panel/permissions")
  return unwrap<PermissionInfo[]>(res.data)
}

/** All roles, ordered by name. */
export async function listRoles() {
  const res = await api.get(BASE)
  return unwrap<Role[]>(res.data)
}

export async function createRole(body: RoleCreateInput) {
  const res = await api.post(BASE, body)
  return unwrap<Role>(res.data)
}

/** Full replace: the permissions sent become the role's only permissions. */
export async function updateRole(roleCode: string, body: RoleUpdateInput) {
  const res = await api.put(`${BASE}/${encodeURIComponent(roleCode)}`, body)
  return unwrap<Role>(res.data)
}

/** The backend answers with data: null, so there is nothing to unwrap. */
export async function deleteRole(roleCode: string) {
  await api.delete(`${BASE}/${encodeURIComponent(roleCode)}`)
}

/** Who created, changed or deleted roles, newest first. Empty filters are left out by axios. */
export async function listRoleLogs(filters: RoleLogFilters) {
  const res = await api.get("/panel/role-logs", { params: filters })
  return unwrapPage<RoleLog>(res.data)
}
