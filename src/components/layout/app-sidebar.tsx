import { NavLink } from "react-router"

import { visibleNavigation } from "@/app/navigation"
import logoMark from "@/assets/logo/odms-mark-white.png"
import logoWhite from "@/assets/logo/odms-logo-white.png"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useMe } from "@/features/auth/hooks"
import { cn } from "@/lib/utils"

interface AppSidebarProps {
  /** Icons only (desktop collapsed state). Labels move into tooltips. */
  collapsed?: boolean
  onNavigate?: () => void
}

/** Left navigation: logo, then menu groups filtered by the user's permissions. */
export function AppSidebar({ collapsed = false, onNavigate }: AppSidebarProps) {
  const { data: me } = useMe()
  const groups = visibleNavigation(me?.permissions)

  return (
    <div className="flex h-full flex-col overflow-hidden bg-sidebar text-sidebar-foreground">
      <div className={cn("flex h-16 shrink-0 items-center", collapsed ? "justify-center px-2" : "px-5")}>
        <img
          src={collapsed ? logoMark : logoWhite}
          alt="ODMS"
          className="h-9 w-auto"
          draggable={false}
        />
      </div>

      <nav className={cn("flex-1 space-y-6 overflow-x-hidden overflow-y-auto py-4", collapsed ? "px-2" : "px-3")}>
        {groups.map((group) => (
          <div key={group.label}>
            {collapsed ? (
              <div className="mx-auto mb-2 h-px w-6 bg-white/15" aria-hidden />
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
                    className={({ isActive }) =>
                      cn(
                        "relative flex h-9 items-center gap-3 rounded-md text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:outline-2 focus-visible:outline-ring",
                        collapsed ? "justify-center px-0" : "px-3",
                        isActive
                          ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground before:absolute before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-brand-red"
                          : "hover:bg-sidebar-hover hover:text-white",
                        isActive && (collapsed ? "before:-left-2" : "before:-left-3")
                      )
                    }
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

      {!collapsed && (
        <div className="shrink-0 border-t border-white/10 px-5 py-4 text-xs whitespace-nowrap text-sidebar-foreground/60">
          ODMS Panel
        </div>
      )}
    </div>
  )
}
