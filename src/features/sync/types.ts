// Shapes of the /panel/sync API (backend app/modules/sync/schemas.py).

/** One step run in rdl_sync_log. */
export type SyncStatus = "running" | "success" | "partial" | "failed"

/** Overall state of one date, worked out by the backend from its latest step runs. */
export type SyncDayStatus = SyncStatus | "not_run"

export type SkipReason = "customer_missing" | "da_missing"

export interface SyncLog {
  id: number
  sync_type: string
  status: SyncStatus
  sync_date: string | null
  started_at: string | null
  ended_at: string | null
  error_message: string | null
  /** What the step reported, e.g. {"inserted": 120, "rejected": 3}. */
  details: Record<string, unknown> | null
}

export interface CustomerReject {
  id: number
  customer_id: string
  route_code: string | null
  shop_name: string | null
  reason: string
  sync_date: string | null
  resolved: boolean
  created_at: string
}

export interface TransformSkip {
  id: number
  billing_doc_no: string
  customer_id: string | null
  da_code: string | null
  reason: string
  sync_date: string | null
  resolved: boolean
  created_at: string
}

export interface SyncSummary {
  sync_date: string
  status: SyncDayStatus
  /** Latest run of each step, in run order. */
  steps: SyncLog[]
  /** Steps with no run for this date. */
  missing_steps: string[]
  unresolved_customer_rejects: number
  /** Open invoice skips, counted per reason. */
  unresolved_transform_skips: Record<string, number>
}

export interface SyncRunStarted {
  sync_date: string
}

// ---- List filters (query string of the list endpoints) ----

export interface SyncListParams {
  date_from: string
  date_to: string
  page: number
  page_size: number
}

export interface SyncLogParams extends SyncListParams {
  sync_type?: string
  status?: SyncStatus
}

export interface CustomerRejectParams extends SyncListParams {
  resolved?: boolean
}

export interface TransformSkipParams extends SyncListParams {
  reason?: string
  resolved?: boolean
}
