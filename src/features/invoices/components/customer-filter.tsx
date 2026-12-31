import { CheckIcon, ChevronDownIcon, XIcon } from "lucide-react"
import { useState } from "react"

import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useDebouncedValue } from "@/lib/use-debounced-value"
import { cn } from "@/lib/utils"

import { customerLabel, rememberCustomer } from "../customer-labels"
import { useInvoiceCustomerOptions } from "../hooks"

interface CustomerFilterProps {
  value: string
  onChange: (customerId: string) => void
  /** Narrow the suggestions to the picked depot / route. */
  depotCode?: string
  routeCode?: string
  className?: string
}

// The API needs at least this many letters before it searches.
const MIN_SEARCH = 2

/**
 * Pick one customer. There are far too many to load as a list, so the box
 * asks the server for the top 20 matches as you type (shop name or id).
 */
export function CustomerFilter({ value, onChange, depotCode, routeCode, className }: CustomerFilterProps) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState("")
  const search = useDebouncedValue(text.trim(), 300)
  const ready = search.length >= MIN_SEARCH
  const { data, isFetching } = useInvoiceCustomerOptions({ search, depot_code: depotCode, route_code: routeCode }, open && ready)
  const options = ready ? (data ?? []) : []
  options.forEach((o) => rememberCustomer(o.customer_id, o.shop_name))

  const label = value ? (customerLabel(value) ? `${customerLabel(value)} · ${value}` : value) : ""
  let emptyText = `Type at least ${MIN_SEARCH} letters of the shop name or the customer ID.`
  if (ready) emptyText = isFetching ? "Searching..." : "No customer found."

  return (
    <Popover
      modal
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setText("")
      }}
    >
      <div className={cn("relative", className)}>
        <PopoverTrigger asChild>
          <button
            type="button"
            role="combobox"
            aria-expanded={open}
            className={cn(
              "flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-card px-3 py-2 text-left text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none dark:bg-input/30 dark:hover:bg-input/50",
              "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
              value && "pr-8"
            )}
          >
            <span className={cn("truncate", !value && "text-muted-foreground")} title={label || undefined}>
              {label || "All customers"}
            </span>
            {!value && <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />}
          </button>
        </PopoverTrigger>
        {value && (
          <button
            type="button"
            aria-label="Clear customer"
            onClick={() => onChange("")}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          >
            <XIcon className="size-3.5" />
          </button>
        )}
      </div>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-72 p-0">
        {/* The server already filtered the list, so cmdk must not filter it again. */}
        <Command shouldFilter={false}>
          <CommandInput value={text} onValueChange={setText} placeholder="Shop name or customer ID" />
          <CommandList className="max-h-72">
            <CommandEmpty>{emptyText}</CommandEmpty>
            {options.length > 0 && (
              <CommandGroup>
                {options.map((o) => (
                  <CommandItem
                    key={o.customer_id}
                    value={o.customer_id}
                    onSelect={() => {
                      onChange(o.customer_id)
                      setOpen(false)
                    }}
                  >
                    <div className="min-w-0">
                      <p className="truncate">{o.shop_name}</p>
                      <p className="text-xs text-muted-foreground">
                        <code className="font-mono">{o.customer_id}</code> · route {o.route_code}
                      </p>
                    </div>
                    <CheckIcon className={cn("ml-auto size-4", o.customer_id === value ? "opacity-100" : "opacity-0")} />
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
