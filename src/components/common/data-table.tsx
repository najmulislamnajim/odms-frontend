import { AlertCircle, ArrowDown, ArrowUp, ChevronRight, ChevronsUpDown, Inbox } from "lucide-react"
import { Fragment, useState, type MouseEvent, type ReactNode } from "react"

import { cn } from "@/lib/utils"

export interface Column<T> {
  header: string
  cell: (row: T) => ReactNode
  /** Classes for both the header and the body cell (e.g. "text-right", "w-32"). */
  className?: string
  /** The API's sort_by value for this column. Set it and the header becomes a sort button. */
  sortKey?: string
}

export type SortOrder = "asc" | "desc"

export interface SortState {
  by: string
  order: SortOrder
}

interface DataTableProps<T> {
  columns: Column<T>[]
  rows: T[] | undefined
  rowKey: (row: T) => string | number
  isLoading?: boolean
  /** Shows a faded table while a new page loads over the old one. */
  isFetching?: boolean
  error?: string | null
  emptyText?: string
  minWidth?: number
  /** The list's current sort, for columns with a sortKey. */
  sort?: SortState
  /** Called with the new sort when a sortable header is clicked: a new column starts ascending, the same column flips. */
  onSortChange?: (sort: SortState) => void
  /**
   * Makes rows open and close: a chevron column comes first, and an open row shows
   * this content in a full-width row under it (e.g. a customer's invoices).
   */
  renderExpanded?: (row: T) => ReactNode
  /** Screen-reader name of a row's open / close button, e.g. "invoices of Rahman Pharmacy". */
  expandLabel?: (row: T) => string
}

function SortHeader<T>({ col, sort, onSortChange }: { col: Column<T>; sort?: SortState; onSortChange: (sort: SortState) => void }) {
  const active = sort?.by === col.sortKey
  const Icon = !active ? ChevronsUpDown : sort?.order === "asc" ? ArrowUp : ArrowDown
  return (
    <button
      type="button"
      onClick={() => onSortChange({ by: col.sortKey!, order: active && sort?.order === "asc" ? "desc" : "asc" })}
      className={cn("group inline-flex cursor-pointer items-center gap-1 hover:text-foreground", active && "text-foreground")}
      title={`Sort by ${col.header.toLowerCase()}`}
    >
      {col.header}
      <Icon className={cn("size-3.5", !active && "opacity-50 group-hover:opacity-100")} />
    </button>
  )
}

/**
 * Plain table for list pages: header, rows, and the loading / error / empty
 * states every list needs. Columns are configured, so each page only says
 * what to show in a cell.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  isLoading,
  isFetching,
  error,
  emptyText = "Nothing to show for these filters.",
  minWidth = 720,
  sort,
  onSortChange,
  renderExpanded,
  expandLabel,
}: DataTableProps<T>) {
  const [expanded, setExpanded] = useState<ReadonlySet<string | number>>(new Set())
  const expandable = !!renderExpanded
  const toggle = (key: string | number) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  // A click anywhere on an expandable row opens it, except on its own links and buttons.
  const onRowClick = (event: MouseEvent<HTMLTableRowElement>, key: string | number) => {
    if ((event.target as HTMLElement).closest("a, button, input, label")) return
    toggle(key)
  }
  const colSpan = columns.length + (expandable ? 1 : 0)

  let message: ReactNode = null
  if (isLoading) {
    message = <span className="text-muted-foreground">Loading...</span>
  } else if (error) {
    message = (
      <span className="inline-flex items-center gap-2 text-danger">
        <AlertCircle className="size-4" /> {error}
      </span>
    )
  } else if (!rows?.length) {
    message = (
      <span className="inline-flex flex-col items-center gap-2 text-muted-foreground">
        <Inbox className="size-6" /> {emptyText}
      </span>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm" style={{ minWidth }}>
        <thead>
          <tr className="border-y bg-muted text-left text-[13px] text-muted-foreground">
            {expandable && (
              <th scope="col" className="w-10 py-2.5 pl-4">
                <span className="sr-only">Open</span>
              </th>
            )}
            {columns.map((col) => (
              <th
                key={col.header}
                scope="col"
                aria-sort={col.sortKey && sort?.by === col.sortKey ? (sort.order === "asc" ? "ascending" : "descending") : undefined}
                className={cn("px-3 py-2.5 font-medium first:pl-5 last:pr-5", col.className)}
              >
                {col.sortKey && onSortChange ? <SortHeader col={col} sort={sort} onSortChange={onSortChange} /> : col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={cn("transition-opacity", isFetching && !isLoading && "opacity-60")}>
          {message ? (
            <tr>
              <td colSpan={colSpan} className="px-5 py-12 text-center">
                {message}
              </td>
            </tr>
          ) : (
            rows!.map((row) => {
              const key = rowKey(row)
              const isOpen = expandable && expanded.has(key)
              return (
                <Fragment key={key}>
                  <tr
                    onClick={expandable ? (event) => onRowClick(event, key) : undefined}
                    className={cn(
                      "border-b align-top last:border-0 hover:bg-accent/60",
                      expandable && "cursor-pointer",
                      isOpen && "border-b-0 bg-accent/40"
                    )}
                  >
                    {expandable && (
                      <td className="w-10 py-3 pl-4 align-top">
                        <button
                          type="button"
                          onClick={() => toggle(key)}
                          aria-expanded={isOpen}
                          aria-label={`${isOpen ? "Hide" : "Show"} ${expandLabel?.(row) ?? "details"}`}
                          className="flex size-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                        >
                          <ChevronRight className={cn("size-4 transition-transform", isOpen && "rotate-90")} />
                        </button>
                      </td>
                    )}
                    {columns.map((col) => (
                      <td key={col.header} className={cn("px-3 py-3 first:pl-5 last:pr-5", col.className)}>
                        {col.cell(row)}
                      </td>
                    ))}
                  </tr>
                  {isOpen && (
                    <tr className="border-b bg-accent/40 last:border-0">
                      <td colSpan={colSpan} className="px-4 pb-4">
                        {renderExpanded!(row)}
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}
