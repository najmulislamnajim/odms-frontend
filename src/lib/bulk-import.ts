import axios from "axios"

import type { ApiResponse } from "@/types/api"

import { api, unwrap } from "./api-client"

// Shared shape of the bulk upload endpoints (POST /panel/routes/import, /panel/das/import).
// The browser reads the Excel file and sends its rows as JSON; the backend checks every row.

/** Most rows one upload may send. */
export const IMPORT_MAX_ROWS = 5000

export type ImportRowStatus = "created" | "updated" | "unchanged" | "error"

export interface ImportRowError {
  /** The Excel row number we sent, echoed back. */
  row_number: number
  field?: string | null
  message: string
}

export interface ImportRowResult {
  row_number: number
  code: string
  status: ImportRowStatus
  /** For "updated" rows: what would change, like the change logs. */
  changes?: Record<string, { old: unknown; new: unknown }> | null
}

/** Any error means nothing was saved, also when dry_run was false. */
export interface ImportResult {
  dry_run?: boolean
  /** True only when the rows were written. */
  saved?: boolean
  created: number
  updated: number
  unchanged: number
  errors: ImportRowError[]
  rows: ImportRowResult[]
}

/**
 * Sends rows to an import endpoint. Row problems come back as data, also when the backend
 * answers them with 422 instead of 200, so the preview can list them.
 */
export async function postImport(url: string, body: object): Promise<ImportResult> {
  try {
    const res = await api.post(url, body)
    return unwrap<ImportResult>(res.data)
  } catch (error) {
    const data = axios.isAxiosError<ApiResponse<ImportResult>>(error) ? error.response?.data?.data : undefined
    if (data && Array.isArray(data.errors) && Array.isArray(data.rows)) return data
    throw error
  }
}
