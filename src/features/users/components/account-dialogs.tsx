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
import { getErrorMessage } from "@/lib/api-client"

import { toUpdateInput } from "../constants"
import { useResetPassword, useSetLocked, useUpdateUser } from "../hooks"
import { passwordSchema } from "../schemas"
import type { PanelUserRecord } from "../types"
import { PasswordField } from "./password-field"

/** An account action waiting for the admin's OK. */
export type AccountAction = { kind: "lock" | "unlock" | "deactivate" | "activate" | "reset-password"; user: PanelUserRecord }

/** Opens the right confirm dialog for the action, or nothing. */
export function AccountActionDialog({ action, onClose }: { action: AccountAction | null; onClose: () => void }) {
  if (action?.kind === "reset-password") return <ResetPasswordDialog user={action.user} onClose={onClose} />
  return <ConfirmDialog action={action} onClose={onClose} />
}

const COPY = {
  lock: {
    title: (u: PanelUserRecord) => `Lock ${u.name}?`,
    body: "They are signed out everywhere and cannot sign in until someone unlocks the account.",
    confirm: "Lock account",
    done: (u: PanelUserRecord) => `${u.name} is locked`,
    danger: true,
  },
  unlock: {
    title: (u: PanelUserRecord) => `Unlock ${u.name}?`,
    body: "They can sign in again with their current password.",
    confirm: "Unlock account",
    done: (u: PanelUserRecord) => `${u.name} is unlocked`,
    danger: false,
  },
  deactivate: {
    title: (u: PanelUserRecord) => `Remove ${u.name}?`,
    body: "The user is switched off: signed out everywhere and unable to sign in. Nothing is deleted, so their history stays and you can switch them on again later.",
    confirm: "Remove user",
    done: (u: PanelUserRecord) => `${u.name} is removed`,
    danger: true,
  },
  activate: {
    title: (u: PanelUserRecord) => `Switch on ${u.name}?`,
    body: "They can sign in again with their current password.",
    confirm: "Switch on",
    done: (u: PanelUserRecord) => `${u.name} is active again`,
    danger: false,
  },
} as const

/** Lock, unlock, remove (switch off) or switch on, after an OK. */
function ConfirmDialog({ action, onClose }: { action: AccountAction | null; onClose: () => void }) {
  const setLocked = useSetLocked()
  const updateUser = useUpdateUser()
  const pending = setLocked.isPending || updateUser.isPending
  const kind = action && action.kind !== "reset-password" ? action.kind : null
  const copy = kind ? COPY[kind] : null

  function confirm() {
    if (!action || !kind || !copy) return
    const user = action.user
    const options = {
      onSuccess: () => {
        toast.success(copy.done(user))
        onClose()
      },
      onError: (error: unknown) => toast.error("Could not do that", { description: getErrorMessage(error) }),
    }
    if (kind === "lock" || kind === "unlock") setLocked.mutate({ id: user.id, locked: kind === "lock" }, options)
    // There is no delete: removing is the full PUT with active switched off.
    else updateUser.mutate({ id: user.id, body: { ...toUpdateInput(user), active: kind === "activate" } }, options)
  }

  return (
    <AlertDialog open={!!copy} onOpenChange={(open) => !open && !pending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{action && copy?.title(action.user)}</AlertDialogTitle>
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

/** Sets a new password the admin tells the user. The user must change it at sign-in. */
function ResetPasswordDialog({ user, onClose }: { user: PanelUserRecord; onClose: () => void }) {
  const resetPassword = useResetPassword()
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)

  function confirm() {
    const check = passwordSchema.safeParse(password)
    if (!check.success) {
      setError(check.error.issues[0]?.message ?? "Invalid password")
      return
    }
    setError(null)
    resetPassword.mutate(
      { id: user.id, password },
      {
        onSuccess: () => {
          toast.success(`New password set for ${user.name}`, {
            description: "Send it to them. They must change it when they sign in.",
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
            <KeyRound className="size-5 text-muted-foreground" /> Reset password for {user.name}
          </AlertDialogTitle>
          <AlertDialogDescription>
            They are signed out everywhere. Copy the new password and send it to them; they must change it at their next
            sign-in.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2">
          <Label htmlFor="reset-password">New password</Label>
          <PasswordField id="reset-password" value={password} onChange={setPassword} invalid={!!error} />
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
            {resetPassword.isPending ? "Saving..." : "Set new password"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
