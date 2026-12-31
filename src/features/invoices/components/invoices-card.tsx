import { ReceiptText, RotateCcw, Search, Store, Truck } from "lucide-react"
import { useEffect, useState } from "react"

import { DateRangePicker } from "@/components/common/date-range-picker"
import { FilterField } from "@/components/common/filter-field"
import { SelectBox } from "@/components/common/select-box"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { depotSelectOptions } from "@/lib/depot-options"
import { useDebouncedValue } from "@/lib/use-debounced-value"

import { MAX_RANGE_DAYS, STATUS_OPTIONS, type InvoiceView } from "../constants"
import { useInvoiceDepotOptions, useInvoiceRouteOptions } from "../hooks"
import { useInvoiceParams } from "../use-invoice-params"
import { CustomerFilter } from "./customer-filter"
import { InvoiceSummaryBar } from "./invoice-summary"
import { CustomerGroupsView, GatePassGroupsView, InvoiceListView } from "./invoice-views"

const VIEW_OPTIONS: { value: InvoiceView; label: React.ReactNode }[] = [
  { value: "invoices", label: <><ReceiptText className="hidden size-4 sm:block" /> Invoices</> },
  // " wise" is dropped on phones so the three choices fit side by side.
  { value: "customers", label: <><Store className="hidden size-4 sm:block" /> <span>Customer<span className="hidden sm:inline"> wise</span></span></> },
  { value: "gate-passes", label: <><Truck className="hidden size-4 sm:block" /> <span>Gate pass<span className="hidden sm:inline"> wise</span></span></> },
]

const VIEW_CONTENT = {
  invoices: InvoiceListView,
  customers: CustomerGroupsView,
  "gate-passes": GatePassGroupsView,
}

/**
 * Invoices of the user's depots. One set of filters, three ways to look at the result:
 * every invoice, grouped by customer, or grouped by gate pass. Read only.
 */
export function InvoicesCard() {
  const { view, setView, range, setRange, base, filters, sort, setSort, isFiltered, update, clear } = useInvoiceParams()
  const { data: depotOptions } = useInvoiceDepotOptions()
  const { data: routeOptions, isFetching: routesLoading } = useInvoiceRouteOptions(base.depot_code)

  // The box updates at once; the URL (and the request) follow when typing pauses.
  const [search, setSearch] = useState(base.search ?? "")
  const debouncedSearch = useDebouncedValue(search.trim(), 350)
  useEffect(() => {
    if (debouncedSearch !== (base.search ?? "")) update({ search: debouncedSearch })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run only when the typed text settles
  }, [debouncedSearch])
  // A row click can change the search (DA code, gate pass): show it in the box.
  const [urlSearch, setUrlSearch] = useState(base.search)
  if (urlSearch !== base.search) {
    setUrlSearch(base.search)
    if (search.trim() !== (base.search ?? "")) setSearch(base.search ?? "")
  }

  const pickedDepot = base.depot_code
  const pickedRoute = base.route_code
  const Content = VIEW_CONTENT[view]

  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-5 pb-4">
        <div>
          <h2 className="text-base font-semibold">Invoices</h2>
          <p className="mt-1 text-sm text-muted-foreground">Invoices of your depots with their delivery, collection, return and due.</p>
        </div>
        <SegmentedControl ariaLabel="View" value={view} onChange={setView} options={VIEW_OPTIONS} className="w-full sm:w-auto" />
      </div>

      <div className="flex flex-wrap items-end gap-3 px-5 pb-4">
        <FilterField className="w-full sm:w-auto" label="Date">
          <DateRangePicker className="w-full sm:w-64" value={range} onChange={setRange} maxDays={MAX_RANGE_DAYS} />
        </FilterField>
        <FilterField className="w-full sm:w-auto" label="Search">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Shop, invoice no, route or DA"
              className="pl-9"
            />
          </div>
        </FilterField>
        <FilterField className="w-full sm:w-auto" label="Depot">
          <SelectBox
            searchable
            className="w-full sm:w-52"
            value={pickedDepot ?? ""}
            // A route belongs to one depot, so a new depot clears the route.
            onValueChange={(value) => update({ depot_code: value, route_code: undefined })}
            searchPlaceholder="Search depot code or name"
            emptyText="No depot found."
            options={[
              { value: "", label: "All depots" },
              ...depotSelectOptions(depotOptions ?? []),
              ...(pickedDepot && !depotOptions?.some((d) => d.depot_code === pickedDepot) ? [{ value: pickedDepot, label: pickedDepot }] : []),
            ]}
          />
        </FilterField>
        <FilterField className="w-full sm:w-auto" label="Route">
          <SelectBox
            searchable
            className="w-full sm:w-52"
            disabled={!pickedDepot}
            value={pickedRoute ?? ""}
            onValueChange={(value) => update({ route_code: value })}
            placeholder={pickedDepot ? "All routes" : "Pick a depot first"}
            searchPlaceholder="Search route code or name"
            emptyText={routesLoading ? "Loading routes..." : "No route found."}
            options={[
              ...(pickedDepot ? [{ value: "", label: "All routes" }] : []),
              ...(routeOptions ?? []).map((r) => ({
                value: r.route_code,
                label: `${r.route_code} · ${r.route_name}${r.active ? "" : " (inactive)"}`,
                searchText: `${r.route_code} ${r.route_name}`,
              })),
              ...(pickedRoute && !routeOptions?.some((r) => r.route_code === pickedRoute) ? [{ value: pickedRoute, label: pickedRoute }] : []),
            ]}
          />
        </FilterField>
        <FilterField className="w-full sm:w-auto" label="Customer">
          <CustomerFilter
            className="w-full sm:w-60"
            value={base.customer_id ?? ""}
            onChange={(value) => update({ customer_id: value })}
            depotCode={pickedDepot}
            routeCode={pickedRoute}
          />
        </FilterField>
        <FilterField className="w-full sm:w-auto" label="Show">
          <SelectBox
            className="w-full sm:w-48"
            value={base.status ?? ""}
            onValueChange={(value) => update({ status: value })}
            options={[{ value: "", label: "All invoices" }, ...STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label }))]}
          />
        </FilterField>
        {isFiltered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("")
              clear()
            }}
            className="text-muted-foreground"
          >
            <RotateCcw className="size-3.5" /> Reset
          </Button>
        )}
      </div>

      <InvoiceSummaryBar filters={base} />

      {/* key: each view keeps its own open rows; switching views starts closed. */}
      <Content key={view} filters={filters} sort={sort} onSortChange={setSort} onFilter={update} isFiltered={isFiltered} />
    </section>
  )
}
