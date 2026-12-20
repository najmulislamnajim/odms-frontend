import { RotateCcw } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { dhakaToday } from "@/lib/dhaka-time"

interface ListFilterBarProps {
  dateFrom: string
  dateTo: string
  onChange: (changes: Record<string, string>) => void
  onReset: () => void
  isFiltered: boolean
  rangeError: string | null
  /** Extra filters of this list (status, reason, ...). */
  children?: ReactNode
}

/** Date range plus the page's own filters, and a reset back to today. */
export function ListFilterBar({ dateFrom, dateTo, onChange, onReset, isFiltered, rangeError, children }: ListFilterBarProps) {
  const today = dhakaToday()
  return (
    <div className="space-y-2 px-5 pb-4">
      <div className="flex flex-wrap items-end gap-3">
        <FilterField label="From">
          <Input
            type="date"
            className="w-40"
            value={dateFrom}
            max={today}
            onChange={(e) => onChange({ date_from: e.target.value })}
            aria-invalid={!!rangeError}
          />
        </FilterField>
        <FilterField label="To">
          <Input
            type="date"
            className="w-40"
            value={dateTo}
            max={today}
            onChange={(e) => onChange({ date_to: e.target.value })}
            aria-invalid={!!rangeError}
          />
        </FilterField>
        {children}
        {isFiltered && (
          <Button variant="ghost" size="sm" onClick={onReset} className="text-muted-foreground">
            <RotateCcw className="size-3.5" /> Reset
          </Button>
        )}
      </div>
      {rangeError && <p className="text-sm text-danger" role="alert">{rangeError}</p>}
    </div>
  )
}

/** Small label above one filter control. */
export function FilterField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  )
}
