import { api, unwrap, unwrapPage } from "@/lib/api-client"

import type { DepotCreateInput, DepotFilters, DepotLog, DepotLogFilters, DepotRecord, DepotUpdateInput } from "./types"

// Raw HTTP calls for /panel/depots. Components use the hooks in hooks.ts, not these.
// Every call only sees the signed-in user's own depots (all of them for an all-depot role).

const BASE = "/panel/depots"

/** One page of depots. Empty filters are left out by axios. */
export async function listDepots(filters: DepotFilters) {
  const res = await api.get(BASE, { params: filters })
  return unwrapPage<DepotRecord>(res.data)
}

/** Needs a role that sees every depot. Also creates the depot's panel login. */
export async function createDepot(body: DepotCreateInput) {
  const res = await api.post(BASE, body)
  return unwrap<DepotRecord>(res.data)
}

/**
 * Full replace. Switching a depot off is `active: false`: the backend refuses (409)
 * while it still has active DAs or routes, and turns off the depot's login.
 */
export async function updateDepot(depotCode: string, body: DepotUpdateInput) {
  const res = await api.put(`${BASE}/${encodeURIComponent(depotCode)}`, body)
  return unwrap<DepotRecord>(res.data)
}

export async function listDepotLogs(filters: DepotLogFilters) {
  const res = await api.get(`${BASE}/logs`, { params: filters })
  return unwrapPage<DepotLog>(res.data)
}

/** Every row matching the list filters (no paging, up to 20,000), for the Excel export. */
export async function exportDepots(filters: Omit<DepotFilters, "page" | "page_size">) {
  const res = await api.get(`${BASE}/export`, { params: filters })
  return unwrap<DepotRecord[]>(res.data)
}

/** Uploads (or replaces) the depot photo. Returns the depot with its new image_url. */
export async function uploadDepotImage(depotCode: string, image: Blob) {
  const form = new FormData()
  form.append("file", image, `${depotCode}.jpg`)
  // The client sends JSON by default; this header keeps the form as a file upload (the browser adds the boundary).
  const res = await api.post(`${BASE}/${encodeURIComponent(depotCode)}/image`, form, { headers: { "Content-Type": "multipart/form-data" } })
  return unwrap<DepotRecord>(res.data)
}

export async function removeDepotImage(depotCode: string) {
  const res = await api.delete(`${BASE}/${encodeURIComponent(depotCode)}/image`)
  return unwrap<DepotRecord>(res.data)
}
