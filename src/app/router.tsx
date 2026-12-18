import { createBrowserRouter, Navigate } from "react-router"

import { GuestOnly, RequireAuth } from "@/features/auth/components/route-guards"
import { ChangePasswordPage } from "@/features/auth/pages/change-password-page"
import { LoginPage } from "@/features/auth/pages/login-page"
import { DashboardPage } from "@/features/dashboard/pages/dashboard-page"

export const router = createBrowserRouter([
  {
    element: <GuestOnly />,
    children: [{ path: "/login", element: <LoginPage /> }],
  },
  {
    element: <RequireAuth />,
    children: [
      { path: "/", element: <DashboardPage /> },
      { path: "/change-password", element: <ChangePasswordPage /> },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
])
