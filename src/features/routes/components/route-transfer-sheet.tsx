import { ArrowLeft, ArrowRight, ArrowRightLeft, Search, TriangleAlert } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { FormError, FormField, FormNote } from "@/components/common/form-parts"
import { SelectBox } from "@/components/common/select-box"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { getErrorMessage } from "@/lib/api-client"
import { depotSelectOptions } from "@/lib/depot-options"
import { cn } from "@/lib/utils"

import { useAllDepotRoutes, useRouteDepotOptions, useTransferRoutes } from "../hooks"
import type { RouteDepotOption, RouteRecord } from "../types"

interface RouteTransferSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Depot to start from, e.g. the depot the list is filtered by. */
  defaultFrom?: string
}

/**
 * Move many routes from one depot to another: pick the "from" depot, tick its routes,
 * pick the "to" depot, check the preview, then transfer. All routes move or none do.
 */
export function RouteTransferSheet({ open, onOpenChange, defaultFrom }: RouteTransferSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-2xl">
        <SheetHeader className="border-b px-6 py-5">
          <SheetTitle className="flex items-center gap-2 text-lg">
            <ArrowRightLeft className="size-5 text-muted-foreground" /> Transfer routes
          </SheetTitle>
          <SheetDescription>Move routes from one depot to another. You will see a preview before anything changes.</SheetDescription>
        </SheetHeader>
        {/* Starts fresh every time it opens. */}
        {open && <TransferForm defaultFrom={defaultFrom} onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  )
}

function TransferForm({ defaultFrom, onDone }: { defaultFrom?: string; onDone: () => void }) {
  const depotOptions = useRouteDepotOptions()
  const transfer = useTransferRoutes()
  const depots = depotOptions.data ?? []

  const [from, setFrom] = useState(defaultFrom && depots.some((d) => d.depot_code === defaultFrom) ? defaultFrom : "")
  const [to, setTo] = useState("")
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [step, setStep] = useState<"pick" | "preview">("pick")
  const [error, setError] = useState<string | null>(null)
  const routes = useAllDepotRoutes(from)

  const fromDepot = depots.find((d) => d.depot_code === from)
  const toDepot = depots.find((d) => d.depot_code === to)
  const pickedRoutes = (routes.data ?? []).filter((r) => picked.has(r.route_code))
  const canPreview = !!fromDepot && !!toDepot && pickedRoutes.length > 0

  function changeFrom(code: string) {
    setFrom(code)
    setPicked(new Set()) // the ticks belong to the old depot's routes
    if (code === to) setTo("")
    setError(null)
  }

  function submit() {
    setError(null)
    transfer.mutate(
      { from_depot_code: from, to_depot_code: to, route_codes: pickedRoutes.map((r) => r.route_code) },
      {
        onSuccess: (moved) => {
          toast.success(`${moved.length} route${moved.length === 1 ? "" : "s"} moved to ${to}`, {
            description: `From ${fromDepot?.depot_name} to ${toDepot?.depot_name}.`,
          })
          onDone()
        },
        // 422 inactive depot or a route that is no longer in the "from" depot: the backend says which.
        // The route list reloads after an error, so routes that left the depot drop out of the preview.
        onError: (e) => setError(`${getErrorMessage(e)}. Nothing was moved. The list is reloaded: check the routes and try again.`),
      }
    )
  }

  if (step === "preview" && fromDepot && toDepot) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <DepotBox label="From" depot={fromDepot} />
            <ArrowRight className="mx-auto size-5 rotate-90 text-muted-foreground sm:rotate-0" />
            <DepotBox label="To" depot={toDepot} highlight />
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold">
              {pickedRoutes.length} route{pickedRoutes.length === 1 ? "" : "s"} will move
            </h3>
            <ul className="max-h-80 divide-y overflow-y-auto rounded-lg border">
              {pickedRoutes.map((r) => (
                <li key={r.route_code} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <code className="w-20 shrink-0 font-mono text-xs font-semibold">{r.route_code}</code>
                  <span className="min-w-0 flex-1 truncate">{r.route_name}</span>
                  <span className="flex shrink-0 items-center gap-1.5 font-mono text-xs text-muted-foreground">
                    {from} <ArrowRight className="size-3" /> <span className="font-semibold text-foreground">{to}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <FormNote tone="warning" icon={<TriangleAlert className="mt-0.5 size-4 shrink-0" />}>
            {pickedRoutes.length === 1 ? (
              <p>
                The route belongs to {toDepot.depot_name} from today. Its time in {fromDepot.depot_name} stays in its history.
              </p>
            ) : (
              <p>
                The routes belong to {toDepot.depot_name} from today. Their time in {fromDepot.depot_name} stays in each route’s history. All
                of them move, or none do if something goes wrong.
              </p>
            )}
          </FormNote>
        </div>
        <div className="space-y-3 border-t bg-card px-6 py-4">
          {error && <FormError alert>{error}</FormError>}
          <div className="flex justify-between gap-2">
            <Button type="button" variant="outline" onClick={() => setStep("pick")} disabled={transfer.isPending}>
              <ArrowLeft className="size-4" /> Back
            </Button>
            <Button type="button" onClick={submit} disabled={transfer.isPending}>
              {transfer.isPending ? "Transferring..." : `Transfer ${pickedRoutes.length} route${pickedRoutes.length === 1 ? "" : "s"}`}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
        <FormField id="transfer-from" label="From depot" help={!from ? "Its active routes show below." : undefined}>
          <DepotSelect id="transfer-from" value={from} onChange={changeFrom} depots={depots} loading={depotOptions.isLoading} placeholder="Choose the depot to move routes from" />
        </FormField>
        {depotOptions.error && <FormError>Could not load depots: {getErrorMessage(depotOptions.error)}</FormError>}

        {from && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Routes to move</p>
            {routes.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading routes...</p>
            ) : routes.error ? (
              <FormError>Could not load routes: {getErrorMessage(routes.error)}</FormError>
            ) : (
              <RoutePicker routes={routes.data ?? []} picked={picked} onChange={setPicked} />
            )}
          </div>
        )}

        <FormField id="transfer-to" label="To depot" help="Only active depots are listed.">
          <DepotSelect
            id="transfer-to"
            value={to}
            onChange={setTo}
            depots={depots.filter((d) => d.depot_code !== from)}
            loading={depotOptions.isLoading}
            placeholder="Choose the depot to move routes to"
            disabled={!from}
          />
        </FormField>
      </div>
      <div className="flex items-center justify-between gap-3 border-t bg-card px-6 py-4">
        <p className="text-sm text-muted-foreground tabular-nums">
          {pickedRoutes.length ? `${pickedRoutes.length} route${pickedRoutes.length === 1 ? "" : "s"} picked` : "No route picked yet"}
        </p>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="button" onClick={() => setStep("preview")} disabled={!canPreview}>
            Preview <ArrowRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

function DepotSelect({
  id,
  value,
  onChange,
  depots,
  loading,
  placeholder,
  disabled,
}: {
  id: string
  value: string
  onChange: (code: string) => void
  depots: RouteDepotOption[]
  loading: boolean
  placeholder: string
  disabled?: boolean
}) {
  return (
    <SelectBox
      searchable
      id={id}
      className="max-w-md"
      value={value}
      onValueChange={onChange}
      disabled={disabled || loading}
      placeholder={loading ? "Loading depots..." : placeholder}
      searchPlaceholder="Search depot code or name"
      emptyText="No depot found."
      options={depotSelectOptions(depots)}
    />
  )
}

/** Searchable tick list of one depot's routes, with "pick all shown". */
function RoutePicker({ routes, picked, onChange }: { routes: RouteRecord[]; picked: Set<string>; onChange: (next: Set<string>) => void }) {
  const [search, setSearch] = useState("")
  const term = search.trim().toLowerCase()
  const shown = routes.filter((r) => !term || r.route_code.toLowerCase().includes(term) || r.route_name.toLowerCase().includes(term))
  const allShownPicked = shown.length > 0 && shown.every((r) => picked.has(r.route_code))

  function toggle(code: string, checked: boolean) {
    const next = new Set(picked)
    if (checked) next.add(code)
    else next.delete(code)
    onChange(next)
  }

  function toggleShown() {
    const next = new Set(picked)
    for (const r of shown) {
      if (allShownPicked) next.delete(r.route_code)
      else next.add(r.route_code)
    }
    onChange(next)
  }

  if (!routes.length) {
    return <p className="rounded-lg border bg-muted/40 px-3 py-6 text-center text-sm text-muted-foreground">This depot has no active routes.</p>
  }

  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="flex flex-wrap items-center gap-2 border-b bg-muted/40 p-2">
        <div className="relative min-w-40 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search code or name" aria-label="Search routes" className="h-8 pl-8" />
        </div>
        <span className="px-1 text-xs font-medium text-muted-foreground tabular-nums">
          {picked.size} of {routes.length} picked
        </span>
        <Button type="button" variant="outline" size="sm" onClick={toggleShown} disabled={!shown.length}>
          {allShownPicked ? "Clear shown" : term ? "Pick shown" : "Pick all"}
        </Button>
      </div>
      <ul className="max-h-72 divide-y overflow-y-auto" aria-label="Routes">
        {shown.map((r) => {
          const id = `transfer-route-${r.route_code}`
          return (
            <li key={r.route_code}>
              <label htmlFor={id} className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-accent/60">
                <Checkbox id={id} checked={picked.has(r.route_code)} onCheckedChange={(s) => toggle(r.route_code, s === true)} />
                <span className="w-20 shrink-0 font-mono text-xs font-semibold">{r.route_code}</span>
                <span className="truncate">{r.route_name}</span>
              </label>
            </li>
          )
        })}
        {!shown.length && <li className="px-3 py-6 text-center text-sm text-muted-foreground">No route matches "{search.trim()}".</li>}
      </ul>
    </div>
  )
}

function DepotBox({ label, depot, highlight }: { label: string; depot: RouteDepotOption; highlight?: boolean }) {
  return (
    <div className={cn("rounded-lg border px-4 py-3", highlight ? "border-primary/40 bg-primary/5" : "bg-muted/40")}>
      <p className="text-xs font-medium text-muted-foreground uppercase">{label}</p>
      <p className="mt-1 truncate font-semibold">{depot.depot_name}</p>
      <code className="font-mono text-xs text-muted-foreground">{depot.depot_code}</code>
    </div>
  )
}
