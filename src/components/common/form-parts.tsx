import { CircleAlert } from "lucide-react"
import type { ReactNode } from "react"

import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

// Building blocks of the side-panel forms (depots, routes, DAs), so every form looks the same.

/** A titled group of fields, e.g. "Details" or "Status". */
export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  )
}

/** Label, control, then the help text or, when there is one, the error. */
export function FormField({
  id,
  label,
  error,
  help,
  className,
  children,
}: {
  id: string
  label: string
  error?: string
  help?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {help && !error && <p className="text-xs text-muted-foreground">{help}</p>}
      {error && (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/** A boxed note: "info" for what saving will also do, "warning" for something to check first. */
export function FormNote({ icon, tone = "info", children }: { icon: ReactNode; tone?: "info" | "warning"; children: ReactNode }) {
  return (
    <div
      role="note"
      className={cn(
        "flex items-start gap-3 rounded-lg border px-4 py-3 text-sm",
        tone === "warning" ? "border-warning/30 bg-warning-soft text-warning" : "border-info/25 bg-info-soft text-info"
      )}
    >
      {icon}
      <div className="min-w-0">{children}</div>
    </div>
  )
}

/** A red error line, e.g. the backend's message after a failed save. */
export function FormError({ children, alert }: { children: ReactNode; alert?: boolean }) {
  return (
    <p className="flex items-start gap-2 text-sm text-danger" role={alert ? "alert" : undefined}>
      <CircleAlert className="mt-0.5 size-4 shrink-0" /> <span>{children}</span>
    </p>
  )
}
