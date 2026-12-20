import { api, unwrap, unwrapPage } from "@/lib/api-client"

import type {
  CustomerReject,
  CustomerRejectParams,
  SyncLog,
  SyncLogParams,
  SyncRunStarted,
  SyncSummary,
  TransformSkip,
  TransformSkipParams,
} from "./types"

// Raw HTTP calls for /panel/sync. Components use the hooks in hooks.ts, not these.

const BASE = "/panel/sync"

export async function getSummary(syncDate: string) {
  const res = await api.get(`${BASE}/summary`, { params: { sync_date: syncDate } })
  return unwrap<SyncSummary>(res.data)
}

// axios drops params that are undefined, so empty filters are simply not sent.
export async function listLogs(params: SyncLogParams) {
  const res = await api.get(`${BASE}/logs`, { params })
  return unwrapPage<SyncLog>(res.data)
}

export async function listCustomerRejects(params: CustomerRejectParams) {
  const res = await api.get(`${BASE}/customer-rejects`, { params })
  return unwrapPage<CustomerReject>(res.data)
}

export async function listTransformSkips(params: TransformSkipParams) {
  const res = await api.get(`${BASE}/transform-skips`, { params })
  return unwrapPage<TransformSkip>(res.data)
}

/** Starts a full sync in the background (202). Answers 409 while another sync runs. */
export async function runSync(syncDate: string) {
  const res = await api.post(`${BASE}/run`, { sync_date: syncDate })
  return unwrap<SyncRunStarted>(res.data)
}
