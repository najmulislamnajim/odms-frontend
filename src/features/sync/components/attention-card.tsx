import { CheckCircle2, ChevronRight, FileX2, UserX } from "lucide-react"
import { Link } from "react-router"

import { cn } from "@/lib/utils"

import { skipReasonLabel } from "../constants"
import { syncTabHref } from "../sync-tabs"
import type { SyncSummary } from "../types"

/** Open problems of the date, each linking to its filtered list. */
export function AttentionCard({ summary }: { summary: SyncSummary }) {
  const date = summary.sync_date
  const open = { date_from: date, date_to: date, resolved: "false" }
  const skips = Object.entries(summary.unresolved_transform_skips).filter(([, count]) => count > 0)
  const totalSkips = skips.reduce((sum, [, count]) => sum + count, 0)
  const nothingOpen = summary.unresolved_customer_rejects === 0 && totalSkips === 0

  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6 xl:self-start">
      <h3 className="text-base font-semibold">Needs attention</h3>
      <p className="mt-1 text-xs text-muted-foreground">Rows SAP sent that ODMS could not load yet.</p>

      {nothingOpen ? (
        <div className="mt-6 flex flex-col items-center gap-2 py-4 text-center">
          <CheckCircle2 className="size-8 text-success" />
          <p className="text-sm font-semibold">Nothing to fix</p>
          <p className="text-xs text-muted-foreground">No open customer rejects or invoice skips for this date.</p>
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          <AttentionRow
            to={syncTabHref("customer-rejects", open)}
            icon={<UserX className="size-[18px]" />}
            title="Customer rejects"
            hint="Customer's route is not in ODMS"
            count={summary.unresolved_customer_rejects}
          />
          <AttentionRow
            to={syncTabHref("transform-skips", open)}
            icon={<FileX2 className="size-[18px]" />}
            title="Invoice skips"
            hint="Invoice's customer or DA is not in ODMS"
            count={totalSkips}
          >
            {skips.map(([reason, count]) => (
              <Link
                key={reason}
                to={syncTabHref("transform-skips", { ...open, reason })}
                className="group flex items-center justify-between gap-4 px-4 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <span className="pl-[52px]">{skipReasonLabel(reason)}</span>
                <span className="flex items-center gap-3">
                  <span className="font-semibold text-foreground tabular-nums">{count.toLocaleString("en-IN")}</span>
                  <ChevronRight className="size-4 opacity-60 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </AttentionRow>
        </ul>
      )}
    </section>
  )
}

interface AttentionRowProps {
  to: string
  icon: React.ReactNode
  title: string
  hint: string
  count: number
  /** Breakdown rows shown inside the same box, under a divider. */
  children?: React.ReactNode
}

function AttentionRow({ to, icon, title, hint, count, children }: AttentionRowProps) {
  const hasBreakdown = Array.isArray(children) ? children.length > 0 : !!children
  return (
    <li className="overflow-hidden rounded-lg border">
      <Link to={to} className="group flex items-center gap-4 p-4 transition-colors hover:bg-accent">
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg",
            count > 0 ? "bg-warning-soft text-warning" : "bg-muted text-muted-foreground"
          )}
        >
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{title}</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>
        </span>
        <span className="flex shrink-0 items-center gap-3 pl-2">
          <span className="text-lg font-bold tabular-nums">{count.toLocaleString("en-IN")}</span>
          <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
        </span>
      </Link>
      {hasBreakdown && <div className="divide-y border-t">{children}</div>}
    </li>
  )
}
