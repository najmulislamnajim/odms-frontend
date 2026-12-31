import { AlertTriangle, Banknote, CheckCircle2, PackageCheck, PackageOpen, Undo2 } from "lucide-react"

import { Tag } from "@/features/users/components/user-badges"
import { dhakaToday, formatDateTime } from "@/lib/dhaka-time"
import { cn } from "@/lib/utils"

import { amount, formatTaka } from "../constants"
import type { BillingMethod, InvoiceRecord } from "../types"

/** Where an invoice stands: delivery first, then collection, plus any return. */
export function InvoiceStatusTags({ invoice }: { invoice: InvoiceRecord }) {
  const due = amount(invoice.due_value)
  const overdue = invoice.billing_date < dhakaToday()
  return (
    <div className="flex flex-col items-start gap-1">
      {invoice.delivery_status ? (
        <Tag className="bg-success-soft text-success">
          <span title={`Delivered ${formatDateTime(invoice.delivery_datetime)}`} className="inline-flex items-center gap-1">
            <PackageCheck className="size-3" /> Delivered
          </span>
        </Tag>
      ) : (
        <Tag className="bg-warning-soft text-warning">
          <PackageOpen className="size-3" /> Delivery pending
        </Tag>
      )}
      {invoice.delivery_status &&
        (invoice.cash_collection_status ? (
          <Tag className="bg-success-soft text-success">
            <span title={`Collected ${formatDateTime(invoice.cash_collection_datetime)}`} className="inline-flex items-center gap-1">
              <CheckCircle2 className="size-3" /> Collected
            </span>
          </Tag>
        ) : due > 0 && overdue ? (
          <Tag className="bg-danger-soft text-danger">
            <AlertTriangle className="size-3" /> Overdue
          </Tag>
        ) : due > 0 ? (
          <Tag className="bg-info-soft text-info">
            <Banknote className="size-3" /> Collection pending
          </Tag>
        ) : null)}
      {invoice.return_status && (
        <Tag className="bg-muted text-muted-foreground">
          <Undo2 className="size-3" /> {invoice.return_type === "full" ? "Full return" : "Partial return"}
        </Tag>
      )}
    </div>
  )
}

/** "Cash" / "Credit" pill; nothing while the billing rules have not run yet. */
export function BillingMethodPill({ method }: { method: BillingMethod | null }) {
  if (!method) return null
  return (
    <span
      className={cn(
        "rounded px-1.5 py-px text-[11px] font-semibold uppercase",
        method === "cash" ? "bg-success-soft text-success" : "bg-info-soft text-info"
      )}
    >
      {method}
    </span>
  )
}

/** A right-aligned money cell. Zero is shown faint, `tone` colours a non-zero amount. */
export function MoneyCell({ value, tone, note }: { value: string | null; tone?: "danger" | "success"; note?: string }) {
  const n = amount(value)
  return (
    <div className="text-right tabular-nums">
      <p
        className={cn(
          "font-medium whitespace-nowrap",
          value === null || n === 0 ? "font-normal text-muted-foreground" : tone === "danger" ? "text-danger" : tone === "success" ? "text-success" : ""
        )}
      >
        {value === null ? "—" : formatTaka(n)}
      </p>
      {note && <p className="text-xs whitespace-nowrap text-muted-foreground">{note}</p>}
    </div>
  )
}

/** "8 / 12 delivered" with a thin bar, for a customer's or gate pass's invoices. */
export function ProgressCount({ done, total, label }: { done: number; total: number; label: string }) {
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div className="w-28">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className={cn("font-medium tabular-nums", done === total && total > 0 && "text-success")}>
          {done}/{total}
        </span>
      </div>
      <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", done === total ? "bg-success" : "bg-primary")} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
