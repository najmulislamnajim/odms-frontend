import { CalendarIcon } from "lucide-react"
import * as React from "react"
import type { DateRange } from "react-day-picker"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { formatRange, presets, toDate, toIso, type IsoRange } from "@/lib/date-range"
import { daysBetween, dhakaToday } from "@/lib/dhaka-time"
import { cn } from "@/lib/utils"

interface DateRangePickerProps {
  value: IsoRange
  onChange: (value: IsoRange) => void
  /** Latest day that can be picked; default today. */
  max?: string
  /** Longest range allowed, in days (counting both ends). */
  maxDays?: number
  className?: string
  id?: string
}

// Oldest year in the month/year dropdowns: data in ODMS does not go further back.
const FIRST_YEAR = 2020

/**
 * One date or a date range in one control. Quick picks apply at once; days picked
 * on the calendar apply with the Apply button (one click = that single day).
 */
export function DateRangePicker({ value, onChange, max, maxDays, className, id }: DateRangePickerProps) {
  const today = dhakaToday()
  const maxIso = max ?? today
  const [open, setOpen] = React.useState(false)
  const [draft, setDraft] = React.useState<DateRange | undefined>()

  function openChange(next: boolean) {
    if (next) setDraft({ from: toDate(value.from), to: toDate(value.to) })
    setOpen(next)
  }

  function apply(range: IsoRange) {
    onChange(range)
    setOpen(false)
  }

  const draftRange: IsoRange | null = draft?.from ? { from: toIso(draft.from), to: toIso(draft.to ?? draft.from) } : null
  const tooLong = !!(draftRange && maxDays && daysBetween(draftRange.from, draftRange.to) + 1 > maxDays)
  const activePreset = presets(today).find((p) => p.range.from === value.from && p.range.to === value.to)

  return (
    <Popover open={open} onOpenChange={openChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          id={id}
          className={cn(
            "flex h-9 w-full items-center gap-2 rounded-md border border-input bg-card px-3 py-2 text-left text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none dark:bg-input/30 dark:hover:bg-input/50",
            "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
            className
          )}
        >
          <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate">{formatRange(value)}</span>
          {activePreset && <span className="ml-auto pl-1 text-xs text-muted-foreground">{activePreset.label}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <div className="flex flex-col sm:flex-row">
          <div className="flex flex-wrap gap-1 border-b p-2 sm:w-36 sm:flex-col sm:flex-nowrap sm:border-r sm:border-b-0">
            {presets(today).filter((p) => !maxDays || daysBetween(p.range.from, p.range.to) + 1 <= maxDays).map((preset) => (
              <Button
                key={preset.label}
                variant={activePreset?.label === preset.label ? "secondary" : "ghost"}
                size="sm"
                className="justify-start"
                onClick={() => apply(preset.range)}
              >
                {preset.label}
              </Button>
            ))}
          </div>
          <div>
            <Calendar
              mode="range"
              selected={draft}
              onSelect={setDraft}
              defaultMonth={draft?.from ?? toDate(value.from)}
              disabled={{ after: toDate(maxIso) }}
              captionLayout="dropdown"
              startMonth={new Date(FIRST_YEAR, 0)}
              endMonth={toDate(maxIso)}
              today={toDate(today)}
            />
            <div className="flex items-center justify-between gap-3 border-t px-3 py-2">
              <span className={cn("text-xs tabular-nums", tooLong ? "text-danger" : "text-muted-foreground")}>
                {tooLong ? `Pick at most ${maxDays} days` : draftRange ? formatRange(draftRange) : "Pick a day or a range"}
              </span>
              <Button size="sm" disabled={!draftRange || tooLong} onClick={() => draftRange && !tooLong && apply(draftRange)}>
                Apply
              </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
