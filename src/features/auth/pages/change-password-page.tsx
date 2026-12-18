import { zodResolver } from "@hookform/resolvers/zod"
import { KeyRound, Loader2 } from "lucide-react"
import { useForm } from "react-hook-form"
import { useNavigate } from "react-router"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { getErrorMessage } from "@/lib/api-client"
import { useAuthStore } from "@/stores/auth-store"

import { PasswordInput } from "../components/password-input"
import { useChangePassword, useLogout } from "../hooks"
import { changePasswordSchema, type ChangePasswordValues } from "../schemas"

const FIELDS = [
  { name: "old_password", label: "Current password", autoComplete: "current-password" },
  { name: "new_password", label: "New password", autoComplete: "new-password" },
  { name: "confirm_password", label: "Confirm new password", autoComplete: "new-password" },
] as const

/** Shown right after login when the account must set a new password. */
export function ChangePasswordPage() {
  const navigate = useNavigate()
  const mustReset = useAuthStore((s) => s.mustReset)
  const changePassword = useChangePassword()
  const logout = useLogout()

  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { old_password: "", new_password: "", confirm_password: "" },
  })
  const { errors } = form.formState

  const onSubmit = (values: ChangePasswordValues) =>
    changePassword.mutate(
      { old_password: values.old_password, new_password: values.new_password },
      {
        onSuccess: () => {
          toast.success("Password changed. Sign in with your new password.")
          navigate("/login", { replace: true })
        },
        onError: (error) => form.setError("root", { message: getErrorMessage(error) }),
      }
    )

  return (
    <div className="flex min-h-svh items-center justify-center px-6 py-12">
      <div className="fade-up w-full max-w-[420px] rounded-xl border bg-card p-8 shadow-sm">
        <span className="mb-5 flex size-11 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
          <KeyRound className="size-5" />
        </span>
        <h1 className="text-xl font-bold">{mustReset ? "Set a new password" : "Change password"}</h1>
        <p className="mt-1.5 mb-6 text-sm text-muted-foreground">
          {mustReset
            ? "Your account uses a temporary password. Choose a new one to continue."
            : "After the change you will be signed out of every device."}
        </p>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {errors.root && (
            <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger">
              {errors.root.message}
            </p>
          )}
          {FIELDS.map((field) => (
            <div key={field.name} className="space-y-2">
              <Label htmlFor={field.name}>{field.label}</Label>
              <PasswordInput
                id={field.name}
                autoComplete={field.autoComplete}
                aria-invalid={!!errors[field.name]}
                {...form.register(field.name)}
              />
              {errors[field.name] && (
                <p className="text-xs font-medium text-danger">{errors[field.name]?.message}</p>
              )}
            </div>
          ))}
          <Button type="submit" size="lg" className="w-full" disabled={changePassword.isPending}>
            {changePassword.isPending && <Loader2 className="animate-spin" />}
            Save new password
          </Button>
          {mustReset ? (
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={() => logout.mutate(undefined, { onSettled: () => navigate("/login", { replace: true }) })}
            >
              Sign out
            </Button>
          ) : (
            <Button type="button" variant="ghost" className="w-full" onClick={() => navigate(-1)}>
              Cancel
            </Button>
          )}
        </form>
      </div>
    </div>
  )
}
