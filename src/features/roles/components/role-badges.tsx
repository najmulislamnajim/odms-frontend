import { Building2, Globe, MapPin, ShieldCheck, UserRound } from "lucide-react"
import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

import type { Role } from "../types"

const PILL = "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap"

/** Small tags after a role's name: built-in roles, and the signed-in user's own role. */
export function RoleTags({ role, isMine }: { role: Role; isMine: boolean }) {
  return (
    <>
      {role.is_system && (
        <span className={cn(PILL, "bg-brand-red/10 text-brand-red")}>
          <ShieldCheck className="size-3" /> System
        </span>
      )}
      {role.is_depot && (
        <span className={cn(PILL, "bg-secondary text-secondary-foreground")}>
          <Building2 className="size-3" /> Built-in
        </span>
      )}
      {isMine && (
        <span className={cn(PILL, "bg-info-soft text-info")}>
          <UserRound className="size-3" /> Your role
        </span>
      )}
    </>
  )
}

/** Which depots the role's users see. */
export function DepotAccess({ role }: { role: Role }) {
  let icon: ReactNode
  let text: string
  if (role.is_depot) {
    icon = <Building2 className="size-3.5" />
    text = "Own depot"
  } else if (role.all_depot_access || role.is_system) {
    icon = <Globe className="size-3.5" />
    text = "All depots"
  } else {
    icon = <MapPin className="size-3.5" />
    text = "Selected depots"
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm whitespace-nowrap text-foreground/90">
      <span className="text-muted-foreground">{icon}</span>
      {text}
    </span>
  )
}
