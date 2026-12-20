import { DataTable, type Column } from "@/components/common/data-table"
import { PaginationBar } from "@/components/common/pagination-bar"
import { NativeSelect } from "@/components/ui/native-select"
import { getErrorMessage } from "@/lib/api-client"
import { formatDate, formatDateTime, formatDuration } from "@/lib/dhaka-time"

import { DetailsChips } from "../components/details-chips"
import { FilterField, ListFilterBar } from "../components/list-filter-bar"
import { ListCard } from "../components/list-card"
import { SyncStatusBadge } from "../components/sync-status-badge"
import { PAGE_SIZES, STATUS_LABELS, SYNC_STEPS, stepLabel } from "../constants"
import { useSyncLogs } from "../hooks"
import type { SyncLog, SyncStatus } from "../types"
import { useListParams } from "../use-list-params"

const STATUSES: SyncStatus[] = ["running", "success", "partial", "failed"]

const COLUMNS: Column<SyncLog>[] = [
  {
    header: "Step",
    cell: (log) => <span className="font-medium">{stepLabel(log.sync_type)}</span>,
  },
  { header: "Sync date", cell: (log) => formatDate(log.sync_date), className: "whitespace-nowrap" },
  { header: "Status", cell: (log) => <SyncStatusBadge status={log.status} /> },
  { header: "Started", cell: (log) => formatDateTime(log.started_at), className: "whitespace-nowrap tabular-nums" },
  {
    header: "Took",
    cell: (log) => (log.ended_at ? formatDuration(log.started_at, log.ended_at) : "—"),
    className: "whitespace-nowrap tabular-nums",
  },
  {
    header: "Result",
    cell: (log) =>
      log.error_message ? (
        <p className="line-clamp-3 max-w-md text-xs text-danger [overflow-wrap:anywhere]" title={log.error_message}>
          {log.error_message}
        </p>
      ) : (
        <DetailsChips details={log.details} />
      ),
    className: "min-w-64",
  },
]

/** Run history tab: every sync step run in a date range, newest first. */
export function LogsTab() {
  const filters = useListParams(["sync_type", "status"] as const)
  const { sync_type, status } = filters.extras

  // A bad date range is never sent; its message shows instead of rows.
  const blocked = !!filters.rangeError
  const query = useSyncLogs(
    {
      date_from: filters.dateFrom,
      date_to: filters.dateTo,
      page: filters.page,
      page_size: filters.pageSize,
      sync_type: sync_type || undefined,
      status: (STATUSES as string[]).includes(status) ? (status as SyncStatus) : undefined,
    },
    !blocked
  )

  return (
    <ListCard title="Run history" description="Each sync step that ran, newest first. Failed steps show their error.">
      <ListFilterBar
        dateFrom={filters.dateFrom}
        dateTo={filters.dateTo}
        onChange={filters.update}
        onReset={filters.reset}
        isFiltered={filters.isFiltered}
        rangeError={filters.rangeError}
      >
        <FilterField label="Step">
          <NativeSelect className="w-40" value={sync_type} onChange={(e) => filters.update({ sync_type: e.target.value })}>
            <option value="">All steps</option>
            {SYNC_STEPS.map((step) => (
              <option key={step} value={step}>
                {stepLabel(step)}
              </option>
            ))}
          </NativeSelect>
        </FilterField>
        <FilterField label="Status">
          <NativeSelect className="w-36" value={status} onChange={(e) => filters.update({ status: e.target.value })}>
            <option value="">All</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </NativeSelect>
        </FilterField>
      </ListFilterBar>

      <DataTable
        columns={COLUMNS}
        rows={blocked ? [] : query.data?.items}
        rowKey={(log) => log.id}
        isLoading={!blocked && query.isLoading}
        isFetching={query.isFetching}
        error={blocked ? null : query.error ? getErrorMessage(query.error) : null}
        emptyText={blocked ? "Fix the date range above to see results." : "No sync runs for these filters."}
        minWidth={880}
      />
      {!blocked && (
        <PaginationBar
          pagination={query.data?.pagination}
          onPageChange={(page) => filters.update({ page })}
          pageSizes={PAGE_SIZES}
          onPageSizeChange={(size) => filters.update({ page_size: size })}
        />
      )}
    </ListCard>
  )
}
