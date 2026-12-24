import { RotateCcw } from "lucide-react"
import { useSearchParams } from "react-router"

import { DataTable, type Column } from "@/components/common/data-table"
import { FilterField } from "@/components/common/filter-field"
import { PaginationBar } from "@/components/common/pagination-bar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { getErrorMessage } from "@/lib/api-client"
import { dhakaToday, formatDay, formatTime } from "@/lib/dhaka-time"
import { cn } from "@/lib/utils"

import { usePermissionCatalog, useRoleLogs, useRoles } from "../hooks"
import type { Role, RoleLog, RoleLogAction } from "../types"
import { RoleLogChanges } from "./log-changes"

const PAGE_SIZES = [25, 50, 100, 200] as const
const DEFAULT_PAGE_SIZE = 50
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

const ACTIONS: { value: RoleLogAction; label: string; className: string }[] = [
  { value: "created", label: "Created", className: "bg-success-soft text-success" },
  { value: "updated", label: "Changed", className: "bg-info-soft text-info" },
  { value: "deleted", label: "Deleted", className: "bg-danger-soft text-danger" },
]

/**
 * Filters live in the URL (?tab=history&role_code=...&page=2), so a filtered
 * history can be shared, refreshed or undone with the back button.
 * No dates means all time.
 */
function useHistoryParams() {
  const [searchParams, setSearchParams] = useSearchParams()
  const read = (key: string) => searchParams.get(key) ?? ""
  const readDate = (key: string) => (ISO_DATE.test(read(key)) ? read(key) : "")
  const action = ACTIONS.some((a) => a.value === read("action")) ? (read("action") as RoleLogAction) : undefined
  const sizeParam = Number(read("page_size"))

  const filters = {
    role_code: read("role_code") || undefined,
    action,
    date_from: readDate("date_from") || undefined,
    date_to: readDate("date_to") || undefined,
    page: Math.max(1, Number.parseInt(read("page"), 10) || 1),
    page_size: (PAGE_SIZES as readonly number[]).includes(sizeParam) ? sizeParam : DEFAULT_PAGE_SIZE,
  }
  // Checked here so a bad range shows a clear message instead of a 422.
  const rangeError =
    filters.date_from && filters.date_to && filters.date_from > filters.date_to
      ? "The start date must be on or before the end date."
      : null
  const isFiltered = !!(filters.role_code || filters.action || filters.date_from || filters.date_to)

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

  const reset = () => setSearchParams({ tab: "history" }, { replace: true })

  return { filters, rangeError, isFiltered, update, reset }
}

/** Who created, changed or deleted which role, and what exactly changed. */
export function RoleHistoryCard() {
  const { filters, rangeError, isFiltered, update, reset } = useHistoryParams()
  const { data, isLoading, isFetching, error } = useRoleLogs(filters, !rangeError)
  const { data: roles } = useRoles()
  const { data: catalog } = usePermissionCatalog()
  const today = dhakaToday()

  const rolesByCode = new Map(roles?.map((r) => [r.role_code, r]))
  // A deleted role is not in the list any more, but its history is: keep it pickable.
  const roleOptions = [...(roles ?? [])]
  if (filters.role_code && !rolesByCode.has(filters.role_code)) {
    roleOptions.push({ role_code: filters.role_code, role_name: filters.role_code } as Role)
  }

  const columns: Column<RoleLog>[] = [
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
      header: "Role",
      className: "w-48",
      cell: (log) => <RoleCell log={log} role={rolesByCode.get(log.role_code)} onPick={() => update({ role_code: log.role_code })} />,
    },
    {
      header: "Action",
      className: "w-28",
      cell: (log) => <ActionBadge action={log.action} />,
    },
    {
      header: "What changed",
      cell: (log) => <RoleLogChanges log={log} catalog={catalog} />,
    },
    {
      header: "By",
      className: "w-40",
      cell: (log) => (
        <div className="min-w-0">
          <p className={cn("truncate font-medium", !log.actor_username && "text-muted-foreground")}>
            {log.actor_username ?? "Unknown user"}
          </p>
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
          Every time a role is created, changed or deleted, newest first. History stays after a role is deleted.
        </p>
      </div>

      <div className="space-y-2 px-5 pb-4">
        <div className="flex flex-wrap items-end gap-3">
          <FilterField label="Role">
            <NativeSelect className="w-52" value={filters.role_code ?? ""} onChange={(e) => update({ role_code: e.target.value })}>
              <option value="">All roles</option>
              {roleOptions.map((role) => (
                <option key={role.role_code} value={role.role_code}>
                  {role.role_name}
                  {!rolesByCode.has(role.role_code) ? " (deleted)" : ""}
                </option>
              ))}
            </NativeSelect>
          </FilterField>
          <FilterField label="Action">
            <NativeSelect className="w-36" value={filters.action ?? ""} onChange={(e) => update({ action: e.target.value })}>
              <option value="">All actions</option>
              {ACTIONS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </NativeSelect>
          </FilterField>
          <FilterField label="From">
            <Input
              type="date"
              className="w-40"
              value={filters.date_from ?? ""}
              max={today}
              onChange={(e) => update({ date_from: e.target.value })}
              aria-invalid={!!rangeError}
            />
          </FilterField>
          <FilterField label="To">
            <Input
              type="date"
              className="w-40"
              value={filters.date_to ?? ""}
              max={today}
              onChange={(e) => update({ date_to: e.target.value })}
              aria-invalid={!!rangeError}
            />
          </FilterField>
          {isFiltered && (
            <Button variant="ghost" size="sm" onClick={reset} className="text-muted-foreground">
              <RotateCcw className="size-3.5" /> Reset
            </Button>
          )}
        </div>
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
        emptyText={isFiltered ? "No changes match these filters." : "No role changes yet."}
        minWidth={920}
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

/** The role's current name (or its name from the log if it was deleted). Clicking filters to that role. */
function RoleCell({ log, role, onPick }: { log: RoleLog; role: Role | undefined; onPick: () => void }) {
  const loggedName = log.changes.role_name?.new ?? log.changes.role_name?.old
  const name = role?.role_name ?? loggedName ?? log.role_code
  return (
    <button type="button" onClick={onPick} className="group min-w-0 cursor-pointer text-left" title="Show only this role">
      <span className="block truncate font-medium group-hover:underline">{name}</span>
      <span className="flex items-center gap-1.5">
        <code className="truncate font-mono text-xs text-muted-foreground">{log.role_code}</code>
        {!role && <span className="rounded bg-muted px-1 text-[10px] font-semibold text-muted-foreground uppercase">Deleted</span>}
      </span>
    </button>
  )
}

function ActionBadge({ action }: { action: RoleLogAction }) {
  const info = ACTIONS.find((a) => a.value === action)
  return (
    <span className={cn("inline-flex rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap", info?.className ?? "bg-muted")}>
      {info?.label ?? action}
    </span>
  )
}
