import { cn } from "@/lib/utils"

const TONES: Record<string, string> = {
  Delivered: "bg-success-soft text-success",
  Partial: "bg-warning-soft text-warning",
  Returned: "bg-danger-soft text-danger",
  Pending: "bg-muted text-muted-foreground",
}

/** Invoice status word with its color. The word carries the meaning, the color helps. */
export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold",
        TONES[status] ?? TONES.Pending
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  )
}
