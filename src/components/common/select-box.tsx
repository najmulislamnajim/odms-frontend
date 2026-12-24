import { CheckIcon, ChevronDownIcon } from "lucide-react"
import * as React from "react"

import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"

export interface SelectOption {
  value: string
  label: React.ReactNode
  /** Words the search box matches, when the label is not plain text (e.g. "D001 Dhaka"). */
  searchText?: string
  disabled?: boolean
}

interface SelectBoxProps {
  value: string
  onValueChange: (value: string) => void
  options: SelectOption[]
  /** Shown while nothing is picked (value "" with no "" option). */
  placeholder?: string
  /** Long lists (depots, roles): a popup with a search box instead of a plain list. */
  searchable?: boolean
  searchPlaceholder?: string
  emptyText?: string
  id?: string
  className?: string
  disabled?: boolean
  onBlur?: () => void
  "aria-invalid"?: boolean
  "aria-label"?: string
}

// Radix Select does not allow "" as an item value, but our filters use "" for "All".
const EMPTY = "__empty__"
const toInner = (value: string) => (value === "" ? EMPTY : value)
const toOuter = (value: string) => (value === EMPTY ? "" : value)

// cmdk's default search is fuzzy ("dha" also finds "D006 Chattogram"). Plain "contains" is clearer here.
function containsFilter(value: string, search: string, keywords?: string[]) {
  const text = [value, ...(keywords ?? [])].join(" ").toLowerCase()
  return text.includes(search.trim().toLowerCase()) ? 1 : 0
}

/**
 * The panel's dropdown. A plain shadcn Select for short lists, and a searchable
 * combobox (Popover + Command) when `searchable` is set.
 */
export function SelectBox({ searchable, ...props }: SelectBoxProps) {
  return searchable ? <SearchableSelect {...props} /> : <PlainSelect {...props} />
}

function PlainSelect({
  value,
  onValueChange,
  options,
  placeholder,
  id,
  className,
  disabled,
  onBlur,
  "aria-invalid": ariaInvalid,
  "aria-label": ariaLabel,
}: Omit<SelectBoxProps, "searchable">) {
  const hasEmptyOption = options.some((o) => o.value === "")
  // "" with no "All" option means nothing picked yet: Radix shows the placeholder.
  const inner = value === "" && !hasEmptyOption ? "" : toInner(value)

  return (
    <Select
      value={inner}
      onValueChange={(v) => onValueChange(toOuter(v))}
      disabled={disabled}
      onOpenChange={(open) => !open && onBlur?.()}
    >
      <SelectTrigger id={id} className={cn("w-full", className)} aria-invalid={ariaInvalid} aria-label={ariaLabel}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent position="popper" className="max-h-72">
        {options.map((o) => (
          <SelectItem key={o.value} value={toInner(o.value)} disabled={o.disabled}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function SearchableSelect({
  value,
  onValueChange,
  options,
  placeholder = "Choose...",
  searchPlaceholder = "Search...",
  emptyText = "Nothing found.",
  id,
  className,
  disabled,
  onBlur,
  "aria-invalid": ariaInvalid,
  "aria-label": ariaLabel,
}: Omit<SelectBoxProps, "searchable">) {
  const [open, setOpen] = React.useState(false)
  const picked = options.find((o) => o.value === value)

  return (
    <Popover
      // Modal so the list scrolls with the mouse wheel inside a Sheet too.
      modal
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) onBlur?.()
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-invalid={ariaInvalid}
          aria-label={ariaLabel}
          disabled={disabled}
          className={cn(
            "flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-card px-3 py-2 text-left text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none dark:bg-input/30 dark:hover:bg-input/50",
            "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
            "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
            "disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
        >
          <span className={cn("truncate", !picked && "text-muted-foreground")}>{picked ? picked.label : placeholder}</span>
          <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-64 p-0">
        <Command filter={containsFilter}>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList className="max-h-72">
            <CommandEmpty>{emptyText}</CommandEmpty>
            <CommandGroup>
              {options.map((o) => (
                <CommandItem
                  key={o.value}
                  // cmdk filters on value + keywords; the empty "All" option still needs a unique value.
                  value={toInner(o.value)}
                  keywords={[o.searchText ?? (typeof o.label === "string" ? o.label : o.value)]}
                  disabled={o.disabled}
                  onSelect={() => {
                    onValueChange(o.value)
                    setOpen(false)
                  }}
                >
                  <span className="truncate">{o.label}</span>
                  <CheckIcon className={cn("ml-auto size-4", o.value === value ? "opacity-100" : "opacity-0")} />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
