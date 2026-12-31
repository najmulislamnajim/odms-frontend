/** POST /panel/auth/login response data. */
export interface LoginResponse {
  access_token: string
  refresh_token: string
  token_type: string
  must_reset: boolean
}

/** GET /panel/auth/me response data. */
export interface PanelUser {
  id: number
  username: string
  name: string
  role_code: string
  role_name: string
  /** The system admin role: the only one that sees Panel Users, Roles and Billing Rules. */
  is_system: boolean
  all_depot_access: boolean
  /** All-depot role, or two or more assigned depots. Needed for the Depots page. */
  has_many_depots: boolean
  permissions: string[]
}
