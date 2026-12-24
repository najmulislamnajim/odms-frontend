import { zodResolver } from "@hookform/resolvers/zod"
import { CircleAlert, Lock } from "lucide-react"
import { useState, type ChangeEvent } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { getErrorMessage } from "@/lib/api-client"

import { LOCK_REASONS, ROLE_CODE_MAX, ROLE_NAME_MAX, slugify, toUpdateInput, type RoleLock } from "../constants"
import { useCreateRole, usePermissionCatalog, useUpdateRole } from "../hooks"
import { roleFormSchema, type RoleFormValues } from "../schemas"
import type { Role } from "../types"
import { PermissionPicker } from "./permission-picker"

interface RoleFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The role to edit or view; empty for a new role. */
  role?: Role | null
  /** Set when the role cannot be changed: the form opens read-only and says why. */
  lock?: RoleLock
}

/** Side panel to create, edit or view a role. Saving an edit replaces the whole role. */
export function RoleFormSheet({ open, onOpenChange, role, lock = null }: RoleFormSheetProps) {
  const title = !role ? "New role" : lock ? role.role_name : "Edit role"
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-2xl">
        <SheetHeader className="border-b px-6 py-5">
          <SheetTitle className="text-lg">{title}</SheetTitle>
          <SheetDescription>
            {lock ? "You can see this role, but not change it." : "A role is a set of permissions. Each panel user has one role."}
          </SheetDescription>
        </SheetHeader>
        {/* Keyed so the form starts fresh for every role it opens. */}
        {open && <RoleForm key={role?.role_code ?? "new"} role={role} lock={lock} onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  )
}

function RoleForm({ role, lock, onDone }: { role?: Role | null; lock: RoleLock; onDone: () => void }) {
  const isNew = !role
  const readOnly = !!lock
  const catalog = usePermissionCatalog()
  const createRole = useCreateRole()
  const updateRole = useUpdateRole()
  const saving = createRole.isPending || updateRole.isPending
  const [serverError, setServerError] = useState<string | null>(null)
  // A new role's code follows its name until the admin types a code of their own.
  const [codeTouched, setCodeTouched] = useState(false)

  const { control, register, handleSubmit, setValue, formState } = useForm<RoleFormValues>({
    resolver: zodResolver(roleFormSchema),
    defaultValues: role
      ? { ...toUpdateInput(role), role_code: role.role_code }
      : { role_name: "", role_code: "", all_depot_access: false, active: true, permissions: [] },
  })
  const { errors } = formState
  const active = useWatch({ control, name: "active" })
  const nameField = register("role_name", {
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      if (isNew && !codeTouched) setValue("role_code", slugify(e.target.value), { shouldValidate: formState.isSubmitted })
    },
  })
  const codeField = register("role_code", { onChange: () => setCodeTouched(true) })

  function onSubmit({ role_code, ...body }: RoleFormValues) {
    setServerError(null)
    const options = {
      onSuccess: (saved: Role) => {
        toast.success(isNew ? `Role "${saved.role_name}" created` : `Role "${saved.role_name}" updated`, {
          description: isNew ? "You can now give it to panel users." : "Its users get the change on their next action.",
        })
        onDone()
      },
      // 409 duplicate code, 403 own/system role, 422 depot rule: the backend message says it plainly.
      onError: (error: unknown) => setServerError(getErrorMessage(error)),
    }
    if (isNew) createRole.mutate({ role_code, ...body }, options)
    else updateRole.mutate({ roleCode: role.role_code, body: { ...body, all_depot_access: role.is_depot ? false : body.all_depot_access } }, options)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col" noValidate>
      <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
        {lock && (
          <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning-soft px-4 py-3 text-sm text-warning" role="note">
            <Lock className="mt-0.5 size-4 shrink-0" />
            <p>{LOCK_REASONS[lock]}</p>
          </div>
        )}

        {/* One fieldset turns every input, switch and tick box off when the role is read-only. */}
        <fieldset disabled={readOnly} className="space-y-7">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="role-name">Role name</Label>
              <Input id="role-name" placeholder="e.g. Hub Dhaka" maxLength={ROLE_NAME_MAX} aria-invalid={!!errors.role_name} {...nameField} />
              <FieldError message={errors.role_name?.message} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role-code">Role code</Label>
              <Input
                id="role-code"
                placeholder="e.g. hub-dhaka"
                className="font-mono"
                maxLength={ROLE_CODE_MAX}
                disabled={!isNew}
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={!!errors.role_code}
                aria-describedby="role-code-help"
                {...codeField}
              />
              <p id="role-code-help" className="text-xs text-muted-foreground">
                {isNew ? "Lowercase, words joined by dashes. It cannot be changed later." : "The code cannot be changed."}
              </p>
              <FieldError message={errors.role_code?.message} />
            </div>
          </div>

          <div className="space-y-2">
            <Label id="role-depots-label">Depot access</Label>
            {role?.is_depot ? (
              <p className="rounded-lg border bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
                Each depot user sees only their own depot. This cannot be changed for the depot role.
              </p>
            ) : (
              <>
                <Controller
                  control={control}
                  name="all_depot_access"
                  render={({ field }) => (
                    <SegmentedControl
                      ariaLabel="Depot access"
                      className="w-full max-w-sm"
                      value={(field.value || role?.is_system) ? "all" : "selected"}
                      onChange={(v) => field.onChange(v === "all")}
                      disabled={readOnly}
                      options={[
                        { value: "all", label: "All depots" },
                        { value: "selected", label: "Selected depots" },
                      ]}
                    />
                  )}
                />
                <p className="text-xs text-muted-foreground">
                  With selected depots, each user of this role is given their own depot list on the panel users page.
                </p>
              </>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="role-active">Status</Label>
            <Controller
              control={control}
              name="active"
              render={({ field }) => (
                <div className="flex min-h-9 items-center gap-3">
                  <Switch id="role-active" checked={field.value} onCheckedChange={field.onChange} />
                  <span className="text-sm">{field.value ? "Active" : "Inactive"}</span>
                </div>
              )}
            />
            {!active && (
              <p className="text-xs text-warning">
                Users of an inactive role cannot sign in or use the panel until it is active again.
              </p>
            )}
          </div>

          {catalog.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading permissions...</p>
          ) : catalog.error ? (
            <p className="flex items-center gap-2 text-sm text-danger">
              <CircleAlert className="size-4" /> Could not load the permission list: {getErrorMessage(catalog.error)}
            </p>
          ) : (
            <Controller
              control={control}
              name="permissions"
              render={({ field }) => (
                <PermissionPicker catalog={catalog.data ?? []} value={field.value} onChange={field.onChange} disabled={readOnly} />
              )}
            />
          )}
        </fieldset>
      </div>

      {/* Footer stays at the bottom while the form scrolls. */}
      <div className="space-y-3 border-t bg-card px-6 py-4">
        {serverError && (
          <p className="flex items-start gap-2 text-sm text-danger" role="alert">
            <CircleAlert className="mt-0.5 size-4 shrink-0" /> {serverError}
          </p>
        )}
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
              <Button type="submit" disabled={saving || !catalog.data}>
                {saving ? "Saving..." : isNew ? "Create role" : "Save changes"}
              </Button>
            </>
          )}
        </div>
      </div>
    </form>
  )
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p className="mt-1 text-xs text-danger" role="alert">
      {message}
    </p>
  )
}
