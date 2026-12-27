import { RotateCcw, Search, Store } from "lucide-react"
import { useEffect, useState } from "react"

import { ActiveBadge } from "@/components/common/active-badge"
import { DataTable, type Column, type SortState } from "@/components/common/data-table"
import { FilterField } from "@/components/common/filter-field"
import { ImageViewer } from "@/components/common/image-viewer"
import { PaginationBar } from "@/components/common/pagination-bar"
import { SelectBox } from "@/components/common/select-box"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { getErrorMessage } from "@/lib/api-client"
import { depotSelectOptions } from "@/lib/depot-options"
import { useDebouncedValue } from "@/lib/use-debounced-value"
import { useUrlFilters } from "@/lib/use-url-filters"
import { cn } from "@/lib/utils"

import { DEFAULT_PAGE_SIZE, DEFAULT_SORT, PAGE_SIZES, SHOW_OPTIONS, SORT_KEYS, showFilter } from "../constants"
import { useCustomerDepotOptions, useCustomerRouteOptions, useCustomers } from "../hooks"
import type { CustomerFilters, CustomerRecord, CustomerSortBy } from "../types"
import { CustomerSavedInfo, CustomerWorkTags } from "./customer-flags"

/** Filters in the URL (?search=pharma&depot_code=D001&route_code=400001&show=no-location&status=active&sort_by=shop_name&sort_order=desc&page=2). */
function useCustomerListParams() {
  const { read, readPage, readPageSize, update, reset } = useUrlFilters()
  const status = read("status")
  const show = SHOW_OPTIONS.some((option) => option.id === read("show")) ? read("show") : ""
  // Unknown values in a hand-edited URL fall back to the default sort (the API would answer 422).
  const sortBy = SORT_KEYS.find((key) => key === read("sort_by")) ?? DEFAULT_SORT.by
  const sort: SortState = { by: sortBy, order: read("sort_order") === "desc" ? "desc" : "asc" }
  const filters: CustomerFilters = {
    search: read("search") || undefined,
    depot_code: read("depot_code") || undefined,
    route_code: read("route_code") || undefined,
    active: status === "active" ? true : status === "inactive" ? false : undefined,
    ...showFilter(show),
    sort_by: sort.by as CustomerSortBy,
    sort_order: sort.order,
    page: readPage(),
    page_size: readPageSize(PAGE_SIZES, DEFAULT_PAGE_SIZE),
  }
  const isFiltered = !!(filters.search || filters.depot_code || filters.route_code || status || show)
  // The default sort stays out of the URL, so a plain /customers link means the default list.
  const setSort = ({ by, order }: SortState) =>
    by === DEFAULT_SORT.by && order === DEFAULT_SORT.order ? update({ sort_by: undefined, sort_order: undefined }) : update({ sort_by: by, sort_order: order })
  return { filters, status, show, sort, setSort, isFiltered, update, reset: () => reset() }
}

/** "Road 5, Mirpur, Dhaka": the address parts that are filled in. */
function addressLine(customer: CustomerRecord): string {
  return [customer.address, customer.upazila, customer.district].filter(Boolean).join(", ")
}

/** Customers with search, depot / route / status filters and the "Show" quick filter. Read only. */
export function CustomersCard() {
  const { filters, status, show, sort, setSort, isFiltered, update, reset } = useCustomerListParams()
  const { data, isLoading, isFetching, error } = useCustomers(filters)
  const { data: depotOptions } = useCustomerDepotOptions()
  const { data: routeOptions, isFetching: routesLoading } = useCustomerRouteOptions(filters.depot_code)

  // The box updates at once; the URL (and the request) follow when typing pauses.
  const [search, setSearch] = useState(filters.search ?? "")
  const debouncedSearch = useDebouncedValue(search.trim(), 350)
  useEffect(() => {
    if (debouncedSearch !== (filters.search ?? "")) update({ search: debouncedSearch })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run only when the typed text settles
  }, [debouncedSearch])

  const [viewing, setViewing] = useState<CustomerRecord | null>(null)

  const columns: Column<CustomerRecord>[] = [
    {
      header: "Customer",
      sortKey: "shop_name",
      cell: (customer) => (
        <div className={cn("flex min-w-0 items-start gap-3", !customer.active && "opacity-60")}>
          {customer.photo_url ? (
            <button
              type="button"
              onClick={() => setViewing(customer)}
              className="mt-0.5 block size-9 shrink-0 cursor-zoom-in overflow-hidden rounded-lg border bg-muted"
              aria-label={`Show the photo of ${customer.shop_name}`}
              title="Show the photo"
            >
              <img src={customer.photo_url} alt="" loading="lazy" className="size-full object-cover" />
            </button>
          ) : (
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
              <Store className="size-4" />
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-medium" title={customer.shop_name}>
              {customer.shop_name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              <code className="font-mono font-semibold">{customer.customer_id}</code>
              {customer.customer_name && <span title={customer.customer_name}> · {customer.customer_name}</span>}
            </p>
          </div>
        </div>
      ),
    },
    {
      header: "Contact",
      className: "w-56",
      cell: (customer) => {
        const address = addressLine(customer)
        return (
          <div className="min-w-0 text-sm">
            <p className={cn("tabular-nums", !customer.mobile_no && "text-muted-foreground")}>{customer.mobile_no ?? "—"}</p>
            {address && (
              <p className="line-clamp-2 text-xs text-muted-foreground" title={address}>
                {address}
              </p>
            )}
          </div>
        )
      },
    },
    {
      header: "Route",
      className: "w-48",
      sortKey: "route",
      cell: (customer) => (
        <button
          type="button"
          onClick={() => update({ depot_code: customer.depot_code, route_code: customer.route_code })}
          className={cn("group min-w-0 cursor-pointer text-left", !customer.active && "opacity-60")}
          title="Show only this route's customers"
        >
          <span className="block truncate group-hover:underline">{customer.route_name}</span>
          <code className="block font-mono text-xs text-muted-foreground">{customer.route_code}</code>
        </button>
      ),
    },
    {
      header: "Depot",
      className: "w-44",
      sortKey: "depot",
      cell: (customer) => (
        <button
          type="button"
          onClick={() => update({ depot_code: customer.depot_code, route_code: undefined })}
          className={cn("group min-w-0 cursor-pointer text-left", !customer.active && "opacity-60")}
          title="Show only this depot's customers"
        >
          <span className="block truncate group-hover:underline">{customer.depot_name}</span>
          <code className="block font-mono text-xs text-muted-foreground">{customer.depot_code}</code>
        </button>
      ),
    },
    {
      header: "Today",
      className: "w-44",
      cell: (customer) => <CustomerWorkTags customer={customer} />,
    },
    {
      header: "Location & photo",
      className: "w-44 whitespace-nowrap",
      cell: (customer) => <CustomerSavedInfo customer={customer} onShowPhoto={() => setViewing(customer)} />,
    },
    {
      header: "Status",
      className: "w-28",
      cell: (customer) => <ActiveBadge active={customer.active} />,
    },
  ]

  const pickedDepot = filters.depot_code
  const pickedRoute = filters.route_code
  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="px-5 pt-5 pb-4">
        <h2 className="text-base font-semibold">Customers</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Shops of your depots, with today&apos;s pending delivery and collection, overdue invoices, and whether a DA has saved the location and photo.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3 px-5 pb-4">
        <FilterField label="Search">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Shop name or customer ID" className="pl-9" />
          </div>
        </FilterField>
        <FilterField label="Depot">
          <SelectBox
            searchable
            className="w-52"
            value={pickedDepot ?? ""}
            // A route belongs to one depot, so a new depot clears the route.
            onValueChange={(value) => update({ depot_code: value, route_code: undefined })}
            searchPlaceholder="Search depot code or name"
            emptyText="No depot found."
            options={[
              { value: "", label: "All depots" },
              ...depotSelectOptions(depotOptions ?? []),
              // An inactive depot is not in the options, but a link may still filter by it.
              ...(pickedDepot && !depotOptions?.some((d) => d.depot_code === pickedDepot) ? [{ value: pickedDepot, label: pickedDepot }] : []),
            ]}
          />
        </FilterField>
        <FilterField label="Route">
          <SelectBox
            searchable
            className="w-52"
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
        <FilterField label="Show">
          <SelectBox
            className="w-48"
            value={show}
            onValueChange={(value) => update({ show: value })}
            options={[{ value: "", label: "All customers" }, ...SHOW_OPTIONS.map((option) => ({ value: option.id, label: option.label }))]}
          />
        </FilterField>
        <FilterField label="Status">
          <SelectBox
            className="w-28"
            value={status}
            onValueChange={(value) => update({ status: value })}
            options={[
              { value: "", label: "All" },
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" },
            ]}
          />
        </FilterField>
        {isFiltered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("")
              reset()
            }}
            className="text-muted-foreground"
          >
            <RotateCcw className="size-3.5" /> Reset
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        rows={data?.items}
        rowKey={(customer) => customer.customer_id}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error ? getErrorMessage(error) : null}
        emptyText={isFiltered ? "No customers match these filters." : "No customers yet."}
        minWidth={1120}
        sort={sort}
        onSortChange={setSort}
      />
      <PaginationBar
        pagination={data?.pagination}
        onPageChange={(page) => update({ page })}
        pageSizes={PAGE_SIZES}
        onPageSizeChange={(size) => update({ page_size: size })}
      />

      <ImageViewer
        src={viewing?.photo_url ?? null}
        title={viewing ? `${viewing.shop_name} (${viewing.customer_id})` : ""}
        onClose={() => setViewing(null)}
      />
    </section>
  )
}
