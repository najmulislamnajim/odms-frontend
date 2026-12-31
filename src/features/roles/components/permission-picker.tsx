import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { PERMISSIONS } from "@/app/permissions"

import { groupLabel } from "../constants"
import type { PermissionInfo } from "../types"

interface PermissionPickerProps {
  catalog: PermissionInfo[]
  value: string[]
  onChange: (codes: string[]) => void
  disabled?: boolean
}

/**
 * Extra conditions the backend adds on top of a permission (see ACCESS in
 * src/app/access.ts), so a ticked box that will not open anything is explained.
 */
const PERMISSION_NOTES: Record<string, string> = {
  [PERMISSIONS.SYNC_RUN]: "Works only for roles with all depots.",
  [PERMISSIONS.DEPOT_MANAGE]: "Works only for users with more than one depot.",
}

/**
 * Tick boxes for every permission, as tiles: the label says what the user can
 * do, the small line shows the area and the code that the backend checks.
 */
export function PermissionPicker({ catalog, value, onChange, disabled }: PermissionPickerProps) {
  const selected = new Set(value)
  const allSelected = catalog.length > 0 && catalog.every((p) => selected.has(p.code))

  function toggle(code: string, checked: boolean) {
    // Keep the catalog order, so the saved list reads the same way as the form.
    const next = new Set(selected)
    if (checked) next.add(code)
    else next.delete(code)
    onChange(catalog.filter((p) => next.has(p.code)).map((p) => p.code))
  }

  return (
    <section className="space-y-3" aria-labelledby="role-permissions-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 id="role-permissions-title" className="text-sm font-semibold">
            Permissions{" "}
            <span className="ml-1 rounded bg-secondary px-1.5 py-0.5 text-xs font-semibold tabular-nums text-secondary-foreground">
              {selected.size} of {catalog.length}
            </span>
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            What users of this role can do in the panel. Panel users, roles and billing rules are for the system admin only.
          </p>
        </div>
        {!disabled && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange(allSelected ? [] : catalog.map((p) => p.code))}
          >
            {allSelected ? "Clear all" : "Select all"}
          </Button>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {catalog.map((permission) => {
          const checked = selected.has(permission.code)
          const id = `perm-${permission.code}`
          return (
            <label
              key={permission.code}
              htmlFor={id}
              className={cn(
                "flex items-start gap-3 rounded-lg border p-3 transition-colors",
                disabled ? "cursor-default" : "cursor-pointer hover:bg-accent/60",
                checked && "border-primary/40 bg-primary/5 dark:bg-primary/10"
              )}
            >
              <Checkbox
                id={id}
                className="mt-0.5"
                checked={checked}
                disabled={disabled}
                onCheckedChange={(state) => toggle(permission.code, state === true)}
              />
              <span className="min-w-0">
                <span className="block text-sm leading-snug font-medium">{permission.label}</span>
                <span className="mt-1 block truncate text-xs text-muted-foreground">
                  {groupLabel(permission.group)} · <code className="font-mono">{permission.code}</code>
                </span>
                {PERMISSION_NOTES[permission.code] && (
                  <span className="mt-1 block text-xs text-warning">{PERMISSION_NOTES[permission.code]}</span>
                )}
              </span>
            </label>
          )
        })}
      </div>
    </section>
  )
}
