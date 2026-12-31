import { createBrowserRouter, Navigate } from "react-router"

import { AppLayout } from "@/components/layout/app-layout"
import { GuestOnly, RequireAuth, RequirePermission } from "@/features/auth/components/route-guards"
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

import { PERMISSIONS } from "./permissions"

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
            element: <RequirePermission permission={PERMISSIONS.SYNC_RUN} />,
            // One page; its tabs are ?tab=status|logs|customer-rejects|transform-skips.
            children: [{ path: "/sync", element: <SyncPage /> }],
          },
          {
            element: <RequirePermission permission={PERMISSIONS.BILLING_RULE_MANAGE} />,
            children: [{ path: "/billing-rules", element: <BillingRulesPage /> }],
          },
          {
            element: <RequirePermission permission={PERMISSIONS.DEPOT_MANAGE} />,
            // Tabs: ?tab=history for the change history.
            children: [{ path: "/depots", element: <DepotsPage /> }],
          },
          {
            element: <RequirePermission permission={PERMISSIONS.ROUTE_MANAGE} />,
            // Tabs: ?tab=history for the change history.
            children: [{ path: "/routes", element: <RoutesPage /> }],
          },
          {
            element: <RequirePermission permission={PERMISSIONS.DA_MANAGE} />,
            // Tabs: ?tab=history for the change history.
            children: [{ path: "/das", element: <DasPage /> }],
          },
          {
            element: <RequirePermission permission={PERMISSIONS.CUSTOMER_VIEW} />,
            children: [{ path: "/customers", element: <CustomersPage /> }],
          },
          {
            element: <RequirePermission permission={PERMISSIONS.INVOICE_VIEW} />,
            // Views: ?view=customers|gate-passes (default: the invoice list).
            children: [{ path: "/invoices", element: <InvoicesPage /> }],
          },
          {
            element: <RequirePermission permission={PERMISSIONS.ROLES_MANAGE} />,
            children: [{ path: "/roles", element: <RolesPage /> }],
          },
          {
            element: <RequirePermission permission={PERMISSIONS.PANEL_USERS_MANAGE} />,
            children: [{ path: "/users", element: <UsersPage /> }],
          },
        ],
      },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
])
