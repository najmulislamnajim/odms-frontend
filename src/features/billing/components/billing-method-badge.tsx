import { Banknote, CreditCard } from "lucide-react"

import { cn } from "@/lib/utils"

import { METHOD_LABELS } from "../constants"
import type { BillingMethod } from "../types"

const STYLES: Record<BillingMethod, { className: string; icon: typeof Banknote }> = {
  cash: { className: "bg-success-soft text-success", icon: Banknote },
  credit: { className: "bg-info-soft text-info", icon: CreditCard },
}

/** Cash / Credit pill. The word carries the meaning; color and icon help scanning. */
export function BillingMethodBadge({ method, className }: { method: BillingMethod; className?: string }) {
  const style = STYLES[method]
  const Icon = style.icon
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        style.className,
        className
      )}
    >
      <Icon className="size-3.5" />
      {METHOD_LABELS[method]}
    </span>
  )
}

/** Active / Inactive pill. */
export function ActiveBadge({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        active ? "bg-success-soft text-success" : "bg-muted text-muted-foreground"
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {active ? "Active" : "Inactive"}
    </span>
  )
}
