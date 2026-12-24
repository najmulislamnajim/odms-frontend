import { RotateCcw, X } from "lucide-react"
import { useSearchParams } from "react-router"

import { DataTable, type Column } from "@/components/common/data-table"
import { FilterField } from "@/components/common/filter-field"
import { LogChanges, type LogFieldConfigs } from "@/components/common/log-changes"
import { PaginationBar } from "@/components/common/pagination-bar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { getErrorMessage } from "@/lib/api-client"
import { dhakaToday, formatDay, formatTime } from "@/lib/dhaka-time"
import { cn } from "@/lib/utils"

import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from "../constants"
import { useDepotOptions, useRoleOptions, useUserLogs, useUsers } from "../hooks"
import type { PanelUserRecord, UserLog, UserLogAction, UserLogFilters } from "../types"

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

const ACTIONS: { value: UserLogAction; label: string; className: string }[] = [
  { value: "created", label: "Created", className: "bg-success-soft text-success" },
  { value: "updated", label: "Changed", className: "bg-info-soft text-info" },
  { value: "locked", label: "Locked", className: "bg-danger-soft text-danger" },
  { value: "unlocked", label: "Unlocked", className: "bg-secondary text-secondary-foreground" },
  { value: "password_reset", label: "Password reset", className: "bg-warning-soft text-warning" },
]

/** Filters in the URL (?tab=history&user_id=12&action=locked), so a filtered history can be shared. No dates = all time. */
function useHistoryParams() {
  const [searchParams, setSearchParams] = useSearchParams()
  const read = (key: string) => searchParams.get(key) ?? ""
  const readDate = (key: string) => (ISO_DATE.test(read(key)) ? read(key) : undefined)
  const sizeParam = Number(read("page_size"))
  const userId = Number.parseInt(read("user_id"), 10)

  const filters: UserLogFilters = {
    user_id: userId > 0 ? userId : undefined,
    action: ACTIONS.some((a) => a.value === read("action")) ? (read("action") as UserLogAction) : undefined,
    date_from: readDate("date_from"),
    date_to: readDate("date_to"),
    page: Math.max(1, Number.parseInt(read("page"), 10) || 1),
    page_size: (PAGE_SIZES as readonly number[]).includes(sizeParam) ? sizeParam : DEFAULT_PAGE_SIZE,
  }
  const rangeError =
    filters.date_from && filters.date_to && filters.date_from > filters.date_to
      ? "The start date must be on or before the end date."
      : null
  const isFiltered = !!(filters.user_id || filters.action || filters.date_from || filters.date_to)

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

  return { filters, rangeError, isFiltered, update, reset: () => setSearchParams({ tab: "history" }, { replace: true }) }
}

/** Who created or changed which panel user, locked or unlocked them, or reset their password. */
export function UserHistoryCard() {
  const { filters, rangeError, isFiltered, update, reset } = useHistoryParams()
  const { data, isLoading, isFetching, error } = useUserLogs(filters, !rangeError)
  // Logs carry only the user's id; names come from the user list (one big page is plenty here).
  const { data: users } = useUsers({ page: 1, page_size: 200 })
  const { data: roleOptions } = useRoleOptions()
  const { data: depotOptions } = useDepotOptions()
  const today = dhakaToday()

  const usersById = new Map(users?.items.map((u) => [u.id, u]))
  const pickedUser = filters.user_id ? usersById.get(filters.user_id) : undefined

  const fields: LogFieldConfigs = {
    name: { label: "Name" },
    mobile_no: { label: "Mobile" },
    email: { label: "Email" },
    role_code: {
      label: "Role",
      format: (v) => roleOptions?.find((r) => r.role_code === v)?.role_name ?? String(v),
    },
    depot_codes: {
      label: "Depots",
      item: (code) => {
        const depot = depotOptions?.find((d) => d.depot_code === code)
        return depot ? `${code} · ${depot.depot_name}` : code
      },
    },
    active: { label: "Status", format: (v) => (v ? "Active" : "Removed") },
    is_locked: { label: "Account", format: (v) => (v ? "Locked" : "Unlocked") },
  }

  const columns: Column<UserLog>[] = [
    {
      header: "When",
      className: "w-36",
      cell: (log) => (
        <div className="whitespace-nowrap">
          <p className="font-medium">{formatDay(log.created_at)}</p>
          <p className="text-xs text-muted-foreground tabular-nums">{formatTime(log.created_at)}</p>
        </div>
      ),
    },
    {
      header: "User",
      className: "w-48",
      cell: (log) => <UserCell userId={log.user_id} user={usersById.get(log.user_id)} onPick={() => update({ user_id: log.user_id })} />,
    },
    {
      header: "Action",
      className: "w-32",
      cell: (log) => <ActionBadge action={log.action} />,
    },
    {
      header: "What changed",
      cell: (log) => (
        <LogChanges
          changes={log.changes}
          fields={fields}
          mode={log.action === "created" ? "created" : "changed"}
          empty={log.action === "password_reset" ? "New password set. The user must change it at next sign-in." : "—"}
        />
      ),
    },
    {
      header: "By",
      className: "w-40",
      cell: (log) => (
        <div className="min-w-0">
          <p className={cn("truncate font-medium", !log.actor_username && "text-muted-foreground")}>{log.actor_username ?? "Unknown user"}</p>
          {log.ip_address && <p className="truncate font-mono text-xs text-muted-foreground">{log.ip_address}</p>}
        </div>
      ),
    },
  ]

  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="px-5 pt-5 pb-4">
        <h2 className="text-base font-semibold">Change history</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Every new user, change, lock, unlock and password reset, newest first. Passwords themselves are never logged.
        </p>
      </div>

      <div className="space-y-2 px-5 pb-4">
        <div className="flex flex-wrap items-end gap-3">
          {filters.user_id && (
            <FilterField label="User">
              <span className="inline-flex h-9 items-center gap-2 rounded-md border bg-secondary pr-1 pl-3 text-sm font-medium text-secondary-foreground">
                {pickedUser ? `${pickedUser.name} (${pickedUser.username})` : `User #${filters.user_id}`}
                <button
                  type="button"
                  onClick={() => update({ user_id: undefined })}
                  aria-label="Show all users"
                  className="flex size-7 cursor-pointer items-center justify-center rounded hover:bg-background/60"
                >
                  <X className="size-3.5" />
                </button>
              </span>
            </FilterField>
          )}
          <FilterField label="Action">
            <NativeSelect className="w-40" value={filters.action ?? ""} onChange={(e) => update({ action: e.target.value })}>
              <option value="">All actions</option>
              {ACTIONS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </NativeSelect>
          </FilterField>
          <FilterField label="From">
            <Input type="date" className="w-40" value={filters.date_from ?? ""} max={today} onChange={(e) => update({ date_from: e.target.value })} aria-invalid={!!rangeError} />
          </FilterField>
          <FilterField label="To">
            <Input type="date" className="w-40" value={filters.date_to ?? ""} max={today} onChange={(e) => update({ date_to: e.target.value })} aria-invalid={!!rangeError} />
          </FilterField>
          {isFiltered && (
            <Button variant="ghost" size="sm" onClick={reset} className="text-muted-foreground">
              <RotateCcw className="size-3.5" /> Reset
            </Button>
          )}
        </div>
        {!filters.user_id && <p className="text-xs text-muted-foreground">Tip: click a user's name to see only their history.</p>}
        {rangeError && (
          <p className="text-sm text-danger" role="alert">
            {rangeError}
          </p>
        )}
      </div>

      <DataTable
        columns={columns}
        rows={rangeError ? [] : data?.items}
        rowKey={(log) => log.id}
        isLoading={isLoading && !rangeError}
        isFetching={isFetching}
        error={error ? getErrorMessage(error) : null}
        emptyText={isFiltered ? "No changes match these filters." : "No user changes yet."}
        minWidth={940}
      />
      {!rangeError && (
        <PaginationBar
          pagination={data?.pagination}
          onPageChange={(page) => update({ page })}
          pageSizes={PAGE_SIZES}
          onPageSizeChange={(size) => update({ page_size: size })}
        />
      )}
    </section>
  )
}

function UserCell({ userId, user, onPick }: { userId: number; user: PanelUserRecord | undefined; onPick: () => void }) {
  return (
    <button type="button" onClick={onPick} className="group min-w-0 cursor-pointer text-left" title="Show only this user">
      <span className="block truncate font-medium group-hover:underline">{user?.name ?? `User #${userId}`}</span>
      {user && <code className="block truncate font-mono text-xs text-muted-foreground">{user.username}</code>}
    </button>
  )
}

function ActionBadge({ action }: { action: UserLogAction }) {
  const info = ACTIONS.find((a) => a.value === action)
  return (
    <span className={cn("inline-flex rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap", info?.className ?? "bg-muted")}>
      {info?.label ?? action}
    </span>
  )
}
