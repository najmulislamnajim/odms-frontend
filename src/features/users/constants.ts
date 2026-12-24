import type { PanelUser } from "@/features/auth/types"

import type { PanelUserRecord, PanelUserUpdateInput } from "./types"

// Limits the backend checks too (PanelUserCreate / PanelUserUpdate); the form shows them before saving.
export const USERNAME_MIN = 3
export const USERNAME_MAX = 50
export const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/
export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 128
export const NAME_MAX = 100
export const MOBILE_PATTERN = /^\+?[0-9]{6,20}$/
export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
export const EMAIL_MAX = 254

export const PAGE_SIZES = [25, 50, 100, 200] as const
export const DEFAULT_PAGE_SIZE = 50

/**
 * Codes of the two built-in roles. Migrations seed them with these codes and
 * the API never lets them change, so the panel can tell system and depot users apart.
 */
export const SYSTEM_ROLE_CODE = "system-admin"
export const DEPOT_ROLE_CODE = "depot"

/** What the signed-in admin may do with one user. Mirrors the backend rules, so no button leads to a 403. */
export interface UserAccess {
  isSelf: boolean
  isDepotUser: boolean
  isSystemUser: boolean
  /** Set when the admin cannot change this user at all (with the reason). */
  readOnlyReason: string | null
  /** Set when the role cannot be changed (with the reason). */
  roleLockReason: string | null
  /** Set when lock, unlock, reset password and deactivate are off (with the reason). */
  accountActionsReason: string | null
}

export function userAccess(user: PanelUserRecord, me: PanelUser | undefined): UserAccess {
  const isSelf = user.id === me?.id
  const isDepotUser = user.role_code === DEPOT_ROLE_CODE
  const isSystemUser = user.role_code === SYSTEM_ROLE_CODE
  const readOnlyReason =
    isSystemUser && me?.role_code !== SYSTEM_ROLE_CODE ? "Only a system admin can change a system admin." : null
  let roleLockReason: string | null = null
  if (isSelf) roleLockReason = "You cannot change your own role."
  else if (isDepotUser) roleLockReason = "Depot users always have the depot role and their own depot."
  return {
    isSelf,
    isDepotUser,
    isSystemUser,
    readOnlyReason,
    roleLockReason,
    accountActionsReason: readOnlyReason ?? (isSelf ? "Not for your own account. Use change password in your profile." : null),
  }
}

/** The PUT body for a user we already have, e.g. to switch them off. */
export function toUpdateInput(user: PanelUserRecord): PanelUserUpdateInput {
  return {
    name: user.name,
    mobile_no: user.mobile_no,
    email: user.email,
    role_code: user.role_code,
    depot_codes: [...user.depot_codes],
    active: user.active,
  }
}

/**
 * A random 12-character password for "Generate": letters and digits only,
 * without look-alikes (0/O, 1/l/I), so it is easy to read out to the user.
 */
export function generatePassword(length = 12): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"
  const bytes = crypto.getRandomValues(new Uint32Array(length))
  return Array.from(bytes, (b) => chars[b % chars.length]).join("")
}
