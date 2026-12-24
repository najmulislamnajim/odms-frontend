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
import { getErrorMessage } from "@/lib/api-client"

import { ROUTE_CODE_MAX, ROUTE_NAME_MAX } from "../constants"
import { useCreateRoute, useRouteDepotOptions, useUpdateRoute } from "../hooks"
import { routeFormSchema, type RouteFormValues } from "../schemas"
import type { RouteRecord, RouteUpdateInput } from "../types"

interface RouteFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The route to edit; empty for a new route. */
  route?: RouteRecord | null
  /** Depot to pick first for a new route, e.g. the depot the list is filtered by. */
  defaultDepot?: string
}

/** Side panel to add or edit a route. Picking another depot moves the route. */
export function RouteFormSheet({ open, onOpenChange, route, defaultDepot }: RouteFormSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-lg">
        <SheetHeader className="border-b px-6 py-5">
          <SheetTitle className="text-lg">{route ? "Edit route" : "New route"}</SheetTitle>
          <SheetDescription>
            {route ? (
              <>
                Route <code className="font-mono font-semibold text-foreground">{route.route_code}</code>. The code cannot change.
              </>
            ) : (
              "Add a route to one of your depots."
            )}
          </SheetDescription>
        </SheetHeader>
        {/* Keyed so the form starts fresh for every route it opens. */}
        {open && <RouteForm key={route?.route_code ?? "new"} route={route} defaultDepot={defaultDepot} onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  )
}

function RouteForm({ route, defaultDepot, onDone }: { route?: RouteRecord | null; defaultDepot?: string; onDone: () => void }) {
  const isNew = !route
  const depotOptions = useRouteDepotOptions()
  const createRoute = useCreateRoute()
  const updateRoute = useUpdateRoute()
  const saving = createRoute.isPending || updateRoute.isPending
  const [serverError, setServerError] = useState<string | null>(null)

  const activeDepots = useMemo(() => (depotOptions.data ?? []).map((d) => d.depot_code), [depotOptions.data])
  // While the options load, do not call the current depot inactive.
  const schema = useMemo(() => routeFormSchema(isNew, depotOptions.data ? activeDepots : [route?.depot_code ?? ""]), [isNew, activeDepots, depotOptions.data, route])
  const { control, register, handleSubmit, formState } = useForm<RouteFormValues>({
    resolver: zodResolver(schema),
    defaultValues: route
      ? { route_code: route.route_code, route_name: route.route_name, depot_code: route.depot_code, active: route.active }
      : { route_code: "", route_name: "", depot_code: defaultDepot ?? "", active: true },
  })
  const { errors } = formState
  const [depotCode, active] = useWatch({ control, name: ["depot_code", "active"] })

  // Only active depots are offered. A route may sit in an inactive depot: keep that one in the list, marked.
  const depots = [...(depotOptions.data ?? [])]
  const currentInactive = !!route && !!depotOptions.data && !activeDepots.includes(route.depot_code)
  if (currentInactive) depots.unshift({ depot_code: route.depot_code, depot_name: `${route.depot_name} (inactive)` })
  const moving = !!route && depotCode !== route.depot_code
  const newDepot = depots.find((d) => d.depot_code === depotCode)

  function onSubmit(values: RouteFormValues) {
    setServerError(null)
    const body: RouteUpdateInput = { route_name: values.route_name, depot_code: values.depot_code, active: values.active }
    const options = {
      onSuccess: (saved: RouteRecord) => {
        toast.success(isNew ? `Route ${saved.route_code} added` : moving ? `Route ${saved.route_code} moved to ${saved.depot_code}` : `Route ${saved.route_code} updated`)
        onDone()
      },
      // 409 code taken, 422 unknown or inactive depot: the backend message says it plainly.
      onError: (error: unknown) => setServerError(getErrorMessage(error)),
    }
    if (isNew) createRoute.mutate({ ...body, route_code: values.route_code }, options)
    else updateRoute.mutate({ routeCode: route.route_code, body }, options)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col" noValidate>
      <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
        <FormSection title="Details">
          {isNew && (
            <FormField id="route-code" label="Route code" error={errors.route_code?.message} help="The SAP route code, e.g. 400001. It cannot be changed later." className="sm:max-w-xs">
              <Controller
                control={control}
                name="route_code"
                render={({ field }) => (
                  <Input
                    id="route-code"
                    placeholder="e.g. 400001"
                    maxLength={ROUTE_CODE_MAX}
                    autoComplete="off"
                    spellCheck={false}
                    className="font-mono uppercase"
                    aria-invalid={!!errors.route_code}
                    value={field.value}
                    // Codes are always capitals; typing "ab12" gives "AB12".
                    onChange={(e) => field.onChange(e.target.value.toUpperCase().replace(/\s/g, ""))}
                    onBlur={field.onBlur}
                  />
                )}
              />
            </FormField>
          )}
          <FormField id="route-name" label="Route name" error={errors.route_name?.message}>
            <Input id="route-name" placeholder="e.g. Mirpur 10 – Kazipara" maxLength={ROUTE_NAME_MAX} aria-invalid={!!errors.route_name} {...register("route_name")} />
          </FormField>
        </FormSection>

        <FormSection title="Depot">
          <FormField
            id="route-depot"
            label="Depot"
            error={errors.depot_code?.message}
            help={isNew ? "Only active depots you can see are listed." : "Pick another depot to move the route there."}
          >
            <Controller
              control={control}
              name="depot_code"
              render={({ field }) => (
                <NativeSelect
                  id="route-depot"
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
                <code className="font-mono">{route.depot_code}</code> <ArrowRight className="size-3.5" /> <code className="font-mono">{newDepot.depot_code}</code>
              </p>
              <p className="mt-1">The route moves from today. The time it spent in {route.depot_name} stays in its history.</p>
            </FormNote>
          )}
        </FormSection>

        <FormSection title="Status">
          <Controller
            control={control}
            name="active"
            render={({ field }) => (
              <div className="flex min-h-9 items-center gap-3">
                <Switch id="route-active" checked={field.value} onCheckedChange={field.onChange} disabled={isNew} />
                <Label htmlFor="route-active" className="font-normal">
                  {field.value ? "Active" : "Inactive: hidden from route pickers"}
                </Label>
              </div>
            )}
          />
          {isNew && <p className="text-xs text-muted-foreground">A new route starts active.</p>}
          {!isNew && route?.active && !active && <p className="text-xs text-warning">Nothing is deleted: its customers and history stay, and you can switch it on again later.</p>}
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
            {saving ? "Saving..." : isNew ? "Add route" : moving ? "Move route" : "Save changes"}
          </Button>
        </div>
      </div>
    </form>
  )
}
