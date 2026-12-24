import { RotateCcw, Search } from "lucide-react"
import { useEffect, useState } from "react"

import { DataTable, type Column } from "@/components/common/data-table"
import { FilterField } from "@/components/common/filter-field"
import { LogChanges, type LogFieldConfigs } from "@/components/common/log-changes"
import { PaginationBar } from "@/components/common/pagination-bar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { getErrorMessage } from "@/lib/api-client"
import { dhakaToday, formatDay, formatTime } from "@/lib/dhaka-time"
import { useDebouncedValue } from "@/lib/use-debounced-value"
import { useUrlFilters } from "@/lib/use-url-filters"
import { cn } from "@/lib/utils"

import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from "../constants"
import { useDaDepotOptions, useDaLogs } from "../hooks"
import type { DaLog, DaLogAction, DaLogFilters } from "../types"

const ACTIONS: { value: DaLogAction; label: string; className: string }[] = [
  { value: "created", label: "Added", className: "bg-success-soft text-success" },
  { value: "updated", label: "Changed", className: "bg-info-soft text-info" },
  { value: "locked", label: "Locked", className: "bg-danger-soft text-danger" },
  { value: "unlocked", label: "Unlocked", className: "bg-secondary text-secondary-foreground" },
  { value: "password_reset", label: "Password reset", className: "bg-warning-soft text-warning" },
]

/** Filters in the URL (?tab=history&da_code=10234&action=locked). No dates = all time. */
function useHistoryParams() {
  const { read, readDate, readPage, readPageSize, update, reset } = useUrlFilters()
  const filters: DaLogFilters = {
    da_code: read("da_code") || undefined,
    action: ACTIONS.some((a) => a.value === read("action")) ? (read("action") as DaLogAction) : undefined,
    date_from: readDate("date_from"),
    date_to: readDate("date_to"),
    page: readPage(),
    page_size: readPageSize(PAGE_SIZES, DEFAULT_PAGE_SIZE),
  }
  const rangeError =
    filters.date_from && filters.date_to && filters.date_from > filters.date_to ? "The start date must be on or before the end date." : null
  const isFiltered = !!(filters.da_code || filters.action || filters.date_from || filters.date_to)
  return { filters, rangeError, isFiltered, update, reset: () => reset({ tab: "history" }) }
}

/** Who added, changed, moved, locked or reset the password of which DA. */
export function DaHistoryCard() {
  const { filters, rangeError, isFiltered, update, reset } = useHistoryParams()
  const { data, isLoading, isFetching, error } = useDaLogs(filters, !rangeError)
  const { data: depotOptions } = useDaDepotOptions()
  const today = dhakaToday()

  // There can be hundreds of DAs, so the DA filter is a code box, not a list.
  const [daCode, setDaCode] = useState(filters.da_code ?? "")
  const debouncedCode = useDebouncedValue(daCode.trim(), 350)
  useEffect(() => {
    if (debouncedCode !== (filters.da_code ?? "")) update({ da_code: debouncedCode })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run only when the typed text settles
  }, [debouncedCode])

  /** Filter by one DA from a row click; the box shows it too. */
  function pickDa(code: string) {
    setDaCode(code)
    update({ da_code: code })
  }

  const fields: LogFieldConfigs = {
    da_name: { label: "Name" },
    mobile_no: { label: "Mobile" },
    user_type: { label: "User type" },
    designation: { label: "Designation" },
    depot_code: {
      label: "Depot",
      format: (v) => {
        const depot = depotOptions?.find((d) => d.depot_code === v)
        return depot ? `${depot.depot_code} · ${depot.depot_name}` : String(v)
      },
    },
    active: { label: "Status", format: (v) => (v ? "Active" : "Removed") },
    allow_multi_device: { label: "Phones", format: (v) => (v ? "More than one" : "One at a time") },
    is_locked: { label: "Account", format: (v) => (v ? "Locked" : "Unlocked") },
  }

  const columns: Column<DaLog>[] = [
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
      header: "DA",
      className: "w-32",
      cell: (log) => (
        <button
          type="button"
          onClick={() => pickDa(log.da_code)}
          className="cursor-pointer font-mono font-semibold hover:underline"
          title="Show only this DA"
        >
          {log.da_code}
        </button>
      ),
    },
    {
      header: "Action",
      className: "w-28",
      cell: (log) => <ActionBadge action={log.action} />,
    },
    {
      header: "What changed",
      cell: (log) => (
        <LogChanges
          changes={log.changes}
          fields={fields}
          mode={log.action === "created" ? "created" : "changed"}
          empty={log.action === "password_reset" ? "New password set. The DA must change it at next sign-in." : "—"}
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
        <p className="mt-1 text-sm text-muted-foreground">Every DA added, changed, moved, locked or unlocked, and every password reset, newest first. Passwords themselves are never logged.</p>
      </div>

      <div className="space-y-2 px-5 pb-4">
        <div className="flex flex-wrap items-end gap-3">
          <FilterField label="DA code">
            <div className="relative w-44">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                inputMode="numeric"
                value={daCode}
                onChange={(e) => setDaCode(e.target.value)}
                placeholder="e.g. 10234"
                className="pl-9 font-mono placeholder:font-sans"
              />
            </div>
          </FilterField>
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
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setDaCode("")
                reset()
              }}
              className="text-muted-foreground"
            >
              <RotateCcw className="size-3.5" /> Reset
            </Button>
          )}
        </div>
        {!filters.da_code && <p className="text-xs text-muted-foreground">Tip: click a DA code to see only their history.</p>}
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
        emptyText={isFiltered ? "No changes match these filters." : "No DA changes yet."}
        minWidth={860}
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

function ActionBadge({ action }: { action: DaLogAction }) {
  const info = ACTIONS.find((a) => a.value === action)
  return (
    <span className={cn("inline-flex rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap", info?.className ?? "bg-muted")}>
      {info?.label ?? action}
    </span>
  )
}
