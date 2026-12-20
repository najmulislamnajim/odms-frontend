import { DataTable, type Column } from "@/components/common/data-table"
import { PaginationBar } from "@/components/common/pagination-bar"
import { NativeSelect } from "@/components/ui/native-select"
import { getErrorMessage } from "@/lib/api-client"
import { formatDate, formatDateTime } from "@/lib/dhaka-time"

import { FilterField, ListFilterBar } from "../components/list-filter-bar"
import { ListCard } from "../components/list-card"
import { ResolvedFilter } from "../components/resolved-filter"
import { ResolvedBadge } from "../components/sync-status-badge"
import { PAGE_SIZES, SKIP_REASONS, skipReasonLabel } from "../constants"
import { useTransformSkips } from "../hooks"
import type { TransformSkip } from "../types"
import { parseBoolParam, useListParams } from "../use-list-params"

const COLUMNS: Column<TransformSkip>[] = [
  { header: "Invoice", cell: (s) => <span className="font-medium tabular-nums">{s.billing_doc_no}</span> },
  { header: "Customer ID", cell: (s) => <span className="tabular-nums">{s.customer_id || "—"}</span> },
  { header: "DA code", cell: (s) => <span className="tabular-nums">{s.da_code || "—"}</span> },
  { header: "Reason", cell: (s) => skipReasonLabel(s.reason) },
  { header: "Billing date", cell: (s) => formatDate(s.sync_date), className: "whitespace-nowrap" },
  { header: "Status", cell: (s) => <ResolvedBadge resolved={s.resolved} /> },
  { header: "Logged at", cell: (s) => formatDateTime(s.created_at), className: "whitespace-nowrap tabular-nums" },
]

/** Invoice skips tab: invoices the transform could not build because their customer or DA is not in ODMS. */
export function TransformSkipsTab() {
  const filters = useListParams(["reason", "resolved"] as const)
  const { reason, resolved } = filters.extras
  const blocked = !!filters.rangeError

  const query = useTransformSkips(
    {
      date_from: filters.dateFrom,
      date_to: filters.dateTo,
      page: filters.page,
      page_size: filters.pageSize,
      reason: reason || undefined,
      resolved: parseBoolParam(resolved),
    },
    !blocked
  )

  return (
    <ListCard
      title="Invoice skips"
      description="Invoices not built because their customer or DA is missing. Once the missing data arrives, the next sync builds them and marks them resolved."
    >
      <ListFilterBar
        dateFrom={filters.dateFrom}
        dateTo={filters.dateTo}
        onChange={filters.update}
        onReset={filters.reset}
        isFiltered={filters.isFiltered}
        rangeError={filters.rangeError}
      >
        <FilterField label="Reason">
          <NativeSelect className="w-44" value={reason} onChange={(e) => filters.update({ reason: e.target.value })}>
            <option value="">All reasons</option>
            {Object.entries(SKIP_REASONS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </FilterField>
        <ResolvedFilter value={resolved} onChange={(value) => filters.update({ resolved: value })} />
      </ListFilterBar>

      <DataTable
        columns={COLUMNS}
        rows={blocked ? [] : query.data?.items}
        rowKey={(s) => s.id}
        isLoading={!blocked && query.isLoading}
        isFetching={query.isFetching}
        error={blocked ? null : query.error ? getErrorMessage(query.error) : null}
        emptyText={blocked ? "Fix the date range above to see results." : "No invoice skips for these filters."}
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
