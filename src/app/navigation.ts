import { LayoutDashboard, type LucideIcon } from "lucide-react"

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  /** Permission from /me needed to see this item. Leave empty for pages everyone can open. */
  permission?: string
}

export interface NavGroup {
  /** Heading shown above the items. Leave empty for top-level items like Dashboard. */
  label?: string
  items: NavItem[]
}

/** The sidebar menu. Add a page here and it shows for users who have its permission. */
export const NAVIGATION: NavGroup[] = [
  {
    items: [{ label: "Dashboard", to: "/", icon: LayoutDashboard }],
  },
]

/** Menu groups the user may see, with empty groups removed. */
export function visibleNavigation(permissions: string[] = []): NavGroup[] {
  return NAVIGATION.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.permission || permissions.includes(item.permission)),
  })).filter((group) => group.items.length > 0)
}

/** Header title for a path: the menu item, or a page outside the menu. */
export function pageTitle(pathname: string): { group?: string; title: string } {
  for (const group of NAVIGATION) {
    const item = group.items.find((i) => i.to === pathname)
    if (item) return { group: group.label, title: item.label }
  }
  if (pathname === "/profile") return { group: "Account", title: "My profile" }
  return { title: "ODMS Panel" }
}
