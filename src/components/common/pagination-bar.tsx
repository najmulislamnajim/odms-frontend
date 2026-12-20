import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/ui/native-select"
import type { Pagination } from "@/types/api"

interface PaginationBarProps {
  pagination: Pagination | undefined
  onPageChange: (page: number) => void
  pageSizes?: readonly number[]
  onPageSizeChange?: (size: number) => void
}

/** "Showing 51–100 of 340" with page size and previous / next buttons. */
export function PaginationBar({ pagination, onPageChange, pageSizes, onPageSizeChange }: PaginationBarProps) {
  if (!pagination) return null
  const { page, page_size, total } = pagination
  const pages = Math.max(1, Math.ceil(total / page_size))
  const first = total === 0 ? 0 : (page - 1) * page_size + 1
  const last = Math.min(page * page_size, total)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 text-sm">
      <p className="text-muted-foreground tabular-nums">
        Showing <span className="font-semibold text-foreground">{first.toLocaleString("en-IN")}</span>–
        <span className="font-semibold text-foreground">{last.toLocaleString("en-IN")}</span> of{" "}
        <span className="font-semibold text-foreground">{total.toLocaleString("en-IN")}</span>
      </p>
      <div className="flex items-center gap-2">
        {pageSizes && onPageSizeChange && (
          <label className="flex items-center gap-2 text-muted-foreground">
            <span className="hidden sm:inline">Rows</span>
            <NativeSelect
              className="w-20"
              value={page_size}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label="Rows per page"
            >
              {pageSizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </NativeSelect>
          </label>
        )}
        <Button variant="outline" size="icon-sm" aria-label="Previous page" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft className="size-4" />
        </Button>
        <span className="min-w-16 text-center tabular-nums">
          {page} / {pages}
        </span>
        <Button variant="outline" size="icon-sm" aria-label="Next page" disabled={page >= pages} onClick={() => onPageChange(page + 1)}>
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  )
}
