import { RotateCcw } from "lucide-react"

import { DataTable, type Column } from "@/components/common/data-table"
import { FilterField } from "@/components/common/filter-field"
import { LogChanges, type LogFieldConfigs } from "@/components/common/log-changes"
import { PaginationBar } from "@/components/common/pagination-bar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { getErrorMessage } from "@/lib/api-client"
import { dhakaToday, formatDay, formatTime } from "@/lib/dhaka-time"
import { useUrlFilters } from "@/lib/use-url-filters"
import { cn } from "@/lib/utils"

import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from "../constants"
import { useDepotLogs, useDepots } from "../hooks"
import type { DepotLog, DepotLogAction, DepotLogFilters, DepotRecord } from "../types"

const ACTIONS: { value: DepotLogAction; label: string; className: string }[] = [
  { value: "created", label: "Added", className: "bg-success-soft text-success" },
  { value: "updated", label: "Changed", className: "bg-info-soft text-info" },
]

const coordinate = (v: unknown) => (typeof v === "number" ? v.toFixed(6) : String(v))

const FIELDS: LogFieldConfigs = {
  depot_name: { label: "Name" },
  mobile_no: { label: "Mobile" },
  email: { label: "Email" },
  latitude: { label: "Latitude", format: coordinate },
  longitude: { label: "Longitude", format: coordinate },
  active: { label: "Status", format: (v) => (v ? "Active" : "Inactive") },
  photo: { label: "Photo" },
}

/** The stored photo file names mean nothing to an admin: show "Added", "Changed" or "Removed" instead. */
function readableChanges(changes: Record<string, unknown>): Record<string, unknown> {
  const image = changes.image_path as { old: unknown; new: unknown } | undefined
  if (!image || typeof image !== "object") return changes
  const { image_path: _path, ...rest } = changes
  const what = image.old === null ? "Added" : image.new === null ? "Removed" : "Changed"
  return { ...rest, photo: { old: null, new: what } }
}

/** Filters in the URL (?tab=history&depot_code=RD28&action=updated). No dates = all time. */
function useHistoryParams() {
  const { read, readDate, readPage, readPageSize, update, reset } = useUrlFilters()
  const filters: DepotLogFilters = {
    depot_code: read("depot_code") || undefined,
    action: ACTIONS.some((a) => a.value === read("action")) ? (read("action") as DepotLogAction) : undefined,
    date_from: readDate("date_from"),
    date_to: readDate("date_to"),
    page: readPage(),
    page_size: readPageSize(PAGE_SIZES, DEFAULT_PAGE_SIZE),
  }
  const rangeError =
    filters.date_from && filters.date_to && filters.date_from > filters.date_to ? "The start date must be on or before the end date." : null
  const isFiltered = !!(filters.depot_code || filters.action || filters.date_from || filters.date_to)
  return { filters, rangeError, isFiltered, update, reset: () => reset({ tab: "history" }) }
}

/** Who added or changed which depot, and what changed. */
export function DepotHistoryCard() {
  const { filters, rangeError, isFiltered, update, reset } = useHistoryParams()
  const { data, isLoading, isFetching, error } = useDepotLogs(filters, !rangeError)
  // Logs carry only the code; names (and the depot filter) come from the depot list.
  const { data: depots } = useDepots({ page: 1, page_size: 200 })
  const today = dhakaToday()
  const depotsByCode = new Map(depots?.items.map((d) => [d.depot_code, d]))

  const columns: Column<DepotLog>[] = [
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
      header: "Depot",
      className: "w-48",
      cell: (log) => (
        <DepotCell code={log.depot_code} depot={depotsByCode.get(log.depot_code)} onPick={() => update({ depot_code: log.depot_code })} />
      ),
    },
    {
      header: "Action",
      className: "w-28",
      cell: (log) => <ActionBadge action={log.action} />,
    },
    {
      header: "What changed",
      cell: (log) => <LogChanges changes={readableChanges(log.changes)} fields={FIELDS} mode={log.action === "created" ? "created" : "changed"} />,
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
          Every depot added or changed, newest first. Changes to a depot’s panel login show in the Panel Users history.
        </p>
      </div>

      <div className="space-y-2 px-5 pb-4">
        <div className="flex flex-wrap items-end gap-3">
          <FilterField label="Depot">
            <NativeSelect className="w-56" value={filters.depot_code ?? ""} onChange={(e) => update({ depot_code: e.target.value })}>
              <option value="">All depots</option>
              {depots?.items.map((d) => (
                <option key={d.depot_code} value={d.depot_code}>
                  {d.depot_code} · {d.depot_name}
                </option>
              ))}
              {filters.depot_code && !depotsByCode.has(filters.depot_code) && <option value={filters.depot_code}>{filters.depot_code}</option>}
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
        {!filters.depot_code && <p className="text-xs text-muted-foreground">Tip: click a depot to see only its history.</p>}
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
        emptyText={isFiltered ? "No changes match these filters." : "No depot changes yet."}
        minWidth={900}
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

function DepotCell({ code, depot, onPick }: { code: string; depot: DepotRecord | undefined; onPick: () => void }) {
  return (
    <button type="button" onClick={onPick} className="group min-w-0 cursor-pointer text-left" title="Show only this depot">
      <span className="block truncate font-medium group-hover:underline">{depot?.depot_name ?? code}</span>
      <code className="block truncate font-mono text-xs text-muted-foreground">{code}</code>
    </button>
  )
}

function ActionBadge({ action }: { action: DepotLogAction }) {
  const info = ACTIONS.find((a) => a.value === action)
  return (
    <span className={cn("inline-flex rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap", info?.className ?? "bg-muted")}>
      {info?.label ?? action}
    </span>
  )
}
