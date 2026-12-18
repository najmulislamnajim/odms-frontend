import { Navigate, Outlet, useLocation } from "react-router"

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
