import { AlertCircle, Inbox } from "lucide-react"
import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

export interface Column<T> {
  header: string
  cell: (row: T) => ReactNode
  /** Classes for both the header and the body cell (e.g. "text-right", "w-32"). */
  className?: string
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
              <th key={col.header} scope="col" className={cn("px-3 py-2.5 font-medium first:pl-5 last:pr-5", col.className)}>
                {col.header}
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
