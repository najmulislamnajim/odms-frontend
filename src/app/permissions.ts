/**
 * Permission codes the panel checks. They must match the backend
 * Permission StrEnum (app/modules/panel/permissions.py); /me sends the user's list.
 */
export const PERMISSIONS = {
  ROLES_MANAGE: "roles.manage",
  PANEL_USERS_MANAGE: "panel_users.manage",
  SYNC_RUN: "sync.run",
  BILLING_RULE_MANAGE: "billing_rule.manage",
  DEPOT_MANAGE: "depot.manage",
  ROUTE_MANAGE: "route.manage",
  DA_MANAGE: "da.manage",
  CUSTOMER_VIEW: "customer.view",
  INVOICE_VIEW: "invoice.view",
} as const

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]
