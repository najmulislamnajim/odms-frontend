import { ShieldOff } from "lucide-react"
import { Link, Navigate, Outlet, useLocation } from "react-router"

import { accessDeniedReason, type AccessRule } from "@/app/access"
import { Button } from "@/components/ui/button"
import { useMe } from "@/features/auth/hooks"

import { useAuthStore } from "@/stores/auth-store"

/** Pages for signed-in users. Others go to /login and come back after. */
export function RequireAuth() {
  const location = useLocation()
  const accessToken = useAuthStore((s) => s.accessToken)
  const mustReset = useAuthStore((s) => s.mustReset)

  if (!accessToken) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  // The backend blocks everything until a temporary password is changed.
  if (mustReset && location.pathname !== "/change-password") {
    return <Navigate to="/change-password" replace />
  }
  return <Outlet />
}

/** Pages only for signed-out users (login). Signed-in users go home. */
export function GuestOnly() {
  const accessToken = useAuthStore((s) => s.accessToken)
  const mustReset = useAuthStore((s) => s.mustReset)

  if (accessToken) return <Navigate to={mustReset ? "/change-password" : "/"} replace />
  return <Outlet />
}

/**
 * Pages with an access rule (permission, system admin only, depot count).
 * The sidebar already hides them, but a user can still type the URL, so the
 * page itself says "no access" instead of failing with API errors.
 * The backend checks the same rule on every call anyway.
 */
export function RequireAccess({ rule }: { rule: AccessRule }) {
  const { data: me, isLoading } = useMe()

  if (isLoading) return <div className="p-6 text-sm text-muted-foreground">Loading...</div>
  const reason = accessDeniedReason(me, rule)
  if (reason) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-20 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-danger-soft text-danger">
          <ShieldOff className="size-6" />
        </span>
        <h2 className="text-lg font-bold">You don't have access to this page</h2>
        <p className="text-sm text-muted-foreground">{reason}</p>
        <Button asChild variant="outline" className="mt-2">
          <Link to="/">Back to dashboard</Link>
        </Button>
      </div>
    )
  }
  return <Outlet />
}
