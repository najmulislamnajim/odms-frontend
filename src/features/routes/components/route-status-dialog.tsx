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
import { getErrorMessage } from "@/lib/api-client"

import { toUpdateInput } from "../constants"
import { useUpdateRoute } from "../hooks"
import type { RouteRecord } from "../types"

/** Switching a route off or back on, waiting for the admin's OK. */
export type RouteStatusAction = { kind: "deactivate" | "activate"; route: RouteRecord }

/** Confirm dialog for switching a route off or on: the full PUT with `active` changed. */
export function RouteStatusDialog({ action, onClose }: { action: RouteStatusAction | null; onClose: () => void }) {
  const updateRoute = useUpdateRoute()
  const route = action?.route
  const deactivate = action?.kind === "deactivate"
  const label = route ? `${route.route_code} · ${route.route_name}` : ""

  function confirm() {
    if (!route) return
    updateRoute.mutate(
      { routeCode: route.route_code, body: { ...toUpdateInput(route), active: !deactivate } },
      {
        onSuccess: () => {
          toast.success(deactivate ? `Route ${route.route_code} is switched off` : `Route ${route.route_code} is active again`)
          onClose()
        },
        // 422 when switching on a route whose depot is inactive.
        onError: (error) => toast.error("Could not do that", { description: getErrorMessage(error) }),
      }
    )
  }

  return (
    <AlertDialog open={!!action} onOpenChange={(open) => !open && !updateRoute.isPending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{deactivate ? `Switch off ${label}?` : `Switch on ${label}?`}</AlertDialogTitle>
          <AlertDialogDescription>
            {deactivate
              ? "The route is hidden from route pickers. Nothing is deleted: its customers and history stay, and you can switch it on again later."
              : `The route shows in route pickers again, in depot ${route?.depot_code ?? ""}. Its depot must be active.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={updateRoute.isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant={deactivate ? "destructive" : "default"}
            onClick={(e) => {
              e.preventDefault()
              confirm()
            }}
            disabled={updateRoute.isPending}
          >
            {updateRoute.isPending ? "Saving..." : deactivate ? "Switch off" : "Switch on"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
