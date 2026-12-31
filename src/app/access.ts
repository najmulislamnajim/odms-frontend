import type { PanelUser } from "@/features/auth/types"

import { PERMISSIONS } from "./permissions"

/**
 * Who may open a panel page. Every condition that is set must hold.
 * The backend checks the same rules on every call; these only hide menus
 * and show a friendly "no access" page instead of API errors.
 */
export interface AccessRule {
  /** Permission code from /me (role permission list). */
  permission?: string
  /** Only the system admin role (no permission can open it). */
  systemOnly?: boolean
  /** Only users who see every depot (system admin, all-depot roles like admin). */
  allDepots?: boolean
  /** Only users who see more than one depot (all-depot, or two or more assigned). */
  manyDepots?: boolean
}

/** Access rules per page. The sidebar and the route guards both read these. */
export const ACCESS = {
  invoices: { permission: PERMISSIONS.INVOICE_VIEW },
  depots: { permission: PERMISSIONS.DEPOT_MANAGE, manyDepots: true },
  routes: { permission: PERMISSIONS.ROUTE_MANAGE },
  das: { permission: PERMISSIONS.DA_MANAGE },
  customers: { permission: PERMISSIONS.CUSTOMER_VIEW },
  panelUsers: { systemOnly: true },
  roles: { systemOnly: true },
  billingRules: { systemOnly: true },
  sync: { permission: PERMISSIONS.SYNC_RUN, allDepots: true },
} satisfies Record<string, AccessRule>

/** True when the user passes every condition of the rule. */
export function canAccess(me: PanelUser | undefined, rule: AccessRule): boolean {
  return accessDeniedReason(me, rule) === null
}

/** Why the user can't open a page, or null when they can. Shown on the "no access" page. */
export function accessDeniedReason(me: PanelUser | undefined, rule: AccessRule): string | null {
  if (!me) return "Sign in again to open this page."
  if (rule.systemOnly && !me.is_system) return "Only a system admin can open this page."
  if (rule.allDepots && !(me.is_system || me.all_depot_access)) {
    return "Only users with access to all depots can open this page."
  }
  if (rule.manyDepots && !me.has_many_depots) {
    return "This page is for users who look after more than one depot."
  }
  if (rule.permission && !me.permissions.includes(rule.permission)) {
    return "Ask a system admin to give your role this permission."
  }
  return null
}
