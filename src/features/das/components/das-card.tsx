import { FileUp, History, KeyRound, Lock, LockOpen, MoreHorizontal, Pencil, Plus, RotateCcw, Search, UserCheck, UserX } from "lucide-react"
import { useEffect, useState } from "react"
import { useNavigate } from "react-router"

import { DataTable, type Column } from "@/components/common/data-table"
import { ExportButton } from "@/components/common/export-button"
import { FilterField } from "@/components/common/filter-field"
import { PaginationBar } from "@/components/common/pagination-bar"
import { SelectBox } from "@/components/common/select-box"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { UserAvatar } from "@/components/user-avatar"
import { getErrorMessage } from "@/lib/api-client"
import { depotSelectOptions } from "@/lib/depot-options"
import { useDebouncedValue } from "@/lib/use-debounced-value"
import { useUrlFilters } from "@/lib/use-url-filters"
import { cn } from "@/lib/utils"

import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from "../constants"
import { dasHistoryHref } from "../das-tabs"
import { exportDasToExcel } from "../excel"
import { useDaDepotOptions, useDas } from "../hooks"
import type { DaFilters, DaRecord } from "../types"
import { DaActionDialog, type DaAction } from "./da-account-dialogs"
import { DaFormSheet } from "./da-form-sheet"
import { DaStatus } from "./da-status"
import { DaUploadSheet } from "./da-upload-sheet"

/** Filters in the URL (?search=karim&depot_code=DN01&status=active&page=2). */
function useDaListParams() {
  const { read, readPage, readPageSize, update, reset } = useUrlFilters()
  const status = read("status")
  const filters: DaFilters = {
    search: read("search") || undefined,
    depot_code: read("depot_code") || undefined,
    active: status === "active" ? true : status === "removed" ? false : undefined,
    page: readPage(),
    page_size: readPageSize(PAGE_SIZES, DEFAULT_PAGE_SIZE),
  }
  const isFiltered = !!(filters.search || filters.depot_code || status)
  return { filters, status, isFiltered, update, reset: () => reset() }
}

/** DAs with search and depot / status filters, add / edit / move, and app sign-in actions. */
export function DasCard() {
  const { filters, status, isFiltered, update, reset } = useDaListParams()
  const { data, isLoading, isFetching, error } = useDas(filters)
  const { data: depotOptions } = useDaDepotOptions()
  const navigate = useNavigate()

  // The box updates at once; the URL (and the request) follow when typing pauses.
  const [search, setSearch] = useState(filters.search ?? "")
  const debouncedSearch = useDebouncedValue(search.trim(), 350)
  useEffect(() => {
    if (debouncedSearch !== (filters.search ?? "")) update({ search: debouncedSearch })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run only when the typed text settles
  }, [debouncedSearch])

  const [form, setForm] = useState<{ open: boolean; da: DaRecord | null }>({ open: false, da: null })
  const [uploadOpen, setUploadOpen] = useState(false)
  const [action, setAction] = useState<DaAction | null>(null)

  const columns: Column<DaRecord>[] = [
    {
      header: "DA",
      className: "w-64",
      cell: (da) => (
        <div className={cn("flex min-w-0 items-start gap-3", !da.active && "opacity-60")}>
          <UserAvatar name={da.da_name} className="mt-0.5 size-8 text-xs" />
          <div className="min-w-0">
            <p className="truncate font-medium" title={da.da_name}>
              {da.da_name}
            </p>
            <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
              <code className="font-mono font-semibold">{da.da_code}</code>
              {(da.designation || da.user_type) && <span className="truncate">· {da.designation ?? da.user_type}</span>}
            </p>
          </div>
        </div>
      ),
    },
    {
      header: "Mobile",
      className: "w-36",
      cell: (da) => <span className="tabular-nums">{da.mobile_no}</span>,
    },
    {
      header: "Depot",
      className: "w-52",
      cell: (da) => (
        <button
          type="button"
          onClick={() => update({ depot_code: da.depot_code })}
          className={cn("group min-w-0 cursor-pointer text-left", !da.active && "opacity-60")}
          title="Show only this depot's DAs"
        >
          <span className="block truncate group-hover:underline">{da.depot_name}</span>
          <code className="block font-mono text-xs text-muted-foreground">{da.depot_code}</code>
        </button>
      ),
    },
    {
      header: "Status",
      className: "w-40",
      cell: (da) => <DaStatus da={da} />,
    },
    {
      header: "Actions",
      className: "w-24 text-right",
      cell: (da) => <RowActions da={da} onEdit={() => setForm({ open: true, da })} onHistory={() => navigate(dasHistoryHref(da.da_code))} onAction={setAction} />,
    },
  ]

  const pickedDepot = filters.depot_code
  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-5 pb-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">DAs</h2>
          <p className="mt-1 text-sm text-muted-foreground">Delivery assistants of your depots. Each signs in to the DA app with their DA code.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ExportButton onExport={() => exportDasToExcel(filters)} />
          <Button variant="outline" onClick={() => setUploadOpen(true)}>
            <FileUp className="size-4" /> Upload
          </Button>
          <Button onClick={() => setForm({ open: true, da: null })}>
            <Plus className="size-4" /> New DA
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3 px-5 pb-4">
        <FilterField label="Search">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Code, name or mobile" className="pl-9" />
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
              { value: "removed", label: "Removed" },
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
        rowKey={(da) => da.da_code}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error ? getErrorMessage(error) : null}
        emptyText={isFiltered ? "No DAs match these filters." : "No DAs yet."}
        minWidth={900}
      />
      <PaginationBar
        pagination={data?.pagination}
        onPageChange={(page) => update({ page })}
        pageSizes={PAGE_SIZES}
        onPageSizeChange={(size) => update({ page_size: size })}
      />

      <DaUploadSheet open={uploadOpen} onOpenChange={setUploadOpen} />
      <DaFormSheet open={form.open} onOpenChange={(open) => setForm((f) => ({ ...f, open }))} da={form.da} defaultDepot={pickedDepot} />
      <DaActionDialog action={action} onClose={() => setAction(null)} />
    </section>
  )
}

/** Edit button, and a menu with history and the app sign-in actions. */
function RowActions({ da, onEdit, onHistory, onAction }: { da: DaRecord; onEdit: () => void; onHistory: () => void; onAction: (action: DaAction) => void }) {
  return (
    <div className="flex justify-end gap-1">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${da.da_name}`} onClick={onEdit} className="text-muted-foreground hover:text-foreground">
            <Pencil className="size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Edit or move</TooltipContent>
      </Tooltip>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`More for ${da.da_name}`} className="text-muted-foreground hover:text-foreground">
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onSelect={onHistory}>
            <History /> Change history
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => onAction({ kind: "reset-password", da })}>
            <KeyRound /> {da.has_password ? "Reset password" : "Set first password"}
          </DropdownMenuItem>
          {/* Lock works on the sign-in, so a DA with no password has nothing to lock yet. */}
          {!da.has_password && <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">No password yet, so nothing to lock.</DropdownMenuLabel>}
          {da.is_locked ? (
            <DropdownMenuItem disabled={!da.has_password} onSelect={() => onAction({ kind: "unlock", da })}>
              <LockOpen /> Unlock DA
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem disabled={!da.has_password} onSelect={() => onAction({ kind: "lock", da })}>
              <Lock /> Lock DA
            </DropdownMenuItem>
          )}
          {da.active ? (
            <DropdownMenuItem variant="destructive" onSelect={() => onAction({ kind: "deactivate", da })}>
              <UserX /> Remove DA
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => onAction({ kind: "activate", da })}>
              <UserCheck /> Switch on again
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
