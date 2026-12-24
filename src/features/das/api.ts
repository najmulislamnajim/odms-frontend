import { api, unwrap, unwrapPage } from "@/lib/api-client"

import type { DaCreateInput, DaDepotOption, DaFilters, DaLog, DaLogFilters, DaRecord, DaUpdateInput } from "./types"

// Raw HTTP calls for /panel/das. Components use the hooks in hooks.ts, not these.
// Every call only sees DAs of the signed-in user's own depots.

const BASE = "/panel/das"
const one = (daCode: string) => `${BASE}/${encodeURIComponent(daCode)}`

/** One page of DAs. Empty filters are left out by axios. */
export async function listDas(filters: DaFilters) {
  const res = await api.get(BASE, { params: filters })
  return unwrapPage<DaRecord>(res.data)
}

/** 409 when the code exists; 422 when the depot is unknown or inactive. */
export async function createDa(body: DaCreateInput) {
  const res = await api.post(BASE, body)
  return unwrap<DaRecord>(res.data)
}

/**
 * Full replace. A new depot_code moves the DA. Removing is `active: false`; it also
 * ends the DA's sessions. 422 when turning on multi-device for a DA with no password.
 */
export async function updateDa(daCode: string, body: DaUpdateInput) {
  const res = await api.put(one(daCode), body)
  return unwrap<DaRecord>(res.data)
}

/** Lock ends the DA's sessions. 409 when the DA has no password yet. */
export async function setDaLocked(daCode: string, locked: boolean) {
  const res = await api.post(`${one(daCode)}/${locked ? "lock" : "unlock"}`)
  return unwrap<DaRecord>(res.data)
}

/** Sets a password the admin tells the DA (also a DA's first one). Ends sessions; must change at sign-in. */
export async function resetDaPassword(daCode: string, newPassword: string) {
  const res = await api.post(`${one(daCode)}/reset-password`, { new_password: newPassword })
  return unwrap<DaRecord>(res.data)
}

export async function listDaLogs(filters: DaLogFilters) {
  const res = await api.get(`${BASE}/logs`, { params: filters })
  return unwrapPage<DaLog>(res.data)
}

/** Active depots the user may put a DA in. */
export async function listDaDepotOptions() {
  const res = await api.get(`${BASE}/depot-options`)
  return unwrap<DaDepotOption[]>(res.data)
}
