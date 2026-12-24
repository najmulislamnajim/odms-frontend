import type { PermissionInfo, Role, RoleUpdateInput } from "./types"

// Limits the backend checks too (RoleCreate / RoleUpdate); the form shows them before saving.
export const ROLE_CODE_MIN = 2
export const ROLE_CODE_MAX = 30
export const ROLE_NAME_MAX = 50
/** Lowercase words joined by single dashes, e.g. "hub-dhaka". Same as the backend. */
export const ROLE_CODE_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

/** Readable names for permission groups. A group the panel does not know yet shows its code tidied up. */
const GROUP_LABELS: Record<string, string> = {
  roles: "Roles",
  panel_users: "Panel users",
  da: "DAs",
  depot: "Depots",
  delivery: "Delivery",
  day_close: "Day close",
  notice: "Notices",
  email: "Email",
  sync: "SAP sync",
  billing_rule: "Billing rules",
}

export function groupLabel(group: string): string {
  if (GROUP_LABELS[group]) return GROUP_LABELS[group]
  const words = group.replace(/_/g, " ")
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** Short names of a role's permissions for the list, e.g. ["Roles", "SAP sync"], in catalog order. */
export function permissionGroups(codes: string[], catalog: PermissionInfo[] | undefined): string[] {
  const groups = catalog
    ? catalog.filter((p) => codes.includes(p.code)).map((p) => p.group)
    : codes.map((code) => code.split(".")[0])
  return [...new Set(groups)].map(groupLabel)
}

/**
 * Turns a role name into a role code: "Hub Dhaka 09" -> "hub-dhaka-09".
 * Used to fill the code while a new role's name is typed.
 */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, ROLE_CODE_MAX)
    .replace(/-+$/, "")
}

/** Why a role cannot be changed from the panel, or null when it can. The backend refuses both. */
export type RoleLock = "system" | "own" | null

export function roleLock(role: Role, myRoleCode: string | undefined): RoleLock {
  if (role.is_system) return "system"
  if (role.role_code === myRoleCode) return "own"
  return null
}

export const LOCK_REASONS: Record<Exclude<RoleLock, null>, string> = {
  system: "The system role is built in. It always has every permission and cannot be changed.",
  own: "This is your own role. Another admin has to change it, so nobody can give themselves more access.",
}

/** Why the delete button is off, or null when the role can be deleted. */
export function deleteBlockReason(role: Role): string | null {
  if (role.is_system || role.is_depot) return "Built-in role, it cannot be deleted"
  if (role.user_count > 0) {
    return `${role.user_count} user${role.user_count === 1 ? "" : "s"} still ${role.user_count === 1 ? "has" : "have"} this role. Move them first.`
  }
  return null
}

/** The PUT body for a role we already have, e.g. to switch it on or off. */
export function toUpdateInput(role: Role): RoleUpdateInput {
  return {
    role_name: role.role_name,
    // The depot role is always "own depot only"; the backend refuses anything else.
    all_depot_access: role.is_depot ? false : role.all_depot_access,
    active: role.active,
    permissions: [...role.permissions],
  }
}
