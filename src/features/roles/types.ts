// Shapes of the /panel/permissions and /panel/roles API (backend app/modules/panel/schemas.py).

/** One permission a role can be given, for the tick boxes on the role form. */
export interface PermissionInfo {
  /** e.g. "billing_rule.manage". Matches the backend Permission StrEnum. */
  code: string
  label: string
  /** The part of the code before the dot, e.g. "billing_rule". */
  group: string
}

export interface Role {
  /** The key, a lowercase slug like "hub-dhaka". It cannot change after create. */
  role_code: string
  role_name: string
  /** true: users of this role see every depot. false: only the depots given to each user. */
  all_depot_access: boolean
  /** The one built-in system role: read-only, and it always has every permission. */
  is_system: boolean
  /** The one built-in depot role: cannot be deleted and sees only its own depot. */
  is_depot: boolean
  /** Users of an inactive role cannot use the panel. */
  active: boolean
  permissions: string[]
  user_count: number
  created_at: string
  updated_at: string
}

/** Body of PUT. It replaces the name, the flags and the whole permission list. */
export interface RoleUpdateInput {
  role_name: string
  all_depot_access: boolean
  active: boolean
  permissions: string[]
}

/** Body of POST. */
export interface RoleCreateInput extends RoleUpdateInput {
  role_code: string
}

/** What a role log row records (backend LogAction). */
export type RoleLogAction = "created" | "updated" | "deleted"

/** A field that changed: on create `old` is null, on delete `new` is null. */
export interface FieldChange<T = unknown> {
  old: T | null
  new: T | null
}

/** Only the parts that changed. A save that changes nothing writes no log. */
export interface RoleLogChanges {
  role_name?: FieldChange<string>
  all_depot_access?: FieldChange<boolean>
  active?: FieldChange<boolean>
  permissions?: { added: string[]; removed: string[] }
  /** Fields the backend may add later; shown as plain old -> new. */
  [field: string]: unknown
}

export interface RoleLog {
  id: number
  role_code: string
  action: RoleLogAction
  changes: RoleLogChanges
  /** null when the user who made the change was removed later. */
  actor_id: number | null
  actor_username: string | null
  ip_address: string | null
  created_at: string
}

/** Filters of GET /panel/role-logs. Dates are Bangladesh days, both ends included. */
export interface RoleLogFilters {
  role_code?: string
  action?: RoleLogAction
  date_from?: string
  date_to?: string
  page: number
  page_size: number
}
