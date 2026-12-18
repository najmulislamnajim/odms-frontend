import { Menu } from "lucide-react"
import { useEffect, useState } from "react"
import { Outlet, useLocation } from "react-router"

import { pageTitle } from "@/app/navigation"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"

import { AppSidebar } from "./app-sidebar"
import { UserMenu } from "./user-menu"

/** Shell for every signed-in page: sidebar, header with user menu, page content. */
export function AppLayout() {
  const { pathname } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const { group, title } = pageTitle(pathname)

  useEffect(() => {
    document.title = `${title} · ODMS Panel`
  }, [title])

  return (
    <div className="flex h-svh overflow-hidden bg-background">
      {/* Fixed sidebar on large screens. */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <AppSidebar />
      </aside>

      {/* Slide-in sidebar on small screens. */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 border-0 p-0 [&>button]:text-white">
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
          <div className="min-w-0 flex-1">
            {group && <p className="text-xs font-medium text-muted-foreground">{group}</p>}
            <h1 className="truncate text-base leading-tight font-bold sm:text-lg">{title}</h1>
          </div>
          <UserMenu />
        </header>

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
