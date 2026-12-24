import { CalendarIcon, XIcon } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { dhakaToday, formatDate } from "@/lib/dhaka-time"
import { cn } from "@/lib/utils"

interface DatePickerProps {
  /** "YYYY-MM-DD", or "" for no date. Same format the API uses. */
  value: string
  onChange: (value: string) => void
  min?: string
  max?: string
  placeholder?: string
  /** Show a small x to clear the date. Off for a date that is always needed. */
  clearable?: boolean
  id?: string
  className?: string
  disabled?: boolean
  "aria-invalid"?: boolean
}

// The calendar works with local Date objects; we keep the date as a plain calendar day.
function toDate(iso: string | undefined): Date | undefined {
  if (!iso) return undefined
  const [y, m, d] = iso.split("-").map(Number)
  return y && m && d ? new Date(y, m - 1, d) : undefined
}

function toIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// Oldest year in the month/year dropdowns: data in ODMS does not go further back.
const FIRST_YEAR = 2020

/** A button that opens a shadcn Calendar in a popover. Replaces <input type="date">. */
export function DatePicker({
  value,
  onChange,
  min,
  max,
  placeholder = "Pick a date",
  clearable = true,
  id,
  className,
  disabled,
  "aria-invalid": ariaInvalid,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const selected = toDate(value)
  const minDate = toDate(min)
  const maxDate = toDate(max)
  const today = toDate(dhakaToday())!
  const lastYear = Math.max(maxDate?.getFullYear() ?? today.getFullYear(), today.getFullYear())

  const disabledDays = [
    ...(minDate ? [{ before: minDate }] : []),
    ...(maxDate ? [{ after: maxDate }] : []),
  ]
  const todayAllowed = (!minDate || today >= minDate) && (!maxDate || today <= maxDate)

  function pick(date: Date | undefined) {
    if (!date) return
    onChange(toIso(date))
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className={cn("relative w-full", className)}>
        <PopoverTrigger asChild>
          <button
            type="button"
            id={id}
            disabled={disabled}
            aria-invalid={ariaInvalid}
            className={cn(
              "flex h-9 w-full items-center gap-2 rounded-md border border-input bg-card px-3 py-2 text-left text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none dark:bg-input/30 dark:hover:bg-input/50",
              "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
              "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
              "disabled:cursor-not-allowed disabled:opacity-50",
              clearable && value && "pr-8"
            )}
          >
            <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
            <span className={cn("truncate", !value && "text-muted-foreground")}>{value ? formatDate(value) : placeholder}</span>
          </button>
        </PopoverTrigger>
        {clearable && value && !disabled && (
          <button
            type="button"
            aria-label="Clear date"
            onClick={() => onChange("")}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          >
            <XIcon className="size-3.5" />
          </button>
        )}
      </div>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={pick}
          defaultMonth={selected ?? maxDate ?? today}
          disabled={disabledDays}
          captionLayout="dropdown"
          startMonth={new Date(FIRST_YEAR, 0)}
          endMonth={new Date(lastYear, 11)}
          today={today}
        />
        {todayAllowed && (
          <div className="flex justify-end border-t px-3 py-2">
            <Button variant="ghost" size="sm" onClick={() => pick(today)}>
              Today
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
