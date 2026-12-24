// Shapes of the /panel/users API (backend app/modules/panel/schemas.py).

export interface PanelUserRecord {
  id: number
  /** Login name. It cannot change after create. A depot user's username is its depot code. */
  username: string
  name: string
  mobile_no: string | null
  email: string | null
  role_code: string
  role_name: string
  /** From the role: true means the user sees every depot and depot_codes is not used. */
  all_depot_access: boolean
  depot_codes: string[]
  /** false = removed. There is no delete: a removed user is kept, but cannot sign in. */
  active: boolean
  /** Locked users cannot sign in. Also true while the user has no password yet. */
  is_locked: boolean
  /** The user has to pick a new password at their next sign-in. */
  must_reset: boolean
  last_login_at: string | null
  created_by: number | null
  created_at: string
  updated_at: string
}

/** Body of PUT. It replaces everything an admin can change. */
export interface PanelUserUpdateInput {
  name: string
  mobile_no: string | null
  email: string | null
  role_code: string
  depot_codes: string[]
  active: boolean
}

/** Body of POST. The user must change this password at first sign-in. */
export interface PanelUserCreateInput extends PanelUserUpdateInput {
  username: string
  password: string
}

/** Filters of GET /panel/users. */
export interface PanelUserFilters {
  search?: string
  role_code?: string
  depot_code?: string
  active?: boolean
  page: number
  page_size: number
}

/** A role this admin may give (GET /panel/users/role-options). */
export interface RoleOption {
  role_code: string
  role_name: string
  /** true: the user sees every depot, so the form hides the depot picker. */
  all_depot_access: boolean
}

export interface DepotOption {
  depot_code: string
  depot_name: string
}

export type UserLogAction = "created" | "updated" | "locked" | "unlocked" | "password_reset"

export interface UserLog {
  id: number
  user_id: number
  action: UserLogAction
  /** Only what changed; a password reset has no fields (the password is never logged). */
  changes: Record<string, unknown>
  /** null when the admin who made the change was removed later. */
  actor_id: number | null
  actor_username: string | null
  ip_address: string | null
  created_at: string
}

export interface UserLogFilters {
  user_id?: number
  action?: UserLogAction
  date_from?: string
  date_to?: string
  page: number
  page_size: number
}
