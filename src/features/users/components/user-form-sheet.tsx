import { zodResolver } from "@hookform/resolvers/zod"
import { CircleAlert, Globe, Info, Lock } from "lucide-react"
import { useMemo, useState, type ReactNode } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { useMe } from "@/features/auth/hooks"
import { getErrorMessage } from "@/lib/api-client"

import { EMAIL_MAX, NAME_MAX, USERNAME_MAX, userAccess, type UserAccess } from "../constants"
import { useCreateUser, useDepotOptions, useRoleOptions, useUpdateUser } from "../hooks"
import { userFormSchema, type UserFormValues } from "../schemas"
import type { PanelUserRecord, PanelUserUpdateInput, RoleOption } from "../types"
import { DepotPicker } from "./depot-picker"
import { PasswordField } from "./password-field"

interface UserFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The user to edit; empty for a new user. */
  user?: PanelUserRecord | null
}

/** Side panel to create or edit a panel user. Saving an edit replaces the whole user. */
export function UserFormSheet({ open, onOpenChange, user }: UserFormSheetProps) {
  const { data: me } = useMe()
  const access = user ? userAccess(user, me) : null
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-2xl">
        <SheetHeader className="border-b px-6 py-5">
          <SheetTitle className="text-lg">{!user ? "New panel user" : access?.readOnlyReason ? user.name : "Edit panel user"}</SheetTitle>
          <SheetDescription>
            {user ? (
              <>
                Signs in as <code className="font-mono text-foreground">{user.username}</code>
              </>
            ) : (
              "The user signs in with this username and password, and picks a new password at first sign-in."
            )}
          </SheetDescription>
        </SheetHeader>
        {/* Keyed so the form starts fresh for every user it opens. */}
        {open && <UserForm key={user?.id ?? "new"} user={user} access={access} onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  )
}

function UserForm({ user, access, onDone }: { user?: PanelUserRecord | null; access: UserAccess | null; onDone: () => void }) {
  const isNew = !user
  const readOnly = !!access?.readOnlyReason
  const roleOptions = useRoleOptions()
  const depotOptions = useDepotOptions()
  const createUser = useCreateUser()
  const updateUser = useUpdateUser()
  const saving = createUser.isPending || updateUser.isPending
  const [serverError, setServerError] = useState<string | null>(null)

  const schema = useMemo(() => userFormSchema(isNew), [isNew])
  const { control, register, handleSubmit, formState } = useForm<UserFormValues>({
    resolver: zodResolver(schema),
    defaultValues: user
      ? {
          username: user.username,
          password: "",
          name: user.name,
          mobile_no: user.mobile_no ?? "",
          email: user.email ?? "",
          role_code: user.role_code,
          depot_codes: [...user.depot_codes],
          active: user.active,
        }
      : { username: "", password: "", name: "", mobile_no: "", email: "", role_code: "", depot_codes: [], active: true },
  })
  const { errors } = formState
  const roleCode = useWatch({ control, name: "role_code" })
  const depotCodes = useWatch({ control, name: "depot_codes" })
  const active = useWatch({ control, name: "active" })

  // The admin can give only some roles. A user may have another one (inactive, depot or system):
  // keep it in the list, so the form shows it and saving keeps it.
  const roles: RoleOption[] = [...(roleOptions.data ?? [])]
  if (user && !roles.some((r) => r.role_code === user.role_code)) {
    roles.unshift({ role_code: user.role_code, role_name: user.role_name, all_depot_access: user.all_depot_access })
  }
  const role = roles.find((r) => r.role_code === roleCode)

  function onSubmit(values: UserFormValues) {
    setServerError(null)
    const body: PanelUserUpdateInput = {
      name: values.name,
      mobile_no: values.mobile_no || null,
      email: values.email || null,
      role_code: values.role_code,
      // The backend ignores depots for a role that sees every depot; send none to say so.
      depot_codes: role?.all_depot_access ? [] : values.depot_codes,
      active: values.active,
    }
    const options = {
      onSuccess: (saved: PanelUserRecord) => {
        toast.success(isNew ? `${saved.name} can now sign in` : `${saved.name} updated`, {
          description: isNew ? `Username ${saved.username}. They pick a new password at first sign-in.` : undefined,
        })
        onDone()
      },
      // 409 username taken, 403 system role, 422 unknown depot: the backend message says it plainly.
      onError: (error: unknown) => setServerError(getErrorMessage(error)),
    }
    if (isNew) createUser.mutate({ ...body, username: values.username, password: values.password }, options)
    else updateUser.mutate({ id: user.id, body }, options)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col" noValidate>
      <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
        {access?.readOnlyReason && <Note icon={<Lock className="mt-0.5 size-4 shrink-0" />}>{access.readOnlyReason}</Note>}

        <fieldset disabled={readOnly} className="space-y-7">
          {isNew && (
            <Section title="Sign-in">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="user-username" label="Username" error={errors.username?.message} help="Letters, numbers, dot, dash, underscore. It cannot be changed later." className="sm:col-span-2 sm:max-w-sm">
                  <Input
                    id="user-username"
                    placeholder="e.g. rahim.hub"
                    maxLength={USERNAME_MAX}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="font-mono"
                    aria-invalid={!!errors.username}
                    {...register("username")}
                  />
                </Field>
                <Field id="user-password" label="First password" error={errors.password?.message} help="Send it to the user. They must change it at first sign-in." className="sm:col-span-2">
                  <Controller
                    control={control}
                    name="password"
                    render={({ field }) => (
                      <PasswordField id="user-password" value={field.value} onChange={field.onChange} invalid={!!errors.password} />
                    )}
                  />
                </Field>
              </div>
            </Section>
          )}

          <Section title="Details">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="user-name" label="Full name" error={errors.name?.message} className="sm:col-span-2">
                <Input id="user-name" placeholder="e.g. Rahim Uddin" maxLength={NAME_MAX} aria-invalid={!!errors.name} {...register("name")} />
              </Field>
              <Field id="user-mobile" label="Mobile (optional)" error={errors.mobile_no?.message}>
                <Input id="user-mobile" type="tel" inputMode="tel" placeholder="01XXXXXXXXX" aria-invalid={!!errors.mobile_no} {...register("mobile_no")} />
              </Field>
              <Field id="user-email" label="Email (optional)" error={errors.email?.message}>
                <Input id="user-email" type="email" placeholder="name@example.com" maxLength={EMAIL_MAX} aria-invalid={!!errors.email} {...register("email")} />
              </Field>
            </div>
          </Section>

          <Section title="Access">
            <Field id="user-role" label="Role" error={errors.role_code?.message} help={access?.roleLockReason ?? "The role decides what the user can do in the panel."}>
              {/* Controlled: a disabled native select would drop its value from the form. */}
              <Controller
                control={control}
                name="role_code"
                render={({ field }) => (
                  <NativeSelect
                    id="user-role"
                    className="max-w-sm"
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    onBlur={field.onBlur}
                    disabled={readOnly || !!access?.roleLockReason || roleOptions.isLoading}
                    aria-invalid={!!errors.role_code}
                  >
                    <option value="" disabled>
                      {roleOptions.isLoading ? "Loading roles..." : "Choose a role"}
                    </option>
                    {roles.map((r) => (
                      <option key={r.role_code} value={r.role_code}>
                        {r.role_name}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              />
            </Field>
            {roleOptions.error && <ErrorLine>Could not load roles: {getErrorMessage(roleOptions.error)}</ErrorLine>}

            {role && (
              <div className="space-y-2">
                <Label>Depots</Label>
                {role.all_depot_access ? (
                  <p className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
                    <Globe className="size-4 shrink-0" /> {role.role_name} sees every depot, so there is nothing to pick.
                  </p>
                ) : access?.isDepotUser ? (
                  <p className="rounded-lg border bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
                    Sees only its own depot: <span className="font-mono font-semibold text-foreground">{user?.depot_codes.join(", ") || "—"}</span>
                  </p>
                ) : depotOptions.error ? (
                  <ErrorLine>Could not load depots: {getErrorMessage(depotOptions.error)}</ErrorLine>
                ) : depotOptions.isLoading ? (
                  <p className="text-sm text-muted-foreground">Loading depots...</p>
                ) : (
                  <>
                    <Controller
                      control={control}
                      name="depot_codes"
                      render={({ field }) => (
                        <DepotPicker options={depotOptions.data ?? []} value={field.value} onChange={field.onChange} disabled={readOnly} />
                      )}
                    />
                    {!depotCodes.length && (
                      <p className="flex items-center gap-1.5 text-xs text-warning">
                        <Info className="size-3.5" /> No depot picked: this user will see no depot data.
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
          </Section>

          <Section title="Status">
            <Controller
              control={control}
              name="active"
              render={({ field }) => (
                <div className="flex min-h-9 items-center gap-3">
                  <Switch id="user-active" checked={field.value} onCheckedChange={field.onChange} disabled={readOnly || access?.isSelf} />
                  <Label htmlFor="user-active" className="font-normal">
                    {field.value ? "Active: can sign in" : "Inactive: cannot sign in"}
                  </Label>
                </div>
              )}
            />
            {access?.isSelf && <p className="text-xs text-muted-foreground">You cannot switch off your own account.</p>}
            {!isNew && user?.active && !active && (
              <p className="text-xs text-warning">Saving signs the user out everywhere. Their history is kept.</p>
            )}
          </Section>
        </fieldset>
      </div>

      {/* Footer stays at the bottom while the form scrolls. */}
      <div className="space-y-3 border-t bg-card px-6 py-4">
        {serverError && <ErrorLine alert>{serverError}</ErrorLine>}
        <div className="flex justify-end gap-2">
          {readOnly ? (
            <Button type="button" variant="outline" onClick={onDone}>
              Close
            </Button>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={onDone} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : isNew ? "Create user" : "Save changes"}
              </Button>
            </>
          )}
        </div>
      </div>
    </form>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  )
}

function Field({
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
  help?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={["space-y-2", className].filter(Boolean).join(" ")}>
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

function Note({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning-soft px-4 py-3 text-sm text-warning" role="note">
      {icon}
      <p>{children}</p>
    </div>
  )
}

function ErrorLine({ children, alert }: { children: ReactNode; alert?: boolean }) {
  return (
    <p className="flex items-start gap-2 text-sm text-danger" role={alert ? "alert" : undefined}>
      <CircleAlert className="mt-0.5 size-4 shrink-0" /> <span>{children}</span>
    </p>
  )
}
