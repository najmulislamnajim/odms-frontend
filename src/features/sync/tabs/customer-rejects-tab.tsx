import { DataTable, type Column } from "@/components/common/data-table"
import { PaginationBar } from "@/components/common/pagination-bar"
import { getErrorMessage } from "@/lib/api-client"
import { formatDate, formatDateTime } from "@/lib/dhaka-time"

import { ListFilterBar } from "../components/list-filter-bar"
import { ListCard } from "../components/list-card"
import { ResolvedFilter } from "../components/resolved-filter"
import { ResolvedBadge } from "../components/sync-status-badge"
import { PAGE_SIZES, rejectReasonLabel } from "../constants"
import { useCustomerRejects } from "../hooks"
import type { CustomerReject } from "../types"
import { parseBoolParam, useListParams } from "../use-list-params"

const COLUMNS: Column<CustomerReject>[] = [
  { header: "Customer ID", cell: (r) => <span className="font-medium tabular-nums">{r.customer_id}</span> },
  { header: "Shop name", cell: (r) => r.shop_name || <span className="text-muted-foreground">—</span> },
  { header: "Route code", cell: (r) => <span className="tabular-nums">{r.route_code || "—"}</span> },
  { header: "Reason", cell: (r) => rejectReasonLabel(r.reason) },
  { header: "Sync date", cell: (r) => formatDate(r.sync_date), className: "whitespace-nowrap" },
  { header: "Status", cell: (r) => <ResolvedBadge resolved={r.resolved} /> },
  { header: "Logged at", cell: (r) => formatDateTime(r.created_at), className: "whitespace-nowrap tabular-nums" },
]

/** Customer rejects tab: customers SAP sent whose route ODMS does not know, so they were not loaded. */
export function CustomerRejectsTab() {
  const filters = useListParams(["resolved"] as const)
  const { resolved } = filters.extras
  const blocked = !!filters.rangeError

  const query = useCustomerRejects(
    {
      date_from: filters.dateFrom,
      date_to: filters.dateTo,
      page: filters.page,
      page_size: filters.pageSize,
      resolved: parseBoolParam(resolved),
    },
    !blocked
  )

  return (
    <ListCard
      title="Customer rejects"
      description="Customers not loaded because their route is not in ODMS. Add the route; the next customer sync marks them resolved."
    >
      <ListFilterBar
        dateFrom={filters.dateFrom}
        dateTo={filters.dateTo}
        onChange={filters.update}
        onReset={filters.reset}
        isFiltered={filters.isFiltered}
        rangeError={filters.rangeError}
      >
        <ResolvedFilter value={resolved} onChange={(value) => filters.update({ resolved: value })} />
      </ListFilterBar>

      <DataTable
        columns={COLUMNS}
        rows={blocked ? [] : query.data?.items}
        rowKey={(r) => r.id}
        isLoading={!blocked && query.isLoading}
        isFetching={query.isFetching}
        error={blocked ? null : query.error ? getErrorMessage(query.error) : null}
        emptyText={blocked ? "Fix the date range above to see results." : "No customer rejects for these filters."}
        minWidth={860}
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
