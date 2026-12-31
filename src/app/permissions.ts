/**
 * Permission codes the panel checks. They must match the backend
 * Permission StrEnum (app/modules/panel/permissions.py); /me sends the user's list.
 * Roles, Panel Users and Billing Rules have no permission: only the system admin
 * opens them (see ACCESS in ./access.ts).
 */
export const PERMISSIONS = {
  SYNC_RUN: "sync.run",
  DEPOT_MANAGE: "depot.manage",
  ROUTE_MANAGE: "route.manage",
  DA_MANAGE: "da.manage",
  CUSTOMER_VIEW: "customer.view",
  INVOICE_VIEW: "invoice.view",
} as const

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]
