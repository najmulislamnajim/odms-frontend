import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import * as syncApi from "./api"
import type { CustomerRejectParams, SyncLogParams, TransformSkipParams } from "./types"

/** Every sync query starts with this key, so one invalidate refreshes them all. */
export const syncKeys = {
  all: ["sync"] as const,
  summary: (date: string) => ["sync", "summary", date] as const,
  logs: (params: SyncLogParams) => ["sync", "logs", params] as const,
  customerRejects: (params: CustomerRejectParams) => ["sync", "customer-rejects", params] as const,
  transformSkips: (params: TransformSkipParams) => ["sync", "transform-skips", params] as const,
}

/** How often to ask again while a sync runs. */
const LIVE_POLL_MS = 4000

/**
 * One date's sync summary. While a step is running, it polls so the page
 * follows the sync live. `watch` keeps polling too (used right after starting
 * a run, before the backend has written its first 'running' row).
 */
export function useSyncSummary(syncDate: string, watch = false) {
  return useQuery({
    queryKey: syncKeys.summary(syncDate),
    queryFn: () => syncApi.getSummary(syncDate),
    refetchInterval: (query) => (watch || query.state.data?.status === "running" ? LIVE_POLL_MS : false),
  })
}

// List hooks keep the previous page on screen while the next one loads, so the table does not jump.
// `enabled: false` holds the request back, e.g. while the date range is invalid.

export function useSyncLogs(params: SyncLogParams, enabled = true) {
  return useQuery({
    queryKey: syncKeys.logs(params),
    queryFn: () => syncApi.listLogs(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useCustomerRejects(params: CustomerRejectParams, enabled = true) {
  return useQuery({
    queryKey: syncKeys.customerRejects(params),
    queryFn: () => syncApi.listCustomerRejects(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useTransformSkips(params: TransformSkipParams, enabled = true) {
  return useQuery({
    queryKey: syncKeys.transformSkips(params),
    queryFn: () => syncApi.listTransformSkips(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/** Starts a sync. On success every sync view refreshes. */
export function useRunSync() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: syncApi.runSync,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: syncKeys.all }),
  })
}
