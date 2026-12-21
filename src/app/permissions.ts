/**
 * Permission codes the panel checks. They must match the backend
 * Permission StrEnum (app/modules/panel/permissions.py); /me sends the user's list.
 */
export const PERMISSIONS = {
  SYNC_RUN: "sync.run",
  BILLING_RULE_MANAGE: "billing_rule.manage",
} as const

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]
