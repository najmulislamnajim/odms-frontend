import { ArrowRightLeft, CheckCircle2, FileUp, History, MoreHorizontal, Pencil, Plus, RotateCcw, Route as RouteIcon, Search, XCircle } from "lucide-react"
import { useEffect, useState } from "react"
import { useNavigate } from "react-router"

import { ActiveBadge } from "@/components/common/active-badge"
import { ExportButton } from "@/components/common/export-button"
import { DataTable, type Column } from "@/components/common/data-table"
import { FilterField } from "@/components/common/filter-field"
import { PaginationBar } from "@/components/common/pagination-bar"
import { SelectBox } from "@/components/common/select-box"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { getErrorMessage } from "@/lib/api-client"
import { depotSelectOptions } from "@/lib/depot-options"
import { formatDay } from "@/lib/dhaka-time"
import { useDebouncedValue } from "@/lib/use-debounced-value"
import { useUrlFilters } from "@/lib/use-url-filters"
import { cn } from "@/lib/utils"

import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from "../constants"
import { exportRoutesToExcel } from "../excel"
import { useRouteDepotOptions, useRoutes } from "../hooks"
import { routesHistoryHref } from "../routes-tabs"
import type { RouteFilters, RouteRecord } from "../types"
import { RouteFormSheet } from "./route-form-sheet"
import { RouteStatusDialog, type RouteStatusAction } from "./route-status-dialog"
import { RouteTransferSheet } from "./route-transfer-sheet"
import { RouteUploadSheet } from "./route-upload-sheet"

/** Filters in the URL (?search=400&depot_code=DN01&status=active&page=2). */
function useRouteListParams() {
  const { read, readPage, readPageSize, update, reset } = useUrlFilters()
  const status = read("status")
  const filters: RouteFilters = {
    search: read("search") || undefined,
    depot_code: read("depot_code") || undefined,
    active: status === "active" ? true : status === "inactive" ? false : undefined,
    page: readPage(),
    page_size: readPageSize(PAGE_SIZES, DEFAULT_PAGE_SIZE),
  }
  const isFiltered = !!(filters.search || filters.depot_code || status)
  return { filters, status, isFiltered, update, reset: () => reset() }
}

/** Routes with search and depot / status filters, add / edit / move, and switch off / on. */
export function RoutesCard() {
  const { filters, status, isFiltered, update, reset } = useRouteListParams()
  const { data, isLoading, isFetching, error } = useRoutes(filters)
  const { data: depotOptions } = useRouteDepotOptions()
  const navigate = useNavigate()

  // The box updates at once; the URL (and the request) follow when typing pauses.
  const [search, setSearch] = useState(filters.search ?? "")
  const debouncedSearch = useDebouncedValue(search.trim(), 350)
  useEffect(() => {
    if (debouncedSearch !== (filters.search ?? "")) update({ search: debouncedSearch })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run only when the typed text settles
  }, [debouncedSearch])

  const [form, setForm] = useState<{ open: boolean; route: RouteRecord | null }>({ open: false, route: null })
  const [statusAction, setStatusAction] = useState<RouteStatusAction | null>(null)
  const [transferOpen, setTransferOpen] = useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)

  const columns: Column<RouteRecord>[] = [
    {
      header: "Route",
      cell: (route) => (
        <div className={cn("flex min-w-0 items-start gap-3", !route.active && "opacity-60")}>
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
            <RouteIcon className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium" title={route.route_name}>
              {route.route_name}
            </p>
            <code className="font-mono text-xs font-semibold text-muted-foreground">{route.route_code}</code>
          </div>
        </div>
      ),
    },
    {
      header: "Depot",
      className: "w-64",
      cell: (route) => (
        <button
          type="button"
          onClick={() => update({ depot_code: route.depot_code })}
          className={cn("group min-w-0 cursor-pointer text-left", !route.active && "opacity-60")}
          title="Show only this depot's routes"
        >
          <span className="block truncate group-hover:underline">{route.depot_name}</span>
          <code className="block font-mono text-xs text-muted-foreground">{route.depot_code}</code>
        </button>
      ),
    },
    {
      header: "Status",
      className: "w-28",
      cell: (route) => <ActiveBadge active={route.active} />,
    },
    {
      header: "Added",
      className: "w-32",
      cell: (route) => <span className="whitespace-nowrap text-muted-foreground">{formatDay(route.created_at)}</span>,
    },
    {
      header: "Actions",
      className: "w-24 text-right",
      cell: (route) => (
        <div className="flex justify-end gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Edit ${route.route_name}`}
                onClick={() => setForm({ open: true, route })}
                className="text-muted-foreground hover:text-foreground"
              >
                <Pencil className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Edit or move</TooltipContent>
          </Tooltip>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`More for ${route.route_name}`} className="text-muted-foreground hover:text-foreground">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onSelect={() => navigate(routesHistoryHref(route.route_code))}>
                <History /> Change history
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {route.active ? (
                <DropdownMenuItem variant="destructive" onSelect={() => setStatusAction({ kind: "deactivate", route })}>
                  <XCircle /> Switch off route
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={() => setStatusAction({ kind: "activate", route })}>
                  <CheckCircle2 /> Switch on again
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ]

  const pickedDepot = filters.depot_code
  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-5 pb-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">Routes</h2>
          <p className="mt-1 text-sm text-muted-foreground">Delivery routes of your depots. Move a route to another depot by editing it.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ExportButton onExport={() => exportRoutesToExcel(filters)} />
          <Button variant="outline" onClick={() => setUploadOpen(true)}>
            <FileUp className="size-4" /> Upload
          </Button>
          <Button variant="outline" onClick={() => setTransferOpen(true)}>
            <ArrowRightLeft className="size-4" /> Transfer routes
          </Button>
          <Button onClick={() => setForm({ open: true, route: null })}>
            <Plus className="size-4" /> New route
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3 px-5 pb-4">
        <FilterField label="Search">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Code or name" className="pl-9" />
          </div>
        </FilterField>
        <FilterField label="Depot">
          <SelectBox
            searchable
            className="w-56"
            value={pickedDepot ?? ""}
            onValueChange={(value) => update({ depot_code: value })}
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
        <FilterField label="Status">
          <SelectBox
            className="w-32"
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
        rowKey={(route) => route.route_code}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error ? getErrorMessage(error) : null}
        emptyText={isFiltered ? "No routes match these filters." : "No routes yet."}
        minWidth={820}
      />
      <PaginationBar
        pagination={data?.pagination}
        onPageChange={(page) => update({ page })}
        pageSizes={PAGE_SIZES}
        onPageSizeChange={(size) => update({ page_size: size })}
      />

      <RouteFormSheet
        open={form.open}
        onOpenChange={(open) => setForm((f) => ({ ...f, open }))}
        route={form.route}
        defaultDepot={pickedDepot}
      />
      <RouteStatusDialog action={statusAction} onClose={() => setStatusAction(null)} />
      <RouteUploadSheet open={uploadOpen} onOpenChange={setUploadOpen} />
      <RouteTransferSheet open={transferOpen} onOpenChange={setTransferOpen} defaultFrom={pickedDepot} />
    </section>
  )
}
