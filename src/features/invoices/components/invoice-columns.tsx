import type { Column } from "@/components/common/data-table"
import type { FilterChanges } from "@/lib/use-url-filters"
import { formatDate } from "@/lib/dhaka-time"

import { amount, formatTaka } from "../constants"
import { rememberCustomer } from "../customer-labels"
import type { InvoiceRecord } from "../types"
import { FilterLink } from "./filter-link"
import { BillingMethodPill, InvoiceStatusTags, MoneyCell } from "./invoice-status"

/** "route" only hides the route inside the customer cell. */
export type InvoiceColumnId = "invoice" | "customer" | "route" | "da" | "value" | "collected" | "due" | "status"

/**
 * Columns of an invoice list. `hide` drops columns that the surrounding row
 * already shows (e.g. the customer, inside a customer's invoices).
 */
export function invoiceColumns(onFilter: (changes: FilterChanges) => void, hide: InvoiceColumnId[] = []): Column<InvoiceRecord>[] {
  const all: (Column<InvoiceRecord> & { id: InvoiceColumnId })[] = [
    {
      id: "invoice",
      header: "Invoice",
      sortKey: "date",
      className: "w-40",
      cell: (inv) => (
        <div>
          <p className="flex items-center gap-1.5">
            <code className="font-mono font-semibold">{inv.billing_doc_no}</code>
            <BillingMethodPill method={inv.billing_method} />
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">{formatDate(inv.billing_date)}</p>
        </div>
      ),
    },
    {
      id: "customer",
      header: "Customer",
      sortKey: "customer",
      cell: (inv) => (
        <div className="min-w-0">
          <FilterLink
            title="Show only this customer's invoices"
            onClick={() => {
              rememberCustomer(inv.customer_id, inv.shop_name)
              onFilter({ customer_id: inv.customer_id })
            }}
          >
            <span className="block truncate font-medium group-hover:underline">{inv.shop_name}</span>
          </FilterLink>
          <p className="truncate text-xs text-muted-foreground">
            <code className="font-mono font-semibold">{inv.customer_id}</code>
            {!hide.includes("route") && (
              <>
                {" · "}
                <button
                  type="button"
                  className="cursor-pointer hover:text-foreground hover:underline"
                  title="Show only this route"
                  onClick={() => onFilter({ depot_code: inv.depot_code, route_code: inv.route_code })}
                >
                  {inv.route_name} ({inv.route_code})
                </button>
              </>
            )}
          </p>
        </div>
      ),
    },
    {
      id: "da",
      header: "DA · Gate pass",
      className: "w-52",
      cell: (inv) => (
        <div className="min-w-0">
          <FilterLink title="Search this DA's invoices" onClick={() => onFilter({ search: inv.da_code })}>
            <span className="block truncate group-hover:underline">{inv.da_name}</span>
          </FilterLink>
          <p className="truncate text-xs text-muted-foreground">
            <code className="font-mono">{inv.da_code}</code> ·{" "}
            <button
              type="button"
              className="cursor-pointer font-mono hover:text-foreground hover:underline"
              title="Open this gate pass"
              onClick={() => onFilter({ view: "gate-passes", search: inv.gate_pass_no, sort_by: undefined, sort_order: undefined })}
            >
              GP {inv.gate_pass_no}
            </button>
          </p>
        </div>
      ),
    },
    {
      id: "value",
      header: "Value",
      sortKey: "value",
      className: "w-32 text-right",
      cell: (inv) => (
        <MoneyCell value={inv.invoice_value} note={amount(inv.total_discount_value) > 0 ? `${formatTaka(inv.total_discount_value)} off` : undefined} />
      ),
    },
    {
      id: "collected",
      header: "Collected",
      className: "w-32 text-right",
      cell: (inv) => (
        <MoneyCell
          value={inv.cash_collection_value}
          tone="success"
          note={amount(inv.return_value) > 0 ? `${formatTaka(inv.return_value)} returned` : undefined}
        />
      ),
    },
    {
      id: "due",
      header: "Due",
      sortKey: "due",
      className: "w-28 text-right",
      cell: (inv) => <MoneyCell value={inv.delivery_status ? inv.due_value : null} tone="danger" />,
    },
    {
      id: "status",
      header: "Status",
      className: "w-44",
      cell: (inv) => <InvoiceStatusTags invoice={inv} />,
    },
  ]
  return all.filter((col) => !hide.includes(col.id))
}
