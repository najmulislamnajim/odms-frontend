import { Link } from "react-router"

import { cn } from "@/lib/utils"

export interface PageTab<T extends string> {
  id: T
  label: string
  /** Where the tab goes, e.g. "/users?tab=history". */
  to: string
}

/** Tab bar at the top of a page. Each tab is a link, so it can be bookmarked and the back button works. */
export function PageTabs<T extends string>({ tabs, active, label }: { tabs: PageTab<T>[]; active: T; label: string }) {
  return (
    <nav aria-label={label}>
      <div className="flex items-end gap-1 border-b">
        {tabs.map((tab) => {
          const isActive = tab.id === active
          return (
            <Link
              key={tab.id}
              to={tab.to}
              replace
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "-mb-px inline-flex h-9 items-center border-b-2 px-3 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-ring",
                isActive
                  ? "border-primary font-semibold text-primary"
                  : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
              )}
            >
              {tab.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
