import { NavLink } from "react-router"

import { visibleNavigation } from "@/app/navigation"
import logoColor from "@/assets/logo/odms-logo.png"
import logoMark from "@/assets/logo/odms-mark.png"
import logoMarkWhite from "@/assets/logo/odms-mark-white.png"
import logoWhite from "@/assets/logo/odms-logo-white.png"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useMe } from "@/features/auth/hooks"
import { cn } from "@/lib/utils"

interface AppSidebarProps {
  /** Icons only (desktop collapsed state). Labels move into tooltips. */
  collapsed?: boolean
  onNavigate?: () => void
}

/** Left navigation: logo, then menu groups filtered by the user's access (role, permissions, depots). */
export function AppSidebar({ collapsed = false, onNavigate }: AppSidebarProps) {
  const { data: me } = useMe()
  const groups = visibleNavigation(me)

  return (
    <div className="flex h-full flex-col overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <div className={cn("flex h-16 shrink-0 items-center", collapsed ? "justify-center px-2" : "px-5")}>
        {/* Colored logo on the white light-mode sidebar, white logo on the dark one. */}
        <img src={collapsed ? logoMark : logoColor} alt="ODMS" className="h-9 w-auto dark:hidden" draggable={false} />
        <img src={collapsed ? logoMarkWhite : logoWhite} alt="ODMS" className="hidden h-9 w-auto dark:block" draggable={false} />
      </div>

      <nav className={cn("flex-1 space-y-6 overflow-x-hidden overflow-y-auto py-4", collapsed ? "px-2" : "px-3")}>
        {groups.map((group) => (
          <div key={group.label}>
            {collapsed ? (
              <div className="mx-auto mb-2 h-px w-6 bg-sidebar-border" aria-hidden />
            ) : (
              <p className="px-3 pb-2 text-[11px] font-semibold tracking-[0.08em] whitespace-nowrap text-sidebar-foreground/70 uppercase">
                {group.label}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const link = (
                  <NavLink
                    to={item.to}
                    end
                    onClick={onNavigate}
                    aria-label={collapsed ? item.label : undefined}
                    // A plain string, not NavLink's function form: the tooltip trigger (asChild)
                    // merges className as text. NavLink sets aria-current="page" on the active link.
                    className={cn(
                      "relative flex h-9 items-center gap-3 rounded-md text-sm font-medium whitespace-nowrap transition-colors outline-none not-aria-[current=page]:hover:bg-sidebar-hover not-aria-[current=page]:hover:text-sidebar-hover-foreground focus-visible:outline-2 focus-visible:outline-ring",
                      "aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-semibold aria-[current=page]:text-sidebar-accent-foreground",
                      "aria-[current=page]:before:absolute aria-[current=page]:before:top-2 aria-[current=page]:before:bottom-2 aria-[current=page]:before:w-[3px] aria-[current=page]:before:rounded-full aria-[current=page]:before:bg-brand-red",
                      collapsed ? "justify-center px-0 aria-[current=page]:before:-left-2" : "px-3 aria-[current=page]:before:-left-3"
                    )}
                  >
                    <item.icon className="size-[18px] shrink-0" />
                    {!collapsed && item.label}
                  </NavLink>
                )

                return (
                  <li key={item.to}>
                    {collapsed ? (
                      <Tooltip>
                        <TooltipTrigger asChild>{link}</TooltipTrigger>
                        <TooltipContent side="right">{item.label}</TooltipContent>
                      </Tooltip>
                    ) : (
                      link
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div
        className={cn(
          "flex shrink-0 items-center gap-2 border-t border-sidebar-border py-4 text-xs whitespace-nowrap text-sidebar-foreground/60",
          collapsed ? "justify-center px-2" : "px-5"
        )}
      >
        {!collapsed && <span>ODMS Panel</span>}
        <span className="rounded bg-sidebar-hover px-1.5 py-0.5 text-[11px] font-semibold text-sidebar-foreground/80 tabular-nums">
          v{__APP_VERSION__}
        </span>
      </div>
    </div>
  )
}
