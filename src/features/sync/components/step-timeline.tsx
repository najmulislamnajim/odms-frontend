import { cn } from "@/lib/utils"
import { formatDuration, formatTime } from "@/lib/dhaka-time"

import { SYNC_STEPS, stepDescription, stepLabel } from "../constants"
import type { SyncDayStatus, SyncLog, SyncSummary } from "../types"
import { DetailsChips } from "./details-chips"
import { SyncStatusBadge } from "./sync-status-badge"
import { useNow } from "./use-now"

const DOT: Record<SyncDayStatus, string> = {
  success: "bg-success text-white dark:text-background",
  partial: "bg-[#d97706] text-white",
  failed: "bg-destructive text-white",
  running: "bg-info text-white dark:text-background",
  not_run: "border-2 border-dashed border-input bg-card text-muted-foreground",
}

/** The summary's steps in run order, with steps that never ran filled in as "not run". */
function orderedSteps(summary: SyncSummary): { step: string; log: SyncLog | null }[] {
  const byType = new Map(summary.steps.map((log) => [log.sync_type, log]))
  const known: string[] = [...SYNC_STEPS]
  // A step the backend added later still shows, after the known ones.
  const extra = [...summary.steps.map((l) => l.sync_type), ...summary.missing_steps].filter((s) => !known.includes(s))
  return [...known, ...new Set(extra)].map((step) => ({ step, log: byType.get(step) ?? null }))
}

/** One row per sync step: number, name, status, timing, result and error. */
export function StepTimeline({ summary }: { summary: SyncSummary }) {
  const steps = orderedSteps(summary)
  const anyRunning = summary.steps.some((s) => s.status === "running")
  const now = useNow(anyRunning)

  return (
    <ol className="relative">
      {steps.map(({ step, log }, index) => {
        const status: SyncDayStatus = log?.status ?? "not_run"
        const isLast = index === steps.length - 1
        return (
          <li key={step} className="relative flex gap-4 pb-6 last:pb-0">
            {/* Line joining this step's dot to the next one. */}
            {!isLast && <span className="absolute top-8 bottom-0 left-[15px] w-px bg-border" aria-hidden />}
            <span
              className={cn(
                "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                DOT[status],
                status === "running" && "ring-4 ring-info/25 motion-safe:animate-pulse"
              )}
              aria-hidden
            >
              {index + 1}
            </span>

            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h4 className="text-sm font-semibold">{stepLabel(step)}</h4>
                {!log && summary.status === "running" ? (
                  <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">Waiting</span>
                ) : (
                  <SyncStatusBadge status={status} />
                )}
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">{stepDescription(step)}</p>

              {log && (
                <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                  Started {formatTime(log.started_at)}
                  {" · "}
                  {log.ended_at ? (
                    <>took {formatDuration(log.started_at, log.ended_at)}</>
                  ) : (
                    // `now` makes this tick while the step runs.
                    <>running for {formatDuration(log.started_at, new Date(now).toISOString())}</>
                  )}
                </p>
              )}
              {log?.details && (
                <div className="mt-2">
                  <DetailsChips details={log.details} />
                </div>
              )}
              {log?.error_message && (
                <pre className="mt-2 rounded-md bg-danger-soft px-3 py-2 font-sans text-xs whitespace-pre-wrap text-danger [overflow-wrap:anywhere]">
                  {log.error_message}
                </pre>
              )}
              {!log && summary.status !== "not_run" && summary.status !== "running" && (
                <p className="mt-2 text-xs text-muted-foreground">Did not run for this date.</p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
