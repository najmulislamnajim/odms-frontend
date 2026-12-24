import { Eye, History, Pencil, Plus, Search, Trash2, Users } from "lucide-react"
import { useState, type ReactNode } from "react"
import { useNavigate } from "react-router"
import { toast } from "sonner"

import { DataTable, type Column } from "@/components/common/data-table"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useMe } from "@/features/auth/hooks"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"

import { deleteBlockReason, permissionGroups, roleLock, toUpdateInput, type RoleLock } from "../constants"
import { usePermissionCatalog, useRoles, useUpdateRole } from "../hooks"
import { rolesHistoryHref } from "../roles-tabs"
import type { PermissionInfo, Role } from "../types"
import { DeleteRoleDialog } from "./delete-role-dialog"
import { DepotAccess, RoleTags } from "./role-badges"
import { RoleFormSheet } from "./role-form-sheet"

type StatusFilter = "all" | "active" | "inactive"

/** How many permission names a row shows before "+N more". */
const PERMISSIONS_SHOWN = 3

/** The role list with search, create / edit / view, switch off and delete. */
export function RolesCard() {
  const { data: roles, isLoading, isFetching, error } = useRoles()
  const { data: catalog } = usePermissionCatalog()
  const { data: me } = useMe()
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<StatusFilter>("all")
  // The form keeps its role after closing, so it does not go blank while it slides out.
  const [form, setForm] = useState<{ open: boolean; role: Role | null; lock: RoleLock }>({ open: false, role: null, lock: null })
  const [deleting, setDeleting] = useState<Role | null>(null)

  const activeCount = roles?.filter((r) => r.active).length ?? 0
  const inactiveCount = (roles?.length ?? 0) - activeCount
  const term = search.trim().toLowerCase()
  const shown = roles?.filter(
    (r) =>
      (filter === "all" || r.active === (filter === "active")) &&
      (!term || r.role_name.toLowerCase().includes(term) || r.role_code.includes(term))
  )

  function openForm(role: Role | null) {
    setForm({ open: true, role, lock: role ? roleLock(role, me?.role_code) : null })
  }

  const columns: Column<Role>[] = [
    {
      header: "Role",
      className: "w-64",
      cell: (role) => (
        <div className={cn("min-w-0", !role.active && "opacity-60")}>
          {/* Same two lines for every role: the name, then code and tags. */}
          <p className="truncate font-medium" title={role.role_name}>
            {role.role_name}
          </p>
          <div className="mt-0.5 flex min-w-0 items-center gap-1.5">
            <code className="truncate font-mono text-xs text-muted-foreground">{role.role_code}</code>
            <RoleTags role={role} isMine={role.role_code === me?.role_code} />
          </div>
        </div>
      ),
    },
    {
      header: "Depots",
      className: "w-40",
      cell: (role) => <DepotAccess role={role} />,
    },
    {
      header: "Permissions",
      cell: (role) => <PermissionSummary role={role} catalog={catalog} />,
    },
    {
      header: "Users",
      className: "w-20",
      cell: (role) => (
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <Users className="size-3.5 text-muted-foreground" />
          {role.user_count}
        </span>
      ),
    },
    {
      header: "Active",
      className: "w-24",
      cell: (role) => <ActiveCell role={role} lock={roleLock(role, me?.role_code)} />,
    },
    {
      header: "Actions",
      className: "w-32 text-right",
      cell: (role) => {
        const locked = !!roleLock(role, me?.role_code)
        const blocked = deleteBlockReason(role)
        return (
          <div className="flex justify-end gap-1">
            <IconAction label={locked ? `View ${role.role_name}` : `Edit ${role.role_name}`} onClick={() => openForm(role)}>
              {locked ? <Eye className="size-4" /> : <Pencil className="size-4" />}
            </IconAction>
            <IconAction label={`History of ${role.role_name}`} onClick={() => navigate(rolesHistoryHref(role.role_code))}>
              <History className="size-4" />
            </IconAction>
            <IconAction
              label={`Delete ${role.role_name}`}
              onClick={() => setDeleting(role)}
              danger
              disabledReason={blocked}
            >
              <Trash2 className="size-4" />
            </IconAction>
          </div>
        )
      },
    },
  ]

  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-5 pb-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">Roles</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            A role is a set of permissions. Each panel user has one role, and gets its changes on their next action.
          </p>
        </div>
        <Button onClick={() => openForm(null)}>
          <Plus className="size-4" /> New role
        </Button>
      </div>

      {!!roles?.length && (
        <div className="flex flex-wrap items-center gap-3 px-5 pb-4">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or code"
              aria-label="Search roles"
              className="pl-9"
            />
          </div>
          <SegmentedControl
            ariaLabel="Show roles"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: <>All <Count n={roles.length} /></> },
              { value: "active", label: <>Active <Count n={activeCount} /></> },
              { value: "inactive", label: <>Inactive <Count n={inactiveCount} /></> },
            ]}
          />
        </div>
      )}

      <DataTable
        columns={columns}
        rows={shown}
        rowKey={(role) => role.role_code}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error ? getErrorMessage(error) : null}
        emptyText={term ? `No roles match "${search.trim()}".` : roles?.length ? `No ${filter} roles.` : "No roles yet."}
        minWidth={880}
      />

      <RoleFormSheet
        open={form.open}
        onOpenChange={(open) => setForm((f) => ({ ...f, open }))}
        role={form.role}
        lock={form.lock}
      />
      <DeleteRoleDialog role={deleting} onClose={() => setDeleting(null)} />
    </section>
  )
}

/** A few permission names and "+N more"; the full list is one hover away. */
function PermissionSummary({ role, catalog }: { role: Role; catalog: PermissionInfo[] | undefined }) {
  if (role.is_system) {
    return <span className="rounded-md bg-brand-red/10 px-2 py-0.5 text-xs font-semibold text-brand-red">All permissions</span>
  }
  if (!role.permissions.length) {
    return <span className="text-sm text-muted-foreground">None yet</span>
  }
  const names = permissionGroups(role.permissions, catalog)
  const rest = names.length - PERMISSIONS_SHOWN
  return (
    <div className={cn("flex flex-wrap items-center gap-1", !role.active && "opacity-60")}>
      {names.slice(0, PERMISSIONS_SHOWN).map((name) => (
        <span key={name} className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
          {name}
        </span>
      ))}
      {rest > 0 && (
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" className="cursor-default rounded-md px-1.5 py-0.5 text-xs font-medium text-muted-foreground hover:text-foreground">
              +{rest} more
            </button>
          </TooltipTrigger>
          <TooltipContent className="max-w-64">{names.slice(PERMISSIONS_SHOWN).join(", ")}</TooltipContent>
        </Tooltip>
      )}
      {catalog && (
        <span className="ml-1 text-xs text-muted-foreground tabular-nums">
          ({role.permissions.length}/{catalog.length})
        </span>
      )}
    </div>
  )
}

/**
 * Turns a role on or off from the list. PUT needs the whole role, so it sends it
 * back with the new flag. Switching off a role that has users asks first,
 * because those users lose the panel straight away.
 */
function ActiveCell({ role, lock }: { role: Role; lock: RoleLock }) {
  const updateRole = useUpdateRole()
  const [confirmOff, setConfirmOff] = useState(false)

  function save(active: boolean) {
    updateRole.mutate(
      { roleCode: role.role_code, body: { ...toUpdateInput(role), active } },
      {
        onSuccess: () => {
          toast.success(`"${role.role_name}" is ${active ? "active" : "inactive"}`)
          setConfirmOff(false)
        },
        onError: (error) => toast.error("Could not change the role", { description: getErrorMessage(error) }),
      }
    )
  }

  const toggle = (
    <Switch
      checked={role.active}
      disabled={!!lock || updateRole.isPending}
      aria-label={role.active ? `Switch off ${role.role_name}` : `Switch on ${role.role_name}`}
      onCheckedChange={(active) => (!active && role.user_count > 0 ? setConfirmOff(true) : save(active))}
    />
  )

  return (
    <>
      {lock ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={0} className="inline-flex rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
              {toggle}
            </span>
          </TooltipTrigger>
          <TooltipContent>{lock === "system" ? "The system role is always active" : "You cannot change your own role"}</TooltipContent>
        </Tooltip>
      ) : (
        toggle
      )}

      <AlertDialog open={confirmOff} onOpenChange={(open) => !open && !updateRole.isPending && setConfirmOff(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Switch off "{role.role_name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              {role.user_count} user{role.user_count === 1 ? "" : "s"} with this role will not be able to sign in or use the
              panel until it is switched on again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updateRole.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={(e) => {
                e.preventDefault()
                save(false)
              }}
              disabled={updateRole.isPending}
            >
              {updateRole.isPending ? "Switching off..." : "Switch off"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

/** Icon button with a tooltip. When it is off, the tooltip says why. */
function IconAction({
  label,
  onClick,
  danger,
  disabledReason,
  children,
}: {
  label: string
  onClick: () => void
  danger?: boolean
  disabledReason?: string | null
  children: ReactNode
}) {
  const disabled = !!disabledReason
  const button = (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={cn("text-muted-foreground", danger ? "hover:text-danger" : "hover:text-foreground")}
    >
      {children}
    </Button>
  )
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* A disabled button gets no pointer events, so the wrapper shows the tooltip. */}
        {disabled ? (
          <span tabIndex={0} aria-label={`${label}: ${disabledReason}`} className="inline-flex rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
            {button}
          </span>
        ) : (
          button
        )}
      </TooltipTrigger>
      <TooltipContent className="max-w-64">{disabledReason ?? label.split(" ")[0]}</TooltipContent>
    </Tooltip>
  )
}

function Count({ n }: { n: number }) {
  return <span className="rounded bg-background/70 px-1.5 text-xs tabular-nums text-muted-foreground">{n}</span>
}

