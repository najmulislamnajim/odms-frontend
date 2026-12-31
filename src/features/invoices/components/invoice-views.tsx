import { DataTable, type Column, type SortState } from "@/components/common/data-table"
import { PaginationBar } from "@/components/common/pagination-bar"
import { getErrorMessage } from "@/lib/api-client"
import { formatDate } from "@/lib/dhaka-time"
import type { FilterChanges } from "@/lib/use-url-filters"

import { GROUP_INVOICE_LIMIT, PAGE_SIZES, amount, formatCount, formatTaka } from "../constants"
import { rememberCustomer } from "../customer-labels"
import { useInvoices, useInvoicesByCustomer, useInvoicesByGatePass } from "../hooks"
import type { CustomerInvoiceGroup, GatePassInvoiceGroup, InvoiceFilters } from "../types"
import { FilterLink } from "./filter-link"
import { invoiceColumns, type InvoiceColumnId } from "./invoice-columns"
import { MoneyCell, ProgressCount } from "./invoice-status"

interface ViewProps {
  filters: InvoiceFilters
  sort: SortState
  onSortChange: (sort: SortState) => void
  onFilter: (changes: FilterChanges) => void
  isFiltered: boolean
}

function emptyText(isFiltered: boolean, what: string) {
  return isFiltered ? `No ${what} match these filters.` : `No ${what} today yet.`
}

/** The default view: one row per invoice. */
export function InvoiceListView({ filters, sort, onSortChange, onFilter, isFiltered }: ViewProps) {
  const { data, isLoading, isFetching, error } = useInvoices(filters)
  return (
    <>
      <DataTable
        columns={invoiceColumns(onFilter)}
        rows={data?.items}
        rowKey={(inv) => inv.billing_doc_no}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error ? getErrorMessage(error) : null}
        emptyText={emptyText(isFiltered, "invoices")}
        minWidth={1080}
        sort={sort}
        onSortChange={onSortChange}
      />
      <PaginationBar
        pagination={data?.pagination}
        onPageChange={(page) => onFilter({ page })}
        pageSizes={PAGE_SIZES}
        onPageSizeChange={(size) => onFilter({ page_size: size })}
      />
    </>
  )
}

/** The invoices under an opened customer or gate pass: the page's filters plus that group. */
function GroupInvoices({ filters, extra, hide, onFilter }: { filters: InvoiceFilters; extra: Partial<InvoiceFilters>; hide: InvoiceColumnId[]; onFilter: (changes: FilterChanges) => void }) {
  const { data, isLoading, isFetching, error } = useInvoices({
    ...filters,
    ...extra,
    sort_by: "date",
    sort_order: "desc",
    page: 1,
    page_size: GROUP_INVOICE_LIMIT,
  })
  const total = data?.pagination.total ?? 0
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <DataTable
        columns={invoiceColumns(onFilter, hide)}
        rows={data?.items}
        rowKey={(inv) => inv.billing_doc_no}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error ? getErrorMessage(error) : null}
        emptyText="No invoices."
        minWidth={900}
      />
      {total > GROUP_INVOICE_LIMIT && (
        <p className="border-t px-5 py-2 text-xs text-muted-foreground">
          Showing the latest {GROUP_INVOICE_LIMIT} of {formatCount(total)} invoices. Narrow the dates to see the rest.
        </p>
      )}
    </div>
  )
}

/** Money columns shared by the customer and gate pass views. */
function totalColumns<T extends CustomerInvoiceGroup | GatePassInvoiceGroup>(): Column<T>[] {
  return [
    { header: "Value", sortKey: "value", className: "w-32 text-right", cell: (g) => <MoneyCell value={g.invoice_value} /> },
    {
      header: "Collected",
      className: "w-36 text-right",
      cell: (g) => (
        <MoneyCell value={g.cash_collection_value} tone="success" note={amount(g.return_value) > 0 ? `${formatTaka(g.return_value)} returned` : undefined} />
      ),
    },
    { header: "Due", sortKey: "due", className: "w-28 text-right", cell: (g) => <MoneyCell value={g.due_value} tone="danger" /> },
  ]
}

/** One row per customer with how many invoices they have; open a row to see them. */
export function CustomerGroupsView({ filters, sort, onSortChange, onFilter, isFiltered }: ViewProps) {
  const { data, isLoading, isFetching, error } = useInvoicesByCustomer(filters)
  const columns: Column<CustomerInvoiceGroup>[] = [
    {
      header: "Customer",
      sortKey: "customer",
      cell: (g) => (
        <div className="min-w-0">
          <FilterLink
            title="Show only this customer"
            onClick={() => {
              rememberCustomer(g.customer_id, g.shop_name)
              onFilter({ customer_id: g.customer_id })
            }}
          >
            <span className="block truncate font-medium group-hover:underline">{g.shop_name}</span>
          </FilterLink>
          <p className="truncate text-xs text-muted-foreground">
            <code className="font-mono font-semibold">{g.customer_id}</code>
            {g.customer_name && ` · ${g.customer_name}`}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            <button
              type="button"
              className="cursor-pointer hover:text-foreground hover:underline"
              title="Show only this route"
              onClick={() => onFilter({ depot_code: g.depot_code, route_code: g.route_code })}
            >
              {g.route_name} ({g.route_code})
            </button>
            {` · ${g.depot_name}`}
          </p>
        </div>
      ),
    },
    {
      header: "Invoices",
      sortKey: "invoice_count",
      className: "w-24 text-right",
      cell: (g) => <span className="text-base font-semibold tabular-nums">{formatCount(g.invoice_count)}</span>,
    },
    {
      header: "Progress",
      className: "w-36",
      cell: (g) => (
        <div className="space-y-1.5">
          <ProgressCount label="Delivered" done={g.delivered_count} total={g.invoice_count} />
          <ProgressCount label="Collected" done={g.collected_count} total={g.invoice_count} />
        </div>
      ),
    },
    ...totalColumns<CustomerInvoiceGroup>(),
  ]
  return (
    <>
      <DataTable
        columns={columns}
        rows={data?.items}
        rowKey={(g) => g.customer_id}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error ? getErrorMessage(error) : null}
        emptyText={emptyText(isFiltered, "customers with invoices")}
        minWidth={1040}
        sort={sort}
        onSortChange={onSortChange}
        expandLabel={(g) => `invoices of ${g.shop_name}`}
        renderExpanded={(g) => <GroupInvoices filters={filters} extra={{ customer_id: g.customer_id }} hide={["customer", "route"]} onFilter={onFilter} />}
      />
      <PaginationBar
        pagination={data?.pagination}
        onPageChange={(page) => onFilter({ page })}
        pageSizes={PAGE_SIZES}
        onPageSizeChange={(size) => onFilter({ page_size: size })}
      />
    </>
  )
}

/** One row per gate pass (a DA's load for a day); open a row to see its invoices. */
export function GatePassGroupsView({ filters, sort, onSortChange, onFilter, isFiltered }: ViewProps) {
  const { data, isLoading, isFetching, error } = useInvoicesByGatePass(filters)
  const columns: Column<GatePassInvoiceGroup>[] = [
    {
      header: "Gate pass",
      sortKey: "date",
      className: "w-44",
      cell: (g) => (
        <div>
          <code className="block font-mono font-semibold">{g.gate_pass_no}</code>
          <span className="block text-xs text-muted-foreground tabular-nums">{formatDate(g.billing_date)}</span>
          <span className="block truncate text-xs text-muted-foreground">{g.vehicle_no ? `Vehicle ${g.vehicle_no}` : "No vehicle"}</span>
        </div>
      ),
    },
    {
      header: "DA",
      cell: (g) => (
        <FilterLink title="Search this DA's invoices" onClick={() => onFilter({ search: g.da_code })}>
          <span className="block truncate font-medium group-hover:underline">{g.da_name}</span>
          <span className="block truncate text-xs text-muted-foreground">
            <code className="font-mono">{g.da_code}</code> · {g.depot_name}
          </span>
        </FilterLink>
      ),
    },
    {
      header: "Invoices",
      sortKey: "invoice_count",
      className: "w-24 text-right",
      cell: (g) => (
        <div className="text-right">
          <p className="text-base font-semibold tabular-nums">{formatCount(g.invoice_count)}</p>
          <p className="text-xs whitespace-nowrap text-muted-foreground">
            {formatCount(g.customer_count)} shop{g.customer_count === 1 ? "" : "s"}
          </p>
        </div>
      ),
    },
    {
      header: "Progress",
      className: "w-36",
      cell: (g) => (
        <div className="space-y-1.5">
          <ProgressCount label="Delivered" done={g.delivered_count} total={g.invoice_count} />
          <ProgressCount label="Collected" done={g.collected_count} total={g.invoice_count} />
        </div>
      ),
    },
    ...totalColumns<GatePassInvoiceGroup>(),
  ]
  return (
    <>
      <DataTable
        columns={columns}
        rows={data?.items}
        // A gate pass is one DA's load on one day.
        rowKey={(g) => `${g.gate_pass_no}|${g.billing_date}|${g.da_code}`}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error ? getErrorMessage(error) : null}
        emptyText={emptyText(isFiltered, "gate passes")}
        minWidth={1040}
        sort={sort}
        onSortChange={onSortChange}
        expandLabel={(g) => `invoices of gate pass ${g.gate_pass_no}`}
        renderExpanded={(g) => (
          <GroupInvoices
            filters={filters}
            extra={{ gate_pass_no: g.gate_pass_no, date_from: g.billing_date, date_to: g.billing_date }}
            hide={["da"]}
            onFilter={onFilter}
          />
        )}
      />
      <PaginationBar
        pagination={data?.pagination}
        onPageChange={(page) => onFilter({ page })}
        pageSizes={PAGE_SIZES}
        onPageSizeChange={(size) => onFilter({ page_size: size })}
      />
    </>
  )
}
