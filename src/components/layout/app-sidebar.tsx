import { NavLink } from "react-router"

import { visibleNavigation } from "@/app/navigation"
import logoWhite from "@/assets/logo/odms-logo-white.png"
import { useMe } from "@/features/auth/hooks"
import { cn } from "@/lib/utils"

/** Left navigation: logo, then menu groups filtered by the user's permissions. */
export function AppSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { data: me } = useMe()
  const groups = visibleNavigation(me?.permissions)

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 shrink-0 items-center px-5">
        <img src={logoWhite} alt="ODMS" className="h-9 w-auto" draggable={false} />
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="px-3 pb-2 text-[11px] font-semibold tracking-[0.08em] text-sidebar-foreground/70 uppercase">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        "relative flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors outline-none focus-visible:outline-2 focus-visible:outline-ring",
                        isActive
                          ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground before:absolute before:top-2 before:bottom-2 before:-left-3 before:w-[3px] before:rounded-full before:bg-brand-red"
                          : "hover:bg-sidebar-hover hover:text-white"
                      )
                    }
                  >
                    <item.icon className="size-[18px] shrink-0" />
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/10 px-5 py-4 text-xs text-sidebar-foreground/60">
        ODMS Panel
      </div>
    </div>
  )
}
