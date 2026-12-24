import { CircleAlert, KeyRound } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Label } from "@/components/ui/label"
import { PasswordField } from "@/features/users/components/password-field"
import { passwordSchema } from "@/features/users/schemas"
import { getErrorMessage } from "@/lib/api-client"

import { toUpdateInput } from "../constants"
import { useResetDaPassword, useSetDaLocked, useUpdateDa } from "../hooks"
import type { DaRecord } from "../types"

/** A DA account action waiting for the admin's OK. */
export type DaAction = { kind: "lock" | "unlock" | "deactivate" | "activate" | "reset-password"; da: DaRecord }

/** Opens the right confirm dialog for the action, or nothing. */
export function DaActionDialog({ action, onClose }: { action: DaAction | null; onClose: () => void }) {
  if (action?.kind === "reset-password") return <ResetPasswordDialog da={action.da} onClose={onClose} />
  return <ConfirmDialog action={action} onClose={onClose} />
}

const COPY = {
  lock: {
    title: (d: DaRecord) => `Lock ${d.da_name}?`,
    body: "They are signed out of the app on every phone and cannot sign in until someone unlocks them.",
    confirm: "Lock DA",
    done: (d: DaRecord) => `${d.da_name} is locked`,
    danger: true,
  },
  unlock: {
    title: (d: DaRecord) => `Unlock ${d.da_name}?`,
    body: "They can sign in to the app again with their current password.",
    confirm: "Unlock DA",
    done: (d: DaRecord) => `${d.da_name} is unlocked`,
    danger: false,
  },
  deactivate: {
    title: (d: DaRecord) => `Remove ${d.da_name}?`,
    body: "The DA is switched off: signed out of the app everywhere and unable to sign in. Nothing is deleted: their deliveries and history stay, and you can switch them on again later.",
    confirm: "Remove DA",
    done: (d: DaRecord) => `${d.da_name} is removed`,
    danger: true,
  },
  activate: {
    title: (d: DaRecord) => `Switch on ${d.da_name}?`,
    body: "They can sign in to the app again with their current password. Their depot must be active.",
    confirm: "Switch on",
    done: (d: DaRecord) => `${d.da_name} is active again`,
    danger: false,
  },
} as const

/** Lock, unlock, remove (switch off) or switch on, after an OK. */
function ConfirmDialog({ action, onClose }: { action: DaAction | null; onClose: () => void }) {
  const setLocked = useSetDaLocked()
  const updateDa = useUpdateDa()
  const pending = setLocked.isPending || updateDa.isPending
  const kind = action && action.kind !== "reset-password" ? action.kind : null
  const copy = kind ? COPY[kind] : null

  function confirm() {
    if (!action || !kind || !copy) return
    const da = action.da
    const options = {
      onSuccess: () => {
        toast.success(copy.done(da))
        onClose()
      },
      onError: (error: unknown) => toast.error("Could not do that", { description: getErrorMessage(error) }),
    }
    if (kind === "lock" || kind === "unlock") setLocked.mutate({ daCode: da.da_code, locked: kind === "lock" }, options)
    // There is no delete: removing is the full PUT with active switched off.
    else updateDa.mutate({ daCode: da.da_code, body: { ...toUpdateInput(da), active: kind === "activate" } }, options)
  }

  return (
    <AlertDialog open={!!copy} onOpenChange={(open) => !open && !pending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{action && copy?.title(action.da)}</AlertDialogTitle>
          <AlertDialogDescription>{copy?.body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant={copy?.danger ? "destructive" : "default"}
            onClick={(e) => {
              e.preventDefault()
              confirm()
            }}
            disabled={pending}
          >
            {pending ? "Saving..." : copy?.confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** Sets a password the admin tells the DA; also a DA's first password. The DA must change it at sign-in. */
function ResetPasswordDialog({ da, onClose }: { da: DaRecord; onClose: () => void }) {
  const resetPassword = useResetDaPassword()
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const first = !da.has_password

  function confirm() {
    const check = passwordSchema.safeParse(password)
    if (!check.success) {
      setError(check.error.issues[0]?.message ?? "Invalid password")
      return
    }
    setError(null)
    resetPassword.mutate(
      { daCode: da.da_code, password },
      {
        onSuccess: () => {
          toast.success(`${first ? "First" : "New"} password set for ${da.da_name}`, {
            description: "Send it to them. They must change it when they sign in to the app.",
          })
          onClose()
        },
        onError: (e) => setError(getErrorMessage(e)),
      }
    )
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && !resetPassword.isPending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <KeyRound className="size-5 text-muted-foreground" /> {first ? "Set first password" : "Reset password"} for {da.da_name}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {first
              ? "This DA has no password yet, so they cannot sign in to the app. Copy the password and send it to them; they must change it at first sign-in."
              : "They are signed out of the app everywhere. Copy the new password and send it to them; they must change it at their next sign-in."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2">
          <Label htmlFor="da-reset-password">{first ? "First password" : "New password"}</Label>
          <PasswordField id="da-reset-password" value={password} onChange={setPassword} invalid={!!error} />
          {error && (
            <p className="flex items-start gap-1.5 text-xs text-danger" role="alert">
              <CircleAlert className="mt-px size-3.5 shrink-0" /> {error}
            </p>
          )}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={resetPassword.isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault()
              confirm()
            }}
            disabled={resetPassword.isPending}
          >
            {resetPassword.isPending ? "Saving..." : first ? "Set password" : "Set new password"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
