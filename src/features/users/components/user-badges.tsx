import { Building2, KeyRound, Lock, ShieldCheck, UserRound } from "lucide-react"
import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

const PILL = "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap"

export function Tag({ className, children }: { className: string; children: ReactNode }) {
  return <span className={cn(PILL, className)}>{children}</span>
}

/** Tags after a user's name: the signed-in admin, and the built-in kinds of user. */
export function UserTags({ isSelf, isSystemUser, isDepotUser }: { isSelf: boolean; isSystemUser: boolean; isDepotUser: boolean }) {
  return (
    <>
      {isSelf && (
        <Tag className="bg-info-soft text-info">
          <UserRound className="size-3" /> You
        </Tag>
      )}
      {isSystemUser && (
        <Tag className="bg-brand-red/10 text-brand-red">
          <ShieldCheck className="size-3" /> System
        </Tag>
      )}
      {isDepotUser && (
        <Tag className="bg-secondary text-secondary-foreground">
          <Building2 className="size-3" /> Depot
        </Tag>
      )}
    </>
  )
}

/** Active / Inactive, plus Locked and "must change password" when they apply. */
export function UserStatus({ active, locked, mustReset }: { active: boolean; locked: boolean; mustReset: boolean }) {
  return (
    <div className="flex flex-col items-start gap-1">
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
          active ? "bg-success-soft text-success" : "bg-muted text-muted-foreground"
        )}
      >
        <span className="size-1.5 rounded-full bg-current" />
        {active ? "Active" : "Removed"}
      </span>
      {locked && (
        <Tag className="bg-danger-soft text-danger">
          <Lock className="size-3" /> Locked
        </Tag>
      )}
      {mustReset && active && (
        <Tag className="bg-warning-soft text-warning">
          <KeyRound className="size-3" /> New password due
        </Tag>
      )}
    </div>
  )
}
