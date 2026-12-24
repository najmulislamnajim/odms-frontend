import { Search } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"

import type { DepotOption } from "../types"

interface DepotPickerProps {
  options: DepotOption[]
  value: string[]
  onChange: (codes: string[]) => void
  disabled?: boolean
}

/** Pick the depots a user may see, from a searchable tick list (there are dozens of depots). */
export function DepotPicker({ options, value, onChange, disabled }: DepotPickerProps) {
  const [search, setSearch] = useState("")
  const selected = new Set(value)
  const term = search.trim().toLowerCase()
  const shown = options.filter(
    (d) => !term || d.depot_code.toLowerCase().includes(term) || d.depot_name.toLowerCase().includes(term)
  )
  const allShownSelected = shown.length > 0 && shown.every((d) => selected.has(d.depot_code))
  // A depot that is no longer active is not in the options, but the user may still have it.
  const missing = value.filter((code) => !options.some((d) => d.depot_code === code))

  /** Keeps the options' order, so the saved list reads the same way as the picker. */
  function setSelected(next: Set<string>) {
    onChange([...options.filter((d) => next.has(d.depot_code)).map((d) => d.depot_code), ...missing.filter((c) => next.has(c))])
  }

  function toggle(code: string, checked: boolean) {
    const next = new Set(selected)
    if (checked) next.add(code)
    else next.delete(code)
    setSelected(next)
  }

  function toggleShown() {
    const next = new Set(selected)
    for (const d of shown) {
      if (allShownSelected) next.delete(d.depot_code)
      else next.add(d.depot_code)
    }
    setSelected(next)
  }

  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="flex flex-wrap items-center gap-2 border-b bg-muted/40 p-2">
        <div className="relative min-w-40 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search depot code or name"
            aria-label="Search depots"
            className="h-8 pl-8"
            disabled={disabled}
          />
        </div>
        <span className="px-1 text-xs font-medium text-muted-foreground tabular-nums">
          {value.length} of {options.length} picked
        </span>
        {!disabled && (
          <Button type="button" variant="outline" size="sm" onClick={toggleShown} disabled={!shown.length}>
            {allShownSelected ? "Clear shown" : term ? "Pick shown" : "Pick all"}
          </Button>
        )}
      </div>
      <ul className="max-h-64 divide-y overflow-y-auto" aria-label="Depots">
        {missing.map((code) => (
          <li key={code} className="flex items-center gap-3 px-3 py-2 text-sm text-muted-foreground">
            <Checkbox checked disabled={disabled} onCheckedChange={(s) => toggle(code, s === true)} aria-label={`${code} (inactive depot)`} />
            <span className="font-mono text-xs">{code}</span>
            <span>Inactive depot</span>
          </li>
        ))}
        {shown.map((depot) => {
          const id = `depot-${depot.depot_code}`
          return (
            <li key={depot.depot_code}>
              <label htmlFor={id} className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-accent/60">
                <Checkbox
                  id={id}
                  checked={selected.has(depot.depot_code)}
                  disabled={disabled}
                  onCheckedChange={(s) => toggle(depot.depot_code, s === true)}
                />
                <span className="w-14 shrink-0 font-mono text-xs font-semibold">{depot.depot_code}</span>
                <span className="truncate">{depot.depot_name}</span>
              </label>
            </li>
          )
        })}
        {!shown.length && <li className="px-3 py-6 text-center text-sm text-muted-foreground">No depot matches "{search.trim()}".</li>}
      </ul>
    </div>
  )
}
