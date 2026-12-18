import { LogOut, ShieldCheck } from "lucide-react"
import { useNavigate } from "react-router"

import { Button } from "@/components/ui/button"
import { useLogout, useMe } from "@/features/auth/hooks"

/** Temporary home page until the real layout and dashboard are built. */
export function DashboardPage() {
  const navigate = useNavigate()
  const { data: me, isLoading } = useMe()
  const logout = useLogout()

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <div className="rounded-xl border bg-card p-8 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Signed in as</p>
            <h1 className="text-2xl font-bold">{isLoading ? "Loading..." : me?.name}</h1>
            {me && (
              <p className="mt-1 text-sm text-muted-foreground">
                {me.username} · {me.role_name} · {me.all_depot_access ? "All depots" : "Selected depots"}
              </p>
            )}
          </div>
          <Button
            variant="outline"
            onClick={() => logout.mutate(undefined, { onSettled: () => navigate("/login", { replace: true }) })}
          >
            <LogOut /> Sign out
          </Button>
        </div>

        {me && (
          <div className="mt-8">
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <ShieldCheck className="size-4 text-success" /> Permissions
            </p>
            <div className="flex flex-wrap gap-2">
              {me.permissions.length === 0 && <span className="text-sm text-muted-foreground">None</span>}
              {me.permissions.map((p) => (
                <span key={p} className="rounded-md bg-info-soft px-2 py-0.5 text-xs font-semibold text-info">
                  {p}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
