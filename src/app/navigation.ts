import { Building2, FileText, LayoutDashboard, Route, Store, Truck, ReceiptText, RefreshCw, ShieldCheck, UsersRound, type LucideIcon } from "lucide-react"

import { PERMISSIONS } from "./permissions"

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  /** Permission from /me needed to see this item. Leave empty for pages everyone can open. */
  permission?: string
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

/** The sidebar menu. Add a page here and it shows for users who have its permission. */
export const NAVIGATION: NavGroup[] = [
  {
    label: "Quick Access",
    items: [{ label: "Dashboard", to: "/", icon: LayoutDashboard }],
  },
  {
    label: "Delivery",
    items: [{ label: "Invoices", to: "/invoices", icon: FileText, permission: PERMISSIONS.INVOICE_VIEW }],
  },
  {
    label: "Management",
    items: [
      { label: "Depots", to: "/depots", icon: Building2, permission: PERMISSIONS.DEPOT_MANAGE },
      { label: "Routes", to: "/routes", icon: Route, permission: PERMISSIONS.ROUTE_MANAGE },
      { label: "DAs", to: "/das", icon: Truck, permission: PERMISSIONS.DA_MANAGE },
      { label: "Customers", to: "/customers", icon: Store, permission: PERMISSIONS.CUSTOMER_VIEW },
    ],
  },
  {
    label: "Users & Access",
    items: [
      { label: "Panel Users", to: "/users", icon: UsersRound, permission: PERMISSIONS.PANEL_USERS_MANAGE },
      { label: "Roles", to: "/roles", icon: ShieldCheck, permission: PERMISSIONS.ROLES_MANAGE },
    ],
  },
  {
    label: "Settings",
    items: [
      {
        label: "Billing Rules",
        to: "/billing-rules",
        icon: ReceiptText,
        permission: PERMISSIONS.BILLING_RULE_MANAGE,
      },
    ],
  },
  {
    label: "System",
    items: [{ label: "SAP Sync", to: "/sync", icon: RefreshCw, permission: PERMISSIONS.SYNC_RUN }],
  },
]

/** Menu groups the user may see, with empty groups removed. */
export function visibleNavigation(permissions: string[] = []): NavGroup[] {
  return NAVIGATION.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.permission || permissions.includes(item.permission)),
  })).filter((group) => group.items.length > 0)
}

/**
 * Header title for a path: the menu item, or a page outside the menu.
 * Menu pages show only their own name; the sidebar group stays in the sidebar.
 */
export function pageTitle(pathname: string): { group?: string; title: string } {
  for (const group of NAVIGATION) {
    const item = group.items.find((i) => i.to === pathname)
    if (item) return { title: item.label }
  }
  if (pathname === "/profile") return { group: "Account", title: "My profile" }
  return { title: "ODMS Panel" }
}
