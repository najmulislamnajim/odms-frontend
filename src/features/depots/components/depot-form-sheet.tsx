import { zodResolver } from "@hookform/resolvers/zod"
import { ExternalLink, Info, KeyRound, TriangleAlert } from "lucide-react"
import { useMemo, useState, type ClipboardEvent } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { FormError, FormField, FormNote, FormSection } from "@/components/common/form-parts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { useMe } from "@/features/auth/hooks"
import { EMAIL_MAX, SYSTEM_ROLE_CODE } from "@/features/users/constants"
import { getErrorMessage } from "@/lib/api-client"

import { DEPOT_CODE_MAX, DEPOT_NAME_MAX, deactivateBlockReason, mapUrl } from "../constants"
import { useCreateDepot, useSaveDepotImage, useUpdateDepot } from "../hooks"
import { depotFormSchema, type DepotFormValues } from "../schemas"
import type { DepotRecord, DepotUpdateInput } from "../types"
import { DepotImageField, type ImageChange } from "./depot-image-field"

interface DepotFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The depot to edit; empty for a new depot. */
  depot?: DepotRecord | null
}

/** Side panel to add or edit a depot. Saving an edit replaces the whole depot. */
export function DepotFormSheet({ open, onOpenChange, depot }: DepotFormSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-xl">
        <SheetHeader className="border-b px-6 py-5">
          <SheetTitle className="text-lg">{depot ? "Edit depot" : "New depot"}</SheetTitle>
          <SheetDescription>
            {depot ? (
              <>
                Depot <code className="font-mono font-semibold text-foreground">{depot.depot_code}</code>. The code cannot change.
              </>
            ) : (
              "Add a depot. Its panel login is created with it."
            )}
          </SheetDescription>
        </SheetHeader>
        {/* Keyed so the form starts fresh for every depot it opens. */}
        {open && <DepotForm key={depot?.depot_code ?? "new"} depot={depot} onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  )
}

function DepotForm({ depot, onDone }: { depot?: DepotRecord | null; onDone: () => void }) {
  const isNew = !depot
  const createDepot = useCreateDepot()
  const updateDepot = useUpdateDepot()
  const saveImage = useSaveDepotImage()
  const saving = createDepot.isPending || updateDepot.isPending || saveImage.isPending
  const [image, setImage] = useState<ImageChange>({ kind: "keep" })
  // For now only the system admin changes depot photos (user's call); others just see them in the list.
  const { data: me } = useMe()
  const canEditPhoto = me?.role_code === SYSTEM_ROLE_CODE
  const [serverError, setServerError] = useState<string | null>(null)

  const schema = useMemo(() => depotFormSchema(isNew), [isNew])
  const { control, register, handleSubmit, setValue, formState } = useForm<DepotFormValues>({
    resolver: zodResolver(schema),
    defaultValues: depot
      ? {
          depot_code: depot.depot_code,
          depot_name: depot.depot_name,
          mobile_no: depot.mobile_no ?? "",
          email: depot.email ?? "",
          latitude: depot.latitude?.toString() ?? "",
          longitude: depot.longitude?.toString() ?? "",
          active: depot.active,
        }
      : { depot_code: "", depot_name: "", mobile_no: "", email: "", latitude: "", longitude: "", active: true },
  })
  const { errors } = formState
  const [latitude, longitude, active, depotCode] = useWatch({ control, name: ["latitude", "longitude", "active", "depot_code"] })
  const blockReason = depot ? deactivateBlockReason(depot) : null
  const point = toPoint(latitude, longitude)

  /** Pasting "23.810332, 90.412518" (as Google Maps copies it) into either box fills both. */
  function onCoordinatePaste(e: ClipboardEvent<HTMLInputElement>) {
    const match = e.clipboardData.getData("text").match(/^\s*(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)\s*$/)
    if (!match) return
    e.preventDefault()
    const options = { shouldValidate: true, shouldDirty: true }
    setValue("latitude", roundCoordinate(match[1]), options)
    setValue("longitude", roundCoordinate(match[2]), options)
  }

  function onSubmit(values: DepotFormValues) {
    setServerError(null)
    const body: DepotUpdateInput = {
      depot_name: values.depot_name,
      mobile_no: values.mobile_no || null,
      email: values.email || null,
      latitude: values.latitude ? Number(values.latitude) : null,
      longitude: values.longitude ? Number(values.longitude) : null,
      active: values.active,
    }
    const options = {
      onSuccess: async (saved: DepotRecord) => {
        toast.success(isNew ? `Depot ${saved.depot_code} added` : `Depot ${saved.depot_code} updated`, {
          description: isNew ? `Its panel login ${saved.depot_code} is ready; it must change the first password at sign-in.` : undefined,
        })
        // The photo goes after the depot is saved (a new depot needs to exist first).
        if (image.kind !== "keep") {
          try {
            await saveImage.mutateAsync({ depotCode: saved.depot_code, blob: image.kind === "new" ? image.blob : null })
          } catch (error) {
            toast.error(image.kind === "new" ? "The photo was not uploaded" : "The photo was not removed", {
              description: `${getErrorMessage(error)}. The other details are saved: edit the depot to try again.`,
            })
          }
        }
        onDone()
      },
      // 409 code taken or depot still in use, 403 not an all-depot role: the backend message says it plainly.
      onError: (error: unknown) => setServerError(getErrorMessage(error)),
    }
    if (isNew) createDepot.mutate({ ...body, depot_code: values.depot_code }, options)
    else updateDepot.mutate({ depotCode: depot.depot_code, body }, options)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col" noValidate>
      <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
        {canEditPhoto && (
          <FormSection title="Photo">
            <DepotImageField currentUrl={depot?.image_url ?? null} value={image} onChange={setImage} disabled={saving} />
          </FormSection>
        )}

        <FormSection title="Details">
          <div className="grid gap-5 sm:grid-cols-2">
            {isNew && (
              <FormField id="depot-code" label="Depot code" error={errors.depot_code?.message} help="Capital letters and digits, e.g. RD28. It cannot be changed later." className="sm:col-span-2 sm:max-w-xs">
                <Controller
                  control={control}
                  name="depot_code"
                  render={({ field }) => (
                    <Input
                      id="depot-code"
                      placeholder="e.g. RD28"
                      maxLength={DEPOT_CODE_MAX}
                      autoComplete="off"
                      spellCheck={false}
                      className="font-mono uppercase"
                      aria-invalid={!!errors.depot_code}
                      value={field.value}
                      // Codes are always capitals; typing "rd28" gives "RD28".
                      onChange={(e) => field.onChange(e.target.value.toUpperCase().replace(/\s/g, ""))}
                      onBlur={field.onBlur}
                    />
                  )}
                />
              </FormField>
            )}
            <FormField id="depot-name" label="Depot name" error={errors.depot_name?.message} className="sm:col-span-2">
              <Input id="depot-name" placeholder="e.g. Dhaka North" maxLength={DEPOT_NAME_MAX} aria-invalid={!!errors.depot_name} {...register("depot_name")} />
            </FormField>
            <FormField id="depot-mobile" label="Mobile (optional)" error={errors.mobile_no?.message}>
              <Input id="depot-mobile" type="tel" inputMode="tel" placeholder="01XXXXXXXXX" aria-invalid={!!errors.mobile_no} {...register("mobile_no")} />
            </FormField>
            <FormField id="depot-email" label="Email (optional)" error={errors.email?.message}>
              <Input id="depot-email" type="email" placeholder="depot@example.com" maxLength={EMAIL_MAX} aria-invalid={!!errors.email} {...register("email")} />
            </FormField>
          </div>
        </FormSection>

        <FormSection title="Location">
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="depot-lat" label="Latitude (optional)" error={errors.latitude?.message}>
              <Input id="depot-lat" inputMode="decimal" placeholder="23.810332" className="tabular-nums" aria-invalid={!!errors.latitude} onPaste={onCoordinatePaste} {...register("latitude")} />
            </FormField>
            <FormField id="depot-lng" label="Longitude (optional)" error={errors.longitude?.message}>
              <Input id="depot-lng" inputMode="decimal" placeholder="90.412518" className="tabular-nums" aria-invalid={!!errors.longitude} onPaste={onCoordinatePaste} {...register("longitude")} />
            </FormField>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>Tip: paste “23.810332, 90.412518” from Google Maps into either box.</span>
            {point && (
              <a href={mapUrl(point.latitude, point.longitude)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                Check on map <ExternalLink className="size-3" />
              </a>
            )}
          </div>
        </FormSection>

        <FormSection title="Status">
          <Controller
            control={control}
            name="active"
            render={({ field }) => (
              <div className="flex min-h-9 items-center gap-3">
                <Switch id="depot-active" checked={field.value} onCheckedChange={field.onChange} disabled={isNew} />
                <Label htmlFor="depot-active" className="font-normal">
                  {field.value ? "Active" : "Inactive: hidden from depot pickers, its login cannot sign in"}
                </Label>
              </div>
            )}
          />
          {isNew && <p className="text-xs text-muted-foreground">A new depot starts active.</p>}
          {!isNew && depot?.active && !active && (
            <FormNote tone="warning" icon={<TriangleAlert className="mt-0.5 size-4 shrink-0" />}>
              {blockReason ? (
                <p>This depot cannot be switched off yet. {blockReason}</p>
              ) : (
                <p>Saving switches off the depot’s panel login and signs it out everywhere. Its history is kept.</p>
              )}
            </FormNote>
          )}
        </FormSection>

        <FormNote icon={isNew ? <KeyRound className="mt-0.5 size-4 shrink-0" /> : <Info className="mt-0.5 size-4 shrink-0" />}>
          {isNew ? (
            <p>
              Saving also creates the depot’s panel login: username{" "}
              <code className="font-mono font-semibold">{depotCode || "DEPOT CODE"}</code> with the standard first password for
              depots. It must pick a new password at first sign-in.
            </p>
          ) : (
            <p>
              Name, mobile and email are copied to the depot’s panel login <code className="font-mono font-semibold">{depot.depot_code}</code>.
            </p>
          )}
        </FormNote>
      </div>

      {/* Footer stays at the bottom while the form scrolls. */}
      <div className="space-y-3 border-t bg-card px-6 py-4">
        {serverError && <FormError alert>{serverError}</FormError>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onDone} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || (!!depot?.active && !active && !!blockReason)}>
            {saving ? "Saving..." : isNew ? "Add depot" : "Save changes"}
          </Button>
        </div>
      </div>
    </form>
  )
}

/** Both boxes as numbers when they make a valid point, else null. */
function toPoint(latitude: string, longitude: string): { latitude: number; longitude: number } | null {
  const lat = Number(latitude)
  const lng = Number(longitude)
  if (!latitude.trim() || !longitude.trim() || Number.isNaN(lat) || Number.isNaN(lng)) return null
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null
  return { latitude: lat, longitude: lng }
}

/** Google Maps copies up to 15 decimals; the database keeps 6. */
function roundCoordinate(value: string): string {
  return String(Number(Number(value).toFixed(6)))
}
