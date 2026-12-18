import { useState } from "react"
import { ArrowDownRight, ArrowUpRight, Banknote, FileText, PackageCheck, Undo2 } from "lucide-react"

import { useMe } from "@/features/auth/hooks"
import { cn } from "@/lib/utils"

import { StatusBadge } from "../components/status-badge"
import { DEPOT_PROGRESS, KPIS, RECENT_INVOICES, STATUS_BREAKDOWN, TOP_DAS } from "../sample-data"

const KPI_ICONS = { invoices: FileText, delivered: PackageCheck, collected: Banknote, returns: Undo2 }

const BAR_TONES = {
  success: "bg-success",
  warning: "bg-[#d97706]",
  danger: "bg-destructive",
  muted: "bg-input",
}

/** Greeting and date in Bangladesh time, read once when the page opens. */
function readToday() {
  const now = new Date()
  const h = Number(now.toLocaleString("en-US", { timeZone: "Asia/Dhaka", hour: "numeric", hourCycle: "h23" }))
  return {
    greeting: h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening",
    date: now.toLocaleDateString("en-GB", {
      timeZone: "Asia/Dhaka",
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
  }
}

function Card({ title, action, className, children }: { title: string; action?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("rounded-xl border bg-card p-5 shadow-sm sm:p-6", className)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-base font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  )
}

export function DashboardPage() {
  const { data: me } = useMe()
  const totalInvoices = STATUS_BREAKDOWN.reduce((sum, s) => sum + s.value, 0)
  const [today] = useState(readToday)

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">{today.date}</p>
          <h2 className="text-2xl font-bold tracking-tight">
            {today.greeting}, {me?.name?.split(" ")[0] ?? "there"}
          </h2>
        </div>
        <span className="rounded-md bg-warning-soft px-2.5 py-1 text-xs font-semibold text-warning">
          Sample data, not live yet
        </span>
      </div>

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {KPIS.map((kpi) => {
          const Icon = KPI_ICONS[kpi.key]
          return (
            <div key={kpi.key} className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-muted-foreground">{kpi.label}</p>
                <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  <Icon className="size-[18px]" />
                </span>
              </div>
              <p className="mt-3 text-[28px] leading-none font-bold tabular-nums">{kpi.value}</p>
              <p className={cn("mt-2 flex items-center gap-1 text-xs font-medium", kpi.good ? "text-success" : "text-danger")}>
                {kpi.trend === "up" ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                {kpi.note}
              </p>
            </div>
          )
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        {/* Status breakdown + depot progress */}
        <Card title="Today's deliveries">
          <div className="flex h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label="Invoice status share">
            {STATUS_BREAKDOWN.map((s) => (
              <div key={s.label} className={BAR_TONES[s.tone]} style={{ width: `${(s.value / totalInvoices) * 100}%` }} />
            ))}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
            {STATUS_BREAKDOWN.map((s) => (
              <li key={s.label} className="flex items-center gap-2 text-sm">
                <span className={cn("size-2.5 rounded-full", BAR_TONES[s.tone])} />
                <span className="text-muted-foreground">{s.label}</span>
                <span className="font-semibold tabular-nums">{s.value.toLocaleString("en-IN")}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 space-y-4">
            <p className="text-sm font-semibold">By depot</p>
            {DEPOT_PROGRESS.map((d) => {
              const pct = Math.round((d.delivered / d.total) * 100)
              return (
                <div key={d.code}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate">
                      <span className="font-semibold">{d.code}</span>{" "}
                      <span className="text-muted-foreground">{d.name}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">
                      {d.delivered}/{d.total} · <span className="font-semibold text-foreground">{pct}%</span>
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        {/* Top DAs */}
        <Card title="Top delivery assistants">
          <ol className="space-y-1">
            {TOP_DAS.map((da, i) => (
              <li key={da.name} className="flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-accent">
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    i === 0 ? "bg-brand-red text-white" : "bg-secondary text-secondary-foreground"
                  )}
                >
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{da.name}</p>
                  <p className="text-xs text-muted-foreground">{da.depot} · {da.delivered} delivered</p>
                </div>
                <span className="text-sm font-semibold tabular-nums">{da.collected}</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 px-2 text-xs text-muted-foreground">Collected amount in BDT</p>
        </Card>
      </div>

      {/* Recent invoices */}
      <Card title="Recent invoices">
        <div className="-mx-5 overflow-x-auto sm:-mx-6">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-y bg-muted text-left text-[13px] text-muted-foreground">
                <th className="px-5 py-2.5 font-medium sm:px-6">Invoice</th>
                <th className="px-3 py-2.5 font-medium">Customer</th>
                <th className="px-3 py-2.5 font-medium">DA</th>
                <th className="px-3 py-2.5 font-medium">Depot</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-5 py-2.5 text-right font-medium sm:px-6">Amount (BDT)</th>
              </tr>
            </thead>
            <tbody>
              {RECENT_INVOICES.map((row) => (
                <tr key={row.invoice} className="border-b last:border-0 hover:bg-accent">
                  <td className="px-5 py-3 font-medium tabular-nums sm:px-6">{row.invoice}</td>
                  <td className="px-3 py-3">{row.customer}</td>
                  <td className="px-3 py-3">{row.da}</td>
                  <td className="px-3 py-3">{row.depot}</td>
                  <td className="px-3 py-3"><StatusBadge status={row.status} /></td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums sm:px-6">{row.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
