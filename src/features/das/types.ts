// Shapes of the /panel/das API (backend app/modules/users/schemas.py).

export interface DaRecord {
  /** The key and the DA app login, e.g. "10234". Digits only; it cannot change. */
  da_code: string
  da_name: string
  mobile_no: string
  /** e.g. "Delivery Assistant", "Driver". */
  user_type: string | null
  /** e.g. "Sr. DA". */
  designation: string | null
  depot_code: string
  depot_name: string
  /** false = removed. There is no delete: a removed DA is kept with its history. */
  active: boolean
  /** false: the DA cannot sign in to the app until an admin sets a first password. */
  has_password: boolean
  /** Locked DAs cannot sign in. */
  is_locked: boolean
  /** The DA must pick a new password at the next sign-in. */
  must_reset: boolean
  /** true lets the DA stay signed in on more than one phone. */
  allow_multi_device: boolean
  created_at: string
  updated_at: string
}

/** Body of PUT. A different depot_code moves the DA to that depot. */
export interface DaUpdateInput {
  da_name: string
  mobile_no: string
  user_type: string | null
  designation: string | null
  depot_code: string
  active: boolean
  allow_multi_device: boolean
}

/** Body of POST. The DA must change this password at first sign-in. */
export interface DaCreateInput extends DaUpdateInput {
  da_code: string
  password: string
}

/** Filters of GET /panel/das. */
export interface DaFilters {
  /** Matches code, name or mobile. */
  search?: string
  depot_code?: string
  active?: boolean
  page: number
  page_size: number
}

/** An active depot in the user's scope (GET /panel/das/depot-options). */
export interface DaDepotOption {
  depot_code: string
  depot_name: string
}

export type DaLogAction = "created" | "updated" | "locked" | "unlocked" | "password_reset"

export interface DaLog {
  id: number
  da_code: string
  action: DaLogAction
  /** Only what changed: {field: {old, new}}. A password reset has none (the password is never logged). */
  changes: Record<string, unknown>
  /** null when the admin who made the change was removed later. */
  actor_id: number | null
  actor_username: string | null
  ip_address: string | null
  created_at: string
}

export interface DaLogFilters {
  da_code?: string
  action?: DaLogAction
  date_from?: string
  date_to?: string
  page: number
  page_size: number
}

/** One upload row for POST /panel/das/import. row_number is the Excel row, echoed back. */
export interface DaImportRow {
  row_number: number
  da_code: string
  da_name: string
  mobile_no: string
  user_type?: string
  designation?: string
  depot_code: string
  /** Left out when the file has no Status: an existing DA keeps their own. */
  active?: boolean
}
