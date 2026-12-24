import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react"
import { useEffect, useState } from "react"
import { Outlet, useLocation } from "react-router"

import { pageTitle } from "@/app/navigation"
import { ThemeToggle } from "@/components/theme/theme-toggle"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { useUiStore } from "@/stores/ui-store"

import { AppSidebar } from "./app-sidebar"
import { BdClock } from "./bd-clock"
import { UserMenu } from "./user-menu"

/** Shell for every signed-in page: sidebar, header with clock and user menu, page content. */
export function AppLayout() {
  const { pathname } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const collapsed = useUiStore((s) => s.sidebarCollapsed)
  const toggleSidebar = useUiStore((s) => s.toggleSidebar)
  const { group, title } = pageTitle(pathname)

  useEffect(() => {
    document.title = `${title} · ODMS Panel`
  }, [title])

  return (
    <TooltipProvider delayDuration={150}>
      <div className="flex h-svh overflow-hidden bg-background">
        {/* Sidebar on large screens: full width or icons only. */}
        <aside
          className={cn(
            "hidden shrink-0 transition-[width] duration-200 ease-out motion-reduce:transition-none lg:block",
            collapsed ? "w-[72px]" : "w-64"
          )}
        >
          <AppSidebar collapsed={collapsed} />
        </aside>

        {/* Slide-in sidebar on small screens. */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="w-72 border-0 p-0 [&>button]:text-sidebar-foreground">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SheetDescription className="sr-only">Main navigation</SheetDescription>
            <AppSidebar onNavigate={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 shrink-0 items-center gap-3 border-b bg-card px-4 sm:px-6">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="size-5" />
            </Button>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="hidden text-muted-foreground lg:inline-flex"
                  aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  aria-pressed={collapsed}
                  onClick={toggleSidebar}
                >
                  {collapsed ? <PanelLeftOpen className="size-5" /> : <PanelLeftClose className="size-5" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{collapsed ? "Expand sidebar" : "Collapse sidebar"}</TooltipContent>
            </Tooltip>

            <div className="min-w-0 flex-1">
              {group && <p className="text-xs font-medium text-muted-foreground">{group}</p>}
              <h1 className="truncate text-base leading-tight font-bold sm:text-lg">{title}</h1>
            </div>
            <BdClock />
            <ThemeToggle />
            <UserMenu />
          </header>

          <main className="flex-1 overflow-y-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </TooltipProvider>
  )
}
