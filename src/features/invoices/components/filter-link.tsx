import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

/** A cell that filters the page by what it shows (customer, route, DA...). */
export function FilterLink({ onClick, title, children, className }: { onClick: () => void; title: string; children: ReactNode; className?: string }) {
  return (
    <button type="button" onClick={onClick} title={title} className={cn("group block max-w-full min-w-0 cursor-pointer text-left", className)}>
      {children}
    </button>
  )
}
