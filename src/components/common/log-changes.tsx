import { ArrowRight, Minus, Plus } from "lucide-react"
import type { ReactNode } from "react"

/** How one logged field is shown. */
export interface LogFieldConfig {
  label: string
  /** A value in words, e.g. true -> "Active". Plain text when left out. */
  format?: (value: unknown) => string
  /** For list fields ({added, removed}): the name of one item, e.g. a permission code -> its label. */
  item?: (code: string) => string
}

export type LogFieldConfigs = Record<string, LogFieldConfig>

type Mode = "created" | "deleted" | "changed"

function isFieldChange(value: unknown): value is { old: unknown; new: unknown } {
  return !!value && typeof value === "object" && "old" in value && "new" in value
}

function isListChange(value: unknown): value is { added?: string[]; removed?: string[] } {
  return !!value && typeof value === "object" && ("added" in value || "removed" in value)
}

function defaultFormat(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—"
  if (typeof value === "boolean") return value ? "Yes" : "No"
  if (Array.isArray(value)) return value.join(", ") || "—"
  return String(value)
}

/**
 * What one change-log row changed, one line per field: "Name: Hub -> Hub Dhaka",
 * list fields (permissions, depots) as green (+) and red (-) chips. A new record
 * shows only its values (`mode` created), a removed one only what it had.
 * The backend logs only the fields that changed, in the shape
 * {"field": {"old": x, "new": y}} or {"field": {"added": [...], "removed": [...]}}.
 */
export function LogChanges({
  changes,
  fields,
  mode,
  empty = "—",
}: {
  changes: Record<string, unknown>
  fields: LogFieldConfigs
  mode: Mode
  /** Shown when the row has no field changes (e.g. a password reset). */
  empty?: ReactNode
}) {
  const entries = Object.entries(changes)
  if (!entries.length) return <span className="text-sm text-muted-foreground">{empty}</span>

  return (
    <dl className="space-y-1.5">
      {entries.map(([field, change]) => {
        const config = fields[field]
        const format = (v: unknown) => (v === null || v === undefined ? "—" : (config?.format ?? defaultFormat)(v))
        let content: ReactNode
        if (isListChange(change)) {
          const name = config?.item ?? ((code: string) => code)
          const { added = [], removed = [] } = change
          content =
            added.length || removed.length ? (
              <span className="flex flex-wrap gap-1">
                {added.map((code) => (
                  <ListChip key={`+${code}`} added title={code}>
                    {name(code)}
                  </ListChip>
                ))}
                {removed.map((code) => (
                  <ListChip key={`-${code}`} title={code}>
                    {name(code)}
                  </ListChip>
                ))}
              </span>
            ) : (
              <span className="text-muted-foreground">None</span>
            )
        } else if (isFieldChange(change)) {
          if (mode === "created" || change.old === null) content = <Value>{format(change.new)}</Value>
          else if (mode === "deleted" || change.new === null) content = <Value muted>{format(change.old)}</Value>
          else
            content = (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <Value muted strike>
                  {format(change.old)}
                </Value>
                <ArrowRight className="size-3.5 text-muted-foreground" aria-label="to" />
                <Value>{format(change.new)}</Value>
              </span>
            )
        } else {
          content = <Value>{JSON.stringify(change)}</Value>
        }
        return (
          <div key={field} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-2">
            <dt className="pt-0.5 text-xs font-medium text-muted-foreground">{config?.label ?? field}</dt>
            <dd className="min-w-0 text-sm break-words">{content}</dd>
          </div>
        )
      })}
    </dl>
  )
}

function Value({ children, muted, strike }: { children: ReactNode; muted?: boolean; strike?: boolean }) {
  return (
    <span className={[muted ? "text-muted-foreground" : "font-medium", strike ? "line-through decoration-1" : ""].join(" ")}>
      {children}
    </span>
  )
}

function ListChip({ added, title, children }: { added?: boolean; title: string; children: ReactNode }) {
  return (
    <span
      title={title}
      className={
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium " +
        (added ? "bg-success-soft text-success" : "bg-danger-soft text-danger")
      }
    >
      {added ? <Plus className="size-3" aria-label="Added" /> : <Minus className="size-3" aria-label="Removed" />}
      {children}
    </span>
  )
}
