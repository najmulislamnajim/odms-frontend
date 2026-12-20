import { cn } from "@/lib/utils"

/** Result keys that count rows the step could not load (backend _ISSUE_KEYS). */
const ISSUE_KEYS = new Set(["rejected", "skipped"])

/**
 * A step's result as small chips: "inserted 1,204", "rejected 3".
 * Rejected / skipped above zero are highlighted, because they need an admin.
 */
export function DetailsChips({ details }: { details: Record<string, unknown> | null }) {
  const entries = Object.entries(details ?? {})
  if (!entries.length) return <span className="text-muted-foreground">—</span>

  return (
    <div className="flex flex-wrap gap-1.5">
      {entries.map(([key, value]) => {
        const isNumber = typeof value === "number"
        const isIssue = ISSUE_KEYS.has(key) && isNumber && value > 0
        return (
          <span
            key={key}
            className={cn(
              "inline-flex items-baseline gap-1 rounded-md border px-1.5 py-0.5 text-xs",
              isIssue ? "border-transparent bg-warning-soft text-warning" : "bg-card text-muted-foreground"
            )}
          >
            {key.replace(/_/g, " ")}
            <span className={cn("font-semibold tabular-nums", !isIssue && "text-foreground")}>
              {isNumber ? value.toLocaleString("en-IN") : JSON.stringify(value)}
            </span>
          </span>
        )
      })}
    </div>
  )
}
