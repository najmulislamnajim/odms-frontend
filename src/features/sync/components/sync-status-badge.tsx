import { CheckCircle2, CircleDashed, Loader2, TriangleAlert, XCircle } from "lucide-react"

import { cn } from "@/lib/utils"

import { STATUS_LABELS } from "../constants"
import type { SyncDayStatus } from "../types"

const STYLES: Record<SyncDayStatus, { className: string; icon: typeof CheckCircle2 }> = {
  success: { className: "bg-success-soft text-success", icon: CheckCircle2 },
  partial: { className: "bg-warning-soft text-warning", icon: TriangleAlert },
  failed: { className: "bg-danger-soft text-danger", icon: XCircle },
  running: { className: "bg-info-soft text-info", icon: Loader2 },
  not_run: { className: "bg-muted text-muted-foreground", icon: CircleDashed },
}

/** Sync status word with its color and icon. The word carries the meaning, color and icon help. */
export function SyncStatusBadge({ status, className }: { status: SyncDayStatus; className?: string }) {
  const style = STYLES[status] ?? STYLES.not_run
  const Icon = style.icon
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        style.className,
        className
      )}
    >
      <Icon className={cn("size-3.5", status === "running" && "animate-spin motion-reduce:animate-none")} />
      {STATUS_LABELS[status] ?? status}
    </span>
  )
}

/** Open / Resolved pill for a reject or skip row. */
export function ResolvedBadge({ resolved }: { resolved: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        resolved ? "bg-success-soft text-success" : "bg-warning-soft text-warning"
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {resolved ? "Resolved" : "Open"}
    </span>
  )
}
