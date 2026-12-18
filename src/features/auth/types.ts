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
  all_depot_access: boolean
  permissions: string[]
}
