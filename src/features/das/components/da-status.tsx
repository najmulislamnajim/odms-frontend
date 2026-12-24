import { KeyRound, Lock, ShieldOff, Smartphone } from "lucide-react"

import { Tag } from "@/features/users/components/user-badges"
import { cn } from "@/lib/utils"

import type { DaRecord } from "../types"

/** Active / Removed, plus what stops or changes the DA's app sign-in. */
export function DaStatus({ da }: { da: DaRecord }) {
  return (
    <div className="flex flex-col items-start gap-1">
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
          da.active ? "bg-success-soft text-success" : "bg-muted text-muted-foreground"
        )}
      >
        <span className="size-1.5 rounded-full bg-current" />
        {da.active ? "Active" : "Removed"}
      </span>
      {!da.has_password && (
        <Tag className="bg-warning-soft text-warning">
          <ShieldOff className="size-3" /> No password
        </Tag>
      )}
      {da.is_locked && (
        <Tag className="bg-danger-soft text-danger">
          <Lock className="size-3" /> Locked
        </Tag>
      )}
      {da.has_password && da.must_reset && da.active && (
        <Tag className="bg-warning-soft text-warning">
          <KeyRound className="size-3" /> New password due
        </Tag>
      )}
      {da.allow_multi_device && (
        <Tag className="bg-info-soft text-info">
          <Smartphone className="size-3" /> Multi-device
        </Tag>
      )}
    </div>
  )
}
