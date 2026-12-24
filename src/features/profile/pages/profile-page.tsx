import { Building2, KeyRound, ShieldCheck, UserRound } from "lucide-react"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import { UserAvatar } from "@/components/user-avatar"
import { useMe } from "@/features/auth/hooks"

/** "resource.action" -> "Resource: action", e.g. "da.manage" -> "Da: manage". */
function permissionLabel(code: string) {
  const [resource, action] = code.split(".")
  const name = resource.replace(/_/g, " ")
  return action ? `${name.charAt(0).toUpperCase()}${name.slice(1)}: ${action.replace(/_/g, " ")}` : code
}

export function ProfilePage() {
  const { data: me, isLoading, isError } = useMe()

  if (isLoading) return <div className="p-6 text-sm text-muted-foreground">Loading profile...</div>
  if (isError || !me) return <div className="p-6 text-sm text-danger">Could not load your profile.</div>

  const details = [
    { icon: UserRound, label: "Username", value: me.username },
    { icon: ShieldCheck, label: "Role", value: `${me.role_name} (${me.role_code})` },
    { icon: Building2, label: "Depot access", value: me.all_depot_access ? "All depots" : "Assigned depots only" },
  ]

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Identity card with a navy band, like the sidebar. */}
      <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <div className="relative h-24 bg-brand-navy dark:bg-sidebar">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(232,12,75,0.35),transparent_45%)]" />
        </div>
        <div className="relative px-6 pb-6">
          <UserAvatar name={me.name} className="-mt-10 size-20 border-4 border-card text-2xl" />
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold">{me.name}</h2>
              <p className="text-sm text-muted-foreground">
                @{me.username} · {me.role_name}
              </p>
            </div>
            <Button variant="outline" asChild>
              <Link to="/change-password">
                <KeyRound /> Change password
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <section className="rounded-xl border bg-card p-6 shadow-sm">
          <h3 className="mb-4 text-base font-semibold">Account</h3>
          <dl className="space-y-4">
            {details.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
                  <dd className="truncate text-sm font-semibold">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </section>

        <section className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold">Permissions</h3>
            <span className="text-xs font-medium text-muted-foreground">{me.permissions.length} granted</span>
          </div>
          {me.permissions.length === 0 ? (
            <p className="text-sm text-muted-foreground">This role has no panel permissions yet.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {me.permissions.map((p) => (
                <li
                  key={p}
                  title={p}
                  className="inline-flex items-center gap-1.5 rounded-md bg-info-soft px-2.5 py-1 text-xs font-semibold text-info"
                >
                  <span className="size-1.5 rounded-full bg-current" />
                  {permissionLabel(p)}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
