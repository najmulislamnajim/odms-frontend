import {
  Eye,
  History,
  KeyRound,
  Lock,
  LockOpen,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  UserCheck,
  UserX,
} from "lucide-react"
import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router"

import { DataTable, type Column } from "@/components/common/data-table"
import { FilterField } from "@/components/common/filter-field"
import { PaginationBar } from "@/components/common/pagination-bar"
import { SelectBox } from "@/components/common/select-box"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { UserAvatar } from "@/components/user-avatar"
import { useMe } from "@/features/auth/hooks"
import type { PanelUser } from "@/features/auth/types"
import { getErrorMessage } from "@/lib/api-client"
import { depotSelectOptions } from "@/lib/depot-options"
import { formatDay, formatTime } from "@/lib/dhaka-time"
import { useDebouncedValue } from "@/lib/use-debounced-value"
import { cn } from "@/lib/utils"

import { DEFAULT_PAGE_SIZE, DEPOT_ROLE_CODE, PAGE_SIZES, userAccess } from "../constants"
import { useDepotOptions, useRoleOptions, useUsers } from "../hooks"
import type { PanelUserFilters, PanelUserRecord } from "../types"
import { usersHistoryHref } from "../users-tabs"
import { AccountActionDialog, type AccountAction } from "./account-dialogs"
import { UserStatus, UserTags } from "./user-badges"
import { UserFormSheet } from "./user-form-sheet"

/** How many depot codes a row shows before "+N". */
const DEPOTS_SHOWN = 3

/**
 * Filters live in the URL (?search=...&role_code=...&page=2), so a filtered list
 * can be shared or refreshed, and the back button undoes a filter.
 */
function useUserListParams() {
  const [searchParams, setSearchParams] = useSearchParams()
  const read = (key: string) => searchParams.get(key) ?? ""
  const sizeParam = Number(read("page_size"))
  const status = read("status")

  const filters: PanelUserFilters = {
    search: read("search") || undefined,
    role_code: read("role_code") || undefined,
    depot_code: read("depot_code") || undefined,
    active: status === "active" ? true : status === "removed" ? false : undefined,
    page: Math.max(1, Number.parseInt(read("page"), 10) || 1),
    page_size: (PAGE_SIZES as readonly number[]).includes(sizeParam) ? sizeParam : DEFAULT_PAGE_SIZE,
  }

  /** Change some filters. Any change except paging goes back to page 1. Empty values are removed. */
  function update(changes: Record<string, string | number | undefined>) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [key, value] of Object.entries(changes)) {
          if (value === undefined || value === "") next.delete(key)
          else next.set(key, String(value))
        }
        if (!("page" in changes)) next.delete("page")
        return next
      },
      { replace: true }
    )
  }

  const isFiltered = !!(filters.search || filters.role_code || filters.depot_code || status)
  return { filters, status, isFiltered, update, reset: () => setSearchParams({}, { replace: true }) }
}

/** Panel users with search and filters, create / edit, and account actions. */
export function UsersCard() {
  const { filters, status, isFiltered, update, reset } = useUserListParams()
  const { data, isLoading, isFetching, error } = useUsers(filters)
  const { data: me } = useMe()
  const { data: roleOptions } = useRoleOptions()
  const { data: depotOptions } = useDepotOptions()
  const navigate = useNavigate()

  // The box updates at once; the URL (and the request) follow when typing pauses.
  const [search, setSearch] = useState(filters.search ?? "")
  const debouncedSearch = useDebouncedValue(search.trim(), 350)
  useEffect(() => {
    if (debouncedSearch !== (filters.search ?? "")) update({ search: debouncedSearch })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run only when the typed text settles
  }, [debouncedSearch])

  const [form, setForm] = useState<{ open: boolean; user: PanelUserRecord | null }>({ open: false, user: null })
  const [action, setAction] = useState<AccountAction | null>(null)

  const columns: Column<PanelUserRecord>[] = [
    {
      header: "User",
      className: "w-64",
      cell: (user) => {
        const access = userAccess(user, me)
        return (
          <div className={cn("flex min-w-0 items-start gap-3", !user.active && "opacity-60")}>
            <UserAvatar name={user.name} className="mt-0.5 size-8 text-xs" />
            {/* Same two lines for every user: the name, then username and tags. Tags never push the name around. */}
            <div className="min-w-0">
              <p className="truncate font-medium" title={user.name}>
                {user.name}
              </p>
              <div className="mt-0.5 flex min-w-0 items-center gap-1.5">
                <code className="truncate font-mono text-xs text-muted-foreground">{user.username}</code>
                <UserTags isSelf={access.isSelf} isSystemUser={access.isSystemUser} isDepotUser={access.isDepotUser} />
              </div>
            </div>
          </div>
        )
      },
    },
    {
      header: "Contact",
      className: "w-48",
      cell: (user) => (
        <div className="min-w-0 text-sm">
          <p className={cn("tabular-nums", !user.mobile_no && "text-muted-foreground")}>{user.mobile_no ?? "—"}</p>
          {user.email && <p className="truncate text-xs text-muted-foreground">{user.email}</p>}
        </div>
      ),
    },
    {
      header: "Role and depots",
      cell: (user) => <RoleAndDepots user={user} />,
    },
    {
      header: "Status",
      className: "w-40",
      cell: (user) => <UserStatus active={user.active} locked={user.is_locked} mustReset={user.must_reset} />,
    },
    {
      header: "Last sign-in",
      className: "w-36",
      cell: (user) =>
        user.last_login_at ? (
          <div className="whitespace-nowrap">
            <p>{formatDay(user.last_login_at)}</p>
            <p className="text-xs text-muted-foreground tabular-nums">{formatTime(user.last_login_at)}</p>
          </div>
        ) : (
          <span className="text-muted-foreground">Never</span>
        ),
    },
    {
      header: "Actions",
      className: "w-24 text-right",
      cell: (user) => (
        <RowActions
          user={user}
          me={me}
          onEdit={() => setForm({ open: true, user })}
          onHistory={() => navigate(usersHistoryHref(user.id))}
          onAction={setAction}
        />
      ),
    },
  ]

  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-5 pb-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">Panel users</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            People who sign in to this panel. Each has one role and, unless the role sees every depot, a list of depots.
          </p>
        </div>
        <Button onClick={() => setForm({ open: true, user: null })}>
          <Plus className="size-4" /> New user
        </Button>
      </div>

      <div className="flex flex-wrap items-end gap-3 px-5 pb-4">
        <FilterField label="Search">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, username or mobile"
              className="pl-9"
            />
          </div>
        </FilterField>
        <FilterField label="Role">
          <SelectBox
            searchable
            className="w-48"
            value={filters.role_code ?? ""}
            onValueChange={(value) => update({ role_code: value })}
            searchPlaceholder="Search role"
            emptyText="No role found."
            options={[
              { value: "", label: "All roles" },
              ...(roleOptions ?? []).map((r) => ({ value: r.role_code, label: r.role_name })),
              // Depot users are made by the system, so the depot role is not in the options to give.
              { value: DEPOT_ROLE_CODE, label: "Depot users" },
              ...(filters.role_code && filters.role_code !== DEPOT_ROLE_CODE && !roleOptions?.some((r) => r.role_code === filters.role_code)
                ? [{ value: filters.role_code, label: filters.role_code }]
                : []),
            ]}
          />
        </FilterField>
        <FilterField label="Depot">
          <SelectBox
            searchable
            className="w-56"
            value={filters.depot_code ?? ""}
            onValueChange={(value) => update({ depot_code: value })}
            searchPlaceholder="Search depot code or name"
            emptyText="No depot found."
            options={[{ value: "", label: "All depots" }, ...depotSelectOptions(depotOptions ?? [])]}
          />
        </FilterField>
        <FilterField label="Status">
          <SelectBox
            className="w-32"
            value={status}
            onValueChange={(value) => update({ status: value })}
            options={[
              { value: "", label: "All" },
              { value: "active", label: "Active" },
              { value: "removed", label: "Removed" },
            ]}
          />
        </FilterField>
        {isFiltered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("")
              reset()
            }}
            className="text-muted-foreground"
          >
            <RotateCcw className="size-3.5" /> Reset
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        rows={data?.items}
        rowKey={(user) => user.id}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error ? getErrorMessage(error) : null}
        emptyText={isFiltered ? "No users match these filters." : "No panel users yet."}
        minWidth={1000}
      />
      <PaginationBar
        pagination={data?.pagination}
        onPageChange={(page) => update({ page })}
        pageSizes={PAGE_SIZES}
        onPageSizeChange={(size) => update({ page_size: size })}
      />

      <UserFormSheet open={form.open} onOpenChange={(open) => setForm((f) => ({ ...f, open }))} user={form.user} />
      <AccountActionDialog action={action} onClose={() => setAction(null)} />
    </section>
  )
}

/** Role name, then "All depots" or the first few depot codes. */
function RoleAndDepots({ user }: { user: PanelUserRecord }) {
  const rest = user.depot_codes.length - DEPOTS_SHOWN
  return (
    <div className={cn("min-w-0", !user.active && "opacity-60")}>
      <p className="font-medium">{user.role_name}</p>
      {user.all_depot_access ? (
        <p className="text-xs text-muted-foreground">All depots</p>
      ) : user.depot_codes.length ? (
        <p className="flex flex-wrap items-center gap-1 pt-0.5">
          {user.depot_codes.slice(0, DEPOTS_SHOWN).map((code) => (
            <span key={code} className="rounded bg-secondary px-1.5 py-px font-mono text-[11px] font-semibold text-secondary-foreground">
              {code}
            </span>
          ))}
          {rest > 0 && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button type="button" className="cursor-default px-1 text-xs text-muted-foreground hover:text-foreground">
                  +{rest} more
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-64">{user.depot_codes.slice(DEPOTS_SHOWN).join(", ")}</TooltipContent>
            </Tooltip>
          )}
        </p>
      ) : (
        <p className="text-xs text-warning">No depots</p>
      )}
    </div>
  )
}

/** Edit (or view) button, and a menu with history and the account actions. */
function RowActions({
  user,
  me,
  onEdit,
  onHistory,
  onAction,
}: {
  user: PanelUserRecord
  me: PanelUser | undefined
  onEdit: () => void
  onHistory: () => void
  onAction: (action: AccountAction) => void
}) {
  const access = userAccess(user, me)
  const blocked = access.accountActionsReason
  const editLabel = access.readOnlyReason ? `View ${user.name}` : `Edit ${user.name}`

  return (
    <div className="flex justify-end gap-1">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={editLabel} onClick={onEdit} className="text-muted-foreground hover:text-foreground">
            {access.readOnlyReason ? <Eye className="size-4" /> : <Pencil className="size-4" />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{access.readOnlyReason ? "View" : "Edit"}</TooltipContent>
      </Tooltip>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`More for ${user.name}`} className="text-muted-foreground hover:text-foreground">
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onSelect={onHistory}>
            <History /> Change history
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {blocked && <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">{blocked}</DropdownMenuLabel>}
          <DropdownMenuItem disabled={!!blocked} onSelect={() => onAction({ kind: "reset-password", user })}>
            <KeyRound /> Reset password
          </DropdownMenuItem>
          {user.is_locked ? (
            <DropdownMenuItem disabled={!!blocked} onSelect={() => onAction({ kind: "unlock", user })}>
              <LockOpen /> Unlock account
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem disabled={!!blocked} onSelect={() => onAction({ kind: "lock", user })}>
              <Lock /> Lock account
            </DropdownMenuItem>
          )}
          {user.active ? (
            <DropdownMenuItem variant="destructive" disabled={!!blocked} onSelect={() => onAction({ kind: "deactivate", user })}>
              <UserX /> Remove user
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem disabled={!!blocked} onSelect={() => onAction({ kind: "activate", user })}>
              <UserCheck /> Switch on again
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
