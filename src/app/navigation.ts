import { Building2, FileText, LayoutDashboard, Route, Store, Truck, ReceiptText, RefreshCw, ShieldCheck, UsersRound, type LucideIcon } from "lucide-react"

import type { PanelUser } from "@/features/auth/types"

import { ACCESS, canAccess, type AccessRule } from "./access"

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  /** Who may see this item (same rule as the page's route guard). Leave empty for pages everyone can open. */
  access?: AccessRule
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

/** The sidebar menu. Add a page here and it shows for users who pass its access rule. */
export const NAVIGATION: NavGroup[] = [
  {
    label: "Quick Access",
    items: [{ label: "Dashboard", to: "/", icon: LayoutDashboard }],
  },
  {
    label: "Delivery",
    items: [{ label: "Invoices", to: "/invoices", icon: FileText, access: ACCESS.invoices }],
  },
  {
    label: "Management",
    items: [
      { label: "Depots", to: "/depots", icon: Building2, access: ACCESS.depots },
      { label: "Routes", to: "/routes", icon: Route, access: ACCESS.routes },
      { label: "DAs", to: "/das", icon: Truck, access: ACCESS.das },
      { label: "Customers", to: "/customers", icon: Store, access: ACCESS.customers },
    ],
  },
  {
    label: "Users & Access",
    items: [
      { label: "Panel Users", to: "/users", icon: UsersRound, access: ACCESS.panelUsers },
      { label: "Roles", to: "/roles", icon: ShieldCheck, access: ACCESS.roles },
    ],
  },
  {
    label: "Settings",
    items: [
      {
        label: "Billing Rules",
        to: "/billing-rules",
        icon: ReceiptText,
        access: ACCESS.billingRules,
      },
    ],
  },
  {
    label: "System",
    items: [{ label: "SAP Sync", to: "/sync", icon: RefreshCw, access: ACCESS.sync }],
  },
]

/** Menu groups the user may see, with empty groups removed. */
export function visibleNavigation(me: PanelUser | undefined): NavGroup[] {
  return NAVIGATION.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.access || canAccess(me, item.access)),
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
