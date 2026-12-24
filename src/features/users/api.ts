import { api, unwrap, unwrapPage } from "@/lib/api-client"

import type {
  DepotOption,
  PanelUserCreateInput,
  PanelUserFilters,
  PanelUserRecord,
  PanelUserUpdateInput,
  RoleOption,
  UserLog,
  UserLogFilters,
} from "./types"

// Raw HTTP calls for /panel/users. Components use the hooks in hooks.ts, not these.

const BASE = "/panel/users"

/** One page of users, sorted by name. Empty filters are left out by axios. */
export async function listUsers(filters: PanelUserFilters) {
  const res = await api.get(BASE, { params: filters })
  return unwrapPage<PanelUserRecord>(res.data)
}

export async function createUser(body: PanelUserCreateInput) {
  const res = await api.post(BASE, body)
  return unwrap<PanelUserRecord>(res.data)
}

/** Full replace. Removing a user is `active: false`; it also ends their sessions. */
export async function updateUser(id: number, body: PanelUserUpdateInput) {
  const res = await api.put(`${BASE}/${id}`, body)
  return unwrap<PanelUserRecord>(res.data)
}

/** Lock blocks sign-in and ends the user's sessions; unlock lets them sign in again. */
export async function setLocked(id: number, locked: boolean) {
  const res = await api.post(`${BASE}/${id}/${locked ? "lock" : "unlock"}`)
  return unwrap<PanelUserRecord>(res.data)
}

/** Sets a password the admin tells the user. Ends their sessions; they must change it at sign-in. */
export async function resetPassword(id: number, newPassword: string) {
  const res = await api.post(`${BASE}/${id}/reset-password`, { new_password: newPassword })
  return unwrap<PanelUserRecord>(res.data)
}

export async function listUserLogs(filters: UserLogFilters) {
  const res = await api.get(`${BASE}/logs`, { params: filters })
  return unwrapPage<UserLog>(res.data)
}

/** Roles this admin may give: the same rule the backend checks on save. */
export async function listRoleOptions() {
  const res = await api.get(`${BASE}/role-options`)
  return unwrap<RoleOption[]>(res.data)
}

export async function listDepotOptions() {
  const res = await api.get(`${BASE}/depot-options`)
  return unwrap<DepotOption[]>(res.data)
}
