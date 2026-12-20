import { Fragment } from "react"
import { Link, useSearchParams } from "react-router"

import { cn } from "@/lib/utils"

import { SYNC_TABS, syncTabHref, type SyncTab } from "../sync-tabs"

// Tabs grouped under small headings, joined by a thin divider.
const GROUPS = SYNC_TABS.reduce<{ name: string; tabs: (typeof SYNC_TABS)[number][] }[]>((groups, tab) => {
  const last = groups.at(-1)
  if (last?.name === tab.group) last.tabs.push(tab)
  else groups.push({ name: tab.group, tabs: [tab] })
  return groups
}, [])

/**
 * Tab bar of the Sync page. Each tab is a link (?tab=...), so a tab can be
 * bookmarked and the back button works. The chosen date carries over: Status
 * uses one `date`, the lists use `date_from`/`date_to`.
 */
export function SyncTabsNav({ active }: { active: SyncTab }) {
  const [searchParams] = useSearchParams()

  const hrefFor = (tab: SyncTab) => {
    if (tab === active) return syncTabHref(tab, Object.fromEntries(searchParams))
    if (active === "status") {
      const date = searchParams.get("date") ?? undefined
      return syncTabHref(tab, { date_from: date, date_to: date })
    }
    const from = searchParams.get("date_from") ?? undefined
    const to = searchParams.get("date_to") ?? undefined
    if (tab === "status") return syncTabHref(tab, { date: from && from === to ? from : undefined })
    // List to list: keep the date range, drop the list's own filters.
    return syncTabHref(tab, { date_from: from, date_to: to })
  }

  return (
    <nav className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" aria-label="Sync sections">
      <div className="flex min-w-max items-end gap-1 border-b">
        {GROUPS.map((group, index) => (
          <Fragment key={group.name}>
            {index > 0 && <span className="mx-1 mb-2.5 h-5 w-px bg-border" aria-hidden />}
            <div className="flex flex-col">
              <span className="px-3 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                {group.name}
              </span>
              <div className="flex items-center">
                {group.tabs.map((tab) => {
                  const isActive = tab.id === active
                  return (
                    <Link
                      key={tab.id}
                      to={hrefFor(tab.id)}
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
            </div>
          </Fragment>
        ))}
      </div>
    </nav>
  )
}
