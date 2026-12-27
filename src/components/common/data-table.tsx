import { AlertCircle, ArrowDown, ArrowUp, ChevronsUpDown, Inbox } from "lucide-react"
import type { ReactNode } from "react"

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
}: DataTableProps<T>) {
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
              <td colSpan={columns.length} className="px-5 py-12 text-center">
                {message}
              </td>
            </tr>
          ) : (
            rows!.map((row) => (
              <tr key={rowKey(row)} className="border-b align-top last:border-0 hover:bg-accent/60">
                {columns.map((col) => (
                  <td key={col.header} className={cn("px-3 py-3 first:pl-5 last:pr-5", col.className)}>
                    {col.cell(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
