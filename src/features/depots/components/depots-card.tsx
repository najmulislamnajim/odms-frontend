import { Building2, CheckCircle2, ExternalLink, History, KeyRound, MapPin, MoreHorizontal, Pencil, Plus, RotateCcw, Search, XCircle } from "lucide-react"
import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router"

import { ActiveBadge } from "@/components/common/active-badge"
import { DataTable, type Column } from "@/components/common/data-table"
import { ExportButton } from "@/components/common/export-button"
import { ImageViewer } from "@/components/common/image-viewer"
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
import { PERMISSIONS } from "@/app/permissions"
import { useMe } from "@/features/auth/hooks"
import { depotDasHref } from "@/features/das/das-tabs"
import { depotRoutesHref } from "@/features/routes/routes-tabs"
import { getErrorMessage } from "@/lib/api-client"
import { formatDay } from "@/lib/dhaka-time"
import { useDebouncedValue } from "@/lib/use-debounced-value"
import { useUrlFilters } from "@/lib/use-url-filters"
import { cn } from "@/lib/utils"

import { DEFAULT_PAGE_SIZE, mapUrl, PAGE_SIZES } from "../constants"
import { depotsHistoryHref } from "../depots-tabs"
import { exportDepotsToExcel } from "../excel"
import { useDepots } from "../hooks"
import type { DepotFilters, DepotRecord } from "../types"
import { DepotFormSheet } from "./depot-form-sheet"
import { DepotStatusDialog, type DepotStatusAction } from "./depot-status-dialog"

/** Filters in the URL (?search=rd&status=active&page=2). */
function useDepotListParams() {
  const { read, readPage, readPageSize, update, reset } = useUrlFilters()
  const status = read("status")
  const filters: DepotFilters = {
    search: read("search") || undefined,
    active: status === "active" ? true : status === "inactive" ? false : undefined,
    page: readPage(),
    page_size: readPageSize(PAGE_SIZES, DEFAULT_PAGE_SIZE),
  }
  const isFiltered = !!(filters.search || status)
  return { filters, status, isFiltered, update, reset: () => reset() }
}

/** Depots with search and status filter, add / edit, and switch off / on. */
export function DepotsCard() {
  const { filters, status, isFiltered, update, reset } = useDepotListParams()
  const { data, isLoading, isFetching, error } = useDepots(filters)
  const { data: me } = useMe()
  const navigate = useNavigate()
  // Adding a depot needs a role that sees every depot; others only manage their own.
  const canAdd = !!me?.all_depot_access
  // Depot logins are panel users, and only the system admin opens Panel Users.
  const canOpenLogins = !!me?.is_system
  const canOpenRoutes = !!me?.permissions.includes(PERMISSIONS.ROUTE_MANAGE)
  const canOpenDas = !!me?.permissions.includes(PERMISSIONS.DA_MANAGE)

  // The box updates at once; the URL (and the request) follow when typing pauses.
  const [search, setSearch] = useState(filters.search ?? "")
  const debouncedSearch = useDebouncedValue(search.trim(), 350)
  useEffect(() => {
    if (debouncedSearch !== (filters.search ?? "")) update({ search: debouncedSearch })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run only when the typed text settles
  }, [debouncedSearch])

  const [form, setForm] = useState<{ open: boolean; depot: DepotRecord | null }>({ open: false, depot: null })
  const [statusAction, setStatusAction] = useState<DepotStatusAction | null>(null)
  const [viewing, setViewing] = useState<DepotRecord | null>(null)

  const columns: Column<DepotRecord>[] = [
    {
      header: "Depot",
      className: "w-64",
      cell: (depot) => (
        <div className={cn("flex min-w-0 items-start gap-3", !depot.active && "opacity-60")}>
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
            <Building2 className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium" title={depot.depot_name}>
              {depot.depot_name}
            </p>
            <code className="font-mono text-xs font-semibold text-muted-foreground">{depot.depot_code}</code>
          </div>
        </div>
      ),
    },
    {
      header: "Contact",
      className: "w-48",
      cell: (depot) => (
        <div className="min-w-0 text-sm">
          <p className={cn("tabular-nums", !depot.mobile_no && "text-muted-foreground")}>{depot.mobile_no ?? "—"}</p>
          {depot.email && <p className="truncate text-xs text-muted-foreground">{depot.email}</p>}
        </div>
      ),
    },
    {
      header: "Location",
      className: "w-44",
      cell: (depot) =>
        depot.latitude !== null && depot.longitude !== null ? (
          <a
            href={mapUrl(depot.latitude, depot.longitude)}
            target="_blank"
            rel="noreferrer"
            title="Open in Google Maps"
            className="group inline-flex items-start gap-1.5 text-xs tabular-nums hover:text-primary"
          >
            <MapPin className="mt-px size-3.5 shrink-0 text-muted-foreground group-hover:text-primary" />
            <span>
              {depot.latitude.toFixed(6)}
              <br />
              {depot.longitude.toFixed(6)}
            </span>
            <ExternalLink className="mt-px size-3 opacity-0 transition-opacity group-hover:opacity-100" />
          </a>
        ) : (
          <span className="text-xs text-muted-foreground">Not set</span>
        ),
    },
    {
      header: "Photo",
      className: "w-20",
      cell: (depot) =>
        depot.image_url ? (
          <button
            type="button"
            onClick={() => setViewing(depot)}
            className={cn("block size-10 cursor-zoom-in overflow-hidden rounded-lg border bg-muted", !depot.active && "opacity-60")}
            aria-label={`Show the photo of ${depot.depot_name}`}
            title="Show the photo"
          >
            <img src={depot.image_url} alt="" loading="lazy" className="size-full object-cover" />
          </button>
        ) : null,
    },
    {
      header: "DAs",
      className: "w-20 text-right",
      cell: (depot) =>
        canOpenDas ? (
          <Link to={depotDasHref(depot.depot_code)} title="See this depot's DAs" className="hover:text-primary hover:underline">
            <Count value={depot.da_count} />
          </Link>
        ) : (
          <Count value={depot.da_count} />
        ),
    },
    {
      header: "Routes",
      className: "w-20 text-right",
      cell: (depot) =>
        canOpenRoutes ? (
          <Link to={depotRoutesHref(depot.depot_code)} title="See this depot's routes" className="hover:text-primary hover:underline">
            <Count value={depot.route_count} />
          </Link>
        ) : (
          <Count value={depot.route_count} />
        ),
    },
    {
      header: "Status",
      className: "w-28",
      cell: (depot) => <ActiveBadge active={depot.active} />,
    },
    {
      header: "Added",
      className: "w-32",
      cell: (depot) => <span className="whitespace-nowrap text-muted-foreground">{formatDay(depot.created_at)}</span>,
    },
    {
      header: "Actions",
      className: "w-24 text-right",
      cell: (depot) => (
        <div className="flex justify-end gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Edit ${depot.depot_name}`}
                onClick={() => setForm({ open: true, depot })}
                className="text-muted-foreground hover:text-foreground"
              >
                <Pencil className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Edit</TooltipContent>
          </Tooltip>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`More for ${depot.depot_name}`} className="text-muted-foreground hover:text-foreground">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onSelect={() => navigate(depotsHistoryHref(depot.depot_code))}>
                <History /> Change history
              </DropdownMenuItem>
              {canOpenLogins && (
                // The depot's login is a panel user whose username is the depot code.
                <DropdownMenuItem onSelect={() => navigate(`/users?search=${encodeURIComponent(depot.depot_code)}&role_code=depot`)}>
                  <KeyRound /> Depot login
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              {depot.active ? (
                <DropdownMenuItem variant="destructive" onSelect={() => setStatusAction({ kind: "deactivate", depot })}>
                  <XCircle /> Switch off depot
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={() => setStatusAction({ kind: "activate", depot })}>
                  <CheckCircle2 /> Switch on again
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ]

  const addButton = (
    <Button onClick={() => setForm({ open: true, depot: null })} disabled={!canAdd}>
      <Plus className="size-4" /> New depot
    </Button>
  )

  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-5 pb-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">Depots</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {canAdd
              ? "Every depot, with its active DAs and routes. Each depot also has its own panel login."
              : "Your depots, with their active DAs and routes. Each depot also has its own panel login."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ExportButton onExport={() => exportDepotsToExcel(filters)} />
          {canAdd ? (
            addButton
          ) : (
            <Tooltip>
              {/* A disabled button gets no hover, so the tooltip sits on a wrapper. */}
              <TooltipTrigger asChild>
                <span tabIndex={0}>{addButton}</span>
              </TooltipTrigger>
              <TooltipContent className="max-w-60">Only a role that sees every depot can add a depot.</TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3 px-5 pb-4">
        <FilterField label="Search">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Code or name" className="pl-9" />
          </div>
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
        rowKey={(depot) => depot.depot_code}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error ? getErrorMessage(error) : null}
        emptyText={isFiltered ? "No depots match these filters." : "No depots yet."}
        minWidth={960}
      />
      <PaginationBar
        pagination={data?.pagination}
        onPageChange={(page) => update({ page })}
        pageSizes={PAGE_SIZES}
        onPageSizeChange={(size) => update({ page_size: size })}
      />

      <ImageViewer src={viewing?.image_url ?? null} title={viewing ? `${viewing.depot_name} (${viewing.depot_code})` : ""} onClose={() => setViewing(null)} />
      <DepotFormSheet open={form.open} onOpenChange={(open) => setForm((f) => ({ ...f, open }))} depot={form.depot} />
      <DepotStatusDialog action={statusAction} onClose={() => setStatusAction(null)} />
    </section>
  )
}

function Count({ value }: { value: number }) {
  return <span className={cn("font-semibold tabular-nums", !value && "font-normal text-muted-foreground")}>{value.toLocaleString("en-IN")}</span>
}
