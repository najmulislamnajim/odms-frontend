import { createBrowserRouter, Navigate } from "react-router"

import { AppLayout } from "@/components/layout/app-layout"
import { GuestOnly, RequireAccess, RequireAuth } from "@/features/auth/components/route-guards"
import { ChangePasswordPage } from "@/features/auth/pages/change-password-page"
import { LoginPage } from "@/features/auth/pages/login-page"
import { BillingRulesPage } from "@/features/billing/pages/billing-rules-page"
import { CustomersPage } from "@/features/customers/pages/customers-page"
import { DasPage } from "@/features/das/pages/das-page"
import { DepotsPage } from "@/features/depots/pages/depots-page"
import { InvoicesPage } from "@/features/invoices/pages/invoices-page"
import { DashboardPage } from "@/features/dashboard/pages/dashboard-page"
import { ProfilePage } from "@/features/profile/pages/profile-page"
import { RoutesPage } from "@/features/routes/pages/routes-page"
import { RolesPage } from "@/features/roles/pages/roles-page"
import { UsersPage } from "@/features/users/pages/users-page"
import { SyncPage } from "@/features/sync/pages/sync-page"

import { ACCESS } from "./access"

export const router = createBrowserRouter([
  {
    element: <GuestOnly />,
    children: [{ path: "/login", element: <LoginPage /> }],
  },
  {
    element: <RequireAuth />,
    children: [
      // Full-screen page: also used right after login when a password reset is required.
      { path: "/change-password", element: <ChangePasswordPage /> },
      {
        element: <AppLayout />,
        children: [
          { path: "/", element: <DashboardPage /> },
          { path: "/profile", element: <ProfilePage /> },
          {
            element: <RequireAccess rule={ACCESS.sync} />,
            // One page; its tabs are ?tab=status|logs|customer-rejects|transform-skips.
            children: [{ path: "/sync", element: <SyncPage /> }],
          },
          {
            element: <RequireAccess rule={ACCESS.billingRules} />,
            children: [{ path: "/billing-rules", element: <BillingRulesPage /> }],
          },
          {
            element: <RequireAccess rule={ACCESS.depots} />,
            // Tabs: ?tab=history for the change history.
            children: [{ path: "/depots", element: <DepotsPage /> }],
          },
          {
            element: <RequireAccess rule={ACCESS.routes} />,
            // Tabs: ?tab=history for the change history.
            children: [{ path: "/routes", element: <RoutesPage /> }],
          },
          {
            element: <RequireAccess rule={ACCESS.das} />,
            // Tabs: ?tab=history for the change history.
            children: [{ path: "/das", element: <DasPage /> }],
          },
          {
            element: <RequireAccess rule={ACCESS.customers} />,
            children: [{ path: "/customers", element: <CustomersPage /> }],
          },
          {
            element: <RequireAccess rule={ACCESS.invoices} />,
            // Views: ?view=customers|gate-passes (default: the invoice list).
            children: [{ path: "/invoices", element: <InvoicesPage /> }],
          },
          {
            element: <RequireAccess rule={ACCESS.roles} />,
            children: [{ path: "/roles", element: <RolesPage /> }],
          },
          {
            element: <RequireAccess rule={ACCESS.panelUsers} />,
            children: [{ path: "/users", element: <UsersPage /> }],
          },
        ],
      },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
])
