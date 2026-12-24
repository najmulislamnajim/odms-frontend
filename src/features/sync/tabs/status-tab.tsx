import { RefreshCw } from "lucide-react"
import { useEffect, useState } from "react"
import { useSearchParams } from "react-router"

import { DatePicker } from "@/components/common/date-picker"
import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/api-client"
import { dhakaToday, formatDate, formatTime } from "@/lib/dhaka-time"
import { cn } from "@/lib/utils"

import { AttentionCard } from "../components/attention-card"
import { RunSyncButton } from "../components/run-sync-button"
import { StepTimeline } from "../components/step-timeline"
import { SyncStatusBadge } from "../components/sync-status-badge"
import { SYNC_STEPS, stepLabel } from "../constants"
import { useSyncSummary } from "../hooks"
import type { SyncSummary } from "../types"

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** After "Run sync", keep polling this long even before the first step shows as running. */
const WATCH_AFTER_START_MS = 30_000

/** One sentence that explains the day's status. */
function statusSentence(summary: SyncSummary): string {
  const total = SYNC_STEPS.length
  switch (summary.status) {
    case "not_run":
      return "No sync has run for this date yet."
    case "running": {
      const step = summary.steps.find((s) => s.status === "running")
      return step ? `Running ${stepLabel(step.sync_type)}. This page updates every few seconds.` : "Sync is running."
    }
    case "success":
      return `All ${total} steps finished without problems.`
    case "failed": {
      const step = summary.steps.find((s) => s.status === "failed")
      return step ? `${stepLabel(step.sync_type)} failed, so the steps after it did not run.` : "A step failed."
    }
    case "partial":
      if (summary.missing_steps.length) {
        return `${summary.missing_steps.length} of ${total} steps did not run for this date.`
      }
      return "All steps finished, but some rows were left out. See Needs attention."
  }
}

/** Status tab: one date's sync, overall status, each step, open problems, and a button to run it. */
export function StatusTab() {
  const [searchParams, setSearchParams] = useSearchParams()
  const today = dhakaToday()
  const dateParam = searchParams.get("date")
  const syncDate = dateParam && ISO_DATE.test(dateParam) ? dateParam : today

  const [watching, setWatching] = useState(false)
  useEffect(() => {
    if (!watching) return
    const id = setTimeout(() => setWatching(false), WATCH_AFTER_START_MS)
    return () => clearTimeout(id)
  }, [watching])

  const { data: summary, isLoading, error, isFetching, refetch, dataUpdatedAt } = useSyncSummary(syncDate, watching)
  const isRunning = summary?.status === "running"

  function changeDate(value: string) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        // Today is the default, so it stays out of the URL.
        if (value && value !== today) next.set("date", value)
        else next.delete("date")
        return next
      },
      { replace: true }
    )
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">Sync date</span>
            <DatePicker className="w-44" value={syncDate} max={today} clearable={false} onChange={(value) => changeDate(value)} />
          </label>
          {syncDate !== today && (
            <Button variant="ghost" onClick={() => changeDate(today)}>
              Today
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Refresh" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={cn("size-4", isFetching && "animate-spin motion-reduce:animate-none")} />
          </Button>
          <RunSyncButton syncDate={syncDate} disabled={isRunning} onStarted={() => setWatching(true)} />
        </div>
      </div>

      {isLoading && <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Loading sync status...</div>}
      {error && !summary && (
        <div className="rounded-xl border bg-card p-6 text-sm text-danger" role="alert">
          {getErrorMessage(error)}
        </div>
      )}

      {summary && (
        <>
          {/* Status of the day */}
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">Sync for {formatDate(summary.sync_date)}</p>
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <SyncStatusBadge status={summary.status} className="px-3 py-1 text-sm" />
                <p className="text-sm font-medium">{statusSentence(summary)}</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground tabular-nums">
              {isRunning || watching ? "Live · " : ""}Updated {formatTime(new Date(dataUpdatedAt).toISOString())}
            </p>
          </section>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
              <h3 className="mb-5 text-base font-semibold">Steps</h3>
              <StepTimeline summary={summary} />
            </section>
            <AttentionCard summary={summary} />
          </div>
        </>
      )}
    </div>
  )
}
