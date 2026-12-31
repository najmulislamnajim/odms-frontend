import { cn } from "@/lib/utils"

import type { SummaryFilters } from "../api"
import { amount, formatCount, formatTaka } from "../constants"
import { useInvoiceSummary } from "../hooks"

/** Totals of every invoice in the filters (all pages), shown above the list in every view. */
export function InvoiceSummaryBar({ filters }: { filters: SummaryFilters }) {
  const { data, isLoading, isFetching } = useInvoiceSummary(filters)
  const tiles = [
    { label: "Invoices", value: data ? formatCount(data.invoice_count) : "—" },
    { label: "Invoice value", value: data ? formatTaka(data.invoice_value) : "—" },
    { label: "Collected", value: data ? formatTaka(data.cash_collection_value) : "—", tone: "text-success" },
    { label: "Returned", value: data ? formatTaka(data.return_value) : "—" },
    { label: "Due", value: data ? formatTaka(data.due_value) : "—", tone: data && amount(data.due_value) > 0 ? "text-danger" : "" },
  ]
  return (
    <dl
      aria-busy={isLoading}
      className={cn("grid grid-cols-2 border-t sm:grid-cols-3 lg:grid-cols-5", isFetching && !isLoading && "opacity-70 transition-opacity")}
    >
      {tiles.map((tile) => (
        <div key={tile.label} className="border-b px-5 py-3 sm:border-r lg:border-b-0 lg:last:border-r-0">
          <dt className="text-xs font-medium text-muted-foreground">{tile.label}</dt>
          <dd className={cn("mt-0.5 text-lg font-semibold tabular-nums", tile.tone, isLoading && "animate-pulse text-muted-foreground")}>{tile.value}</dd>
        </div>
      ))}
    </dl>
  )
}
