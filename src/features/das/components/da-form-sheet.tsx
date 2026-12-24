import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowRight, Truck } from "lucide-react"
import { useMemo, useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { FormError, FormField, FormNote, FormSection } from "@/components/common/form-parts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { PasswordField } from "@/features/users/components/password-field"
import { getErrorMessage } from "@/lib/api-client"

import { DA_CODE_MAX, DA_NAME_MAX, SHORT_TEXT_MAX } from "../constants"
import { useCreateDa, useDaDepotOptions, useUpdateDa } from "../hooks"
import { daFormSchema, type DaFormValues } from "../schemas"
import type { DaRecord, DaUpdateInput } from "../types"

interface DaFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The DA to edit; empty for a new DA. */
  da?: DaRecord | null
  /** Depot to pick first for a new DA, e.g. the depot the list is filtered by. */
  defaultDepot?: string
}

/** Side panel to add or edit a DA. Picking another depot moves the DA. */
export function DaFormSheet({ open, onOpenChange, da, defaultDepot }: DaFormSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-2xl">
        <SheetHeader className="border-b px-6 py-5">
          <SheetTitle className="text-lg">{da ? "Edit DA" : "New DA"}</SheetTitle>
          <SheetDescription>
            {da ? (
              <>
                Signs in to the app as <code className="font-mono font-semibold text-foreground">{da.da_code}</code>. The code cannot change.
              </>
            ) : (
              "The DA signs in to the app with this code and password, and picks a new password at first sign-in."
            )}
          </SheetDescription>
        </SheetHeader>
        {/* Keyed so the form starts fresh for every DA it opens. */}
        {open && <DaForm key={da?.da_code ?? "new"} da={da} defaultDepot={defaultDepot} onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  )
}

function DaForm({ da, defaultDepot, onDone }: { da?: DaRecord | null; defaultDepot?: string; onDone: () => void }) {
  const isNew = !da
  const depotOptions = useDaDepotOptions()
  const createDa = useCreateDa()
  const updateDa = useUpdateDa()
  const saving = createDa.isPending || updateDa.isPending
  const [serverError, setServerError] = useState<string | null>(null)

  const activeDepots = useMemo(() => (depotOptions.data ?? []).map((d) => d.depot_code), [depotOptions.data])
  // While the options load, do not call the current depot inactive.
  const schema = useMemo(() => daFormSchema(isNew, depotOptions.data ? activeDepots : [da?.depot_code ?? ""]), [isNew, activeDepots, depotOptions.data, da])
  const { control, register, handleSubmit, formState } = useForm<DaFormValues>({
    resolver: zodResolver(schema),
    defaultValues: da
      ? {
          da_code: da.da_code,
          password: "",
          da_name: da.da_name,
          mobile_no: da.mobile_no,
          user_type: da.user_type ?? "",
          designation: da.designation ?? "",
          depot_code: da.depot_code,
          active: da.active,
          allow_multi_device: da.allow_multi_device,
        }
      : {
          da_code: "",
          password: "",
          da_name: "",
          mobile_no: "",
          user_type: "",
          designation: "",
          depot_code: defaultDepot ?? "",
          active: true,
          allow_multi_device: false,
        },
  })
  const { errors } = formState
  const [depotCode, active] = useWatch({ control, name: ["depot_code", "active"] })

  // Only active depots are offered. A removed DA may sit in an inactive depot: keep that one, marked.
  const depots = [...(depotOptions.data ?? [])]
  if (da && depotOptions.data && !activeDepots.includes(da.depot_code)) {
    depots.unshift({ depot_code: da.depot_code, depot_name: `${da.depot_name} (inactive)` })
  }
  const moving = !!da && depotCode !== da.depot_code
  const newDepot = depots.find((d) => d.depot_code === depotCode)
  // Multi-device needs a sign-in to apply to (the backend refuses it for a DA with no password).
  const noPassword = !!da && !da.has_password

  function onSubmit(values: DaFormValues) {
    setServerError(null)
    const body: DaUpdateInput = {
      da_name: values.da_name,
      mobile_no: values.mobile_no,
      user_type: values.user_type || null,
      designation: values.designation || null,
      depot_code: values.depot_code,
      active: values.active,
      allow_multi_device: values.allow_multi_device,
    }
    const options = {
      onSuccess: (saved: DaRecord) => {
        toast.success(isNew ? `${saved.da_name} can now sign in to the app` : moving ? `${saved.da_name} moved to ${saved.depot_code}` : `${saved.da_name} updated`, {
          description: isNew ? `DA code ${saved.da_code}. They pick a new password at first sign-in.` : undefined,
        })
        onDone()
      },
      // 409 code taken, 422 unknown or inactive depot: the backend message says it plainly.
      onError: (error: unknown) => setServerError(getErrorMessage(error)),
    }
    if (isNew) createDa.mutate({ ...body, da_code: values.da_code, password: values.password }, options)
    else updateDa.mutate({ daCode: da.da_code, body }, options)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col" noValidate>
      <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
        {isNew && (
          <FormSection title="App sign-in">
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField id="da-code" label="DA code" error={errors.da_code?.message} help="The SAP DA code, digits only. It cannot be changed later." className="sm:col-span-2 sm:max-w-xs">
                <Input
                  id="da-code"
                  inputMode="numeric"
                  placeholder="e.g. 10234"
                  maxLength={DA_CODE_MAX}
                  autoComplete="off"
                  className="font-mono"
                  aria-invalid={!!errors.da_code}
                  {...register("da_code")}
                />
              </FormField>
              <FormField id="da-password" label="First password" error={errors.password?.message} help="Send it to the DA. They must change it at first sign-in." className="sm:col-span-2">
                <Controller
                  control={control}
                  name="password"
                  render={({ field }) => <PasswordField id="da-password" value={field.value} onChange={field.onChange} invalid={!!errors.password} />}
                />
              </FormField>
            </div>
          </FormSection>
        )}

        <FormSection title="Details">
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="da-name" label="Full name" error={errors.da_name?.message} className="sm:col-span-2">
              <Input id="da-name" placeholder="e.g. Abdul Karim" maxLength={DA_NAME_MAX} aria-invalid={!!errors.da_name} {...register("da_name")} />
            </FormField>
            <FormField id="da-mobile" label="Mobile" error={errors.mobile_no?.message}>
              <Input id="da-mobile" type="tel" inputMode="tel" placeholder="01XXXXXXXXX" aria-invalid={!!errors.mobile_no} {...register("mobile_no")} />
            </FormField>
            <div className="hidden sm:block" />
            <FormField id="da-type" label="User type (optional)" error={errors.user_type?.message}>
              <Input id="da-type" placeholder="e.g. Delivery Assistant" maxLength={SHORT_TEXT_MAX} aria-invalid={!!errors.user_type} {...register("user_type")} />
            </FormField>
            <FormField id="da-designation" label="Designation (optional)" error={errors.designation?.message}>
              <Input id="da-designation" placeholder="e.g. Sr. DA" maxLength={SHORT_TEXT_MAX} aria-invalid={!!errors.designation} {...register("designation")} />
            </FormField>
          </div>
        </FormSection>

        <FormSection title="Depot">
          <FormField
            id="da-depot"
            label="Depot"
            error={errors.depot_code?.message}
            help={isNew ? "Only active depots you can see are listed." : "Pick another depot to move the DA there."}
          >
            <Controller
              control={control}
              name="depot_code"
              render={({ field }) => (
                <NativeSelect
                  id="da-depot"
                  className="max-w-sm"
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                  onBlur={field.onBlur}
                  disabled={depotOptions.isLoading}
                  aria-invalid={!!errors.depot_code}
                >
                  <option value="" disabled>
                    {depotOptions.isLoading ? "Loading depots..." : "Choose a depot"}
                  </option>
                  {depots.map((d) => (
                    <option key={d.depot_code} value={d.depot_code}>
                      {d.depot_code} · {d.depot_name}
                    </option>
                  ))}
                </NativeSelect>
              )}
            />
          </FormField>
          {depotOptions.error && <FormError>Could not load depots: {getErrorMessage(depotOptions.error)}</FormError>}
          {moving && newDepot && (
            <FormNote icon={<Truck className="mt-0.5 size-4 shrink-0" />}>
              <p className="flex flex-wrap items-center gap-1.5 font-medium">
                <code className="font-mono">{da.depot_code}</code> <ArrowRight className="size-3.5" /> <code className="font-mono">{newDepot.depot_code}</code>
              </p>
              <p className="mt-1">The DA moves from today. The time they spent in {da.depot_name} stays in their history.</p>
            </FormNote>
          )}
        </FormSection>

        <FormSection title="Status">
          <div className="space-y-4">
            <Controller
              control={control}
              name="active"
              render={({ field }) => (
                <div className="flex min-h-9 items-center gap-3">
                  <Switch id="da-active" checked={field.value} onCheckedChange={field.onChange} disabled={isNew} />
                  <Label htmlFor="da-active" className="font-normal">
                    {field.value ? "Active: can sign in to the app" : "Removed: cannot sign in"}
                  </Label>
                </div>
              )}
            />
            {isNew && <p className="-mt-2 text-xs text-muted-foreground">A new DA starts active.</p>}
            {!isNew && da?.active && !active && <p className="-mt-2 text-xs text-warning">Saving signs the DA out of the app everywhere. Their history is kept.</p>}
            <Controller
              control={control}
              name="allow_multi_device"
              render={({ field }) => (
                <div className="flex min-h-9 items-start gap-3">
                  <Switch id="da-multi" checked={field.value} onCheckedChange={field.onChange} disabled={noPassword && !field.value} className="mt-0.5" />
                  <div>
                    <Label htmlFor="da-multi" className="font-normal">
                      Allow more than one phone
                    </Label>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {noPassword
                        ? "Set a password for this DA first (menu → Set first password)."
                        : "Off: one phone at a time. Signing in on a new phone signs the old one out, after the DA confirms."}
                    </p>
                  </div>
                </div>
              )}
            />
          </div>
        </FormSection>
      </div>

      {/* Footer stays at the bottom while the form scrolls. */}
      <div className="space-y-3 border-t bg-card px-6 py-4">
        {serverError && <FormError alert>{serverError}</FormError>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onDone} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : isNew ? "Add DA" : moving ? "Move DA" : "Save changes"}
          </Button>
        </div>
      </div>
    </form>
  )
}
