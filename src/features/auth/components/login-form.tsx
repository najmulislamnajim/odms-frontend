import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowRight, CircleAlert, Loader2, User } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useLocation, useNavigate } from "react-router"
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
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getErrorMessage, getErrorStatus } from "@/lib/api-client"

import { useLogin } from "../hooks"
import { loginSchema, type LoginValues } from "../schemas"
import { PasswordInput } from "./password-input"

export function LoginForm() {
  const navigate = useNavigate()
  const location = useLocation()
  const login = useLogin()
  // Set when the backend says this user is signed in on another device (409).
  const [pending, setPending] = useState<LoginValues | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  })
  const { errors } = form.formState

  const submit = (values: LoginValues, force = false) => {
    setFormError(null)
    login.mutate(
      { ...values, force },
      {
        onSuccess: ({ mustReset, user }) => {
          if (mustReset) {
            navigate("/change-password", { replace: true })
            return
          }
          toast.success(`Welcome, ${user.name}`)
          const from = (location.state as { from?: string } | null)?.from
          navigate(from || "/", { replace: true })
        },
        onError: (error) => {
          if (getErrorStatus(error) === 409) {
            setPending(values)
            return
          }
          setFormError(getErrorMessage(error))
        },
      }
    )
  }

  return (
    <>
      <form onSubmit={form.handleSubmit((v) => submit(v))} className="space-y-5" noValidate>
        {formError && (
          <div
            role="alert"
            className="fade-up flex items-start gap-2.5 rounded-lg bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger"
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0" />
            {formError}
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="username">Username</Label>
          <div className="relative">
            <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="username"
              autoComplete="username"
              autoFocus
              placeholder="e.g. hub-dhaka or depot code"
              className="h-11 pl-9"
              aria-invalid={!!errors.username}
              {...form.register("username")}
            />
          </div>
          {errors.username && <p className="text-xs font-medium text-danger">{errors.username.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="Your password"
            aria-invalid={!!errors.password}
            {...form.register("password")}
          />
          {errors.password && <p className="text-xs font-medium text-danger">{errors.password.message}</p>}
        </div>

        <Button type="submit" size="lg" className="group w-full" disabled={login.isPending}>
          {login.isPending ? (
            <>
              <Loader2 className="animate-spin" /> Signing in
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </Button>
      </form>

      <AlertDialog open={!!pending} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Signed in on another device</AlertDialogTitle>
            <AlertDialogDescription>
              Your account is open on another device. If you continue, that device will be signed
              out.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pending) submit(pending, true)
                setPending(null)
              }}
            >
              Sign out other device
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
