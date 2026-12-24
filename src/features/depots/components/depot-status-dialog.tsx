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

import { deactivateBlockReason, toUpdateInput } from "../constants"
import { useUpdateDepot } from "../hooks"
import type { DepotRecord } from "../types"

/** Switching a depot off or back on, waiting for the admin's OK. */
export type DepotStatusAction = { kind: "deactivate" | "activate"; depot: DepotRecord }

/**
 * Confirm dialog for switching a depot off or on. There is no delete: this is the
 * full PUT with `active` changed. A depot that still has active DAs or routes
 * only gets the reason, since the backend would refuse it.
 */
export function DepotStatusDialog({ action, onClose }: { action: DepotStatusAction | null; onClose: () => void }) {
  const updateDepot = useUpdateDepot()
  const depot = action?.depot
  const deactivate = action?.kind === "deactivate"
  const blockReason = depot && deactivate ? deactivateBlockReason(depot) : null
  const label = depot ? `${depot.depot_code} · ${depot.depot_name}` : ""

  function confirm() {
    if (!depot) return
    updateDepot.mutate(
      { depotCode: depot.depot_code, body: { ...toUpdateInput(depot), active: !deactivate } },
      {
        onSuccess: () => {
          toast.success(deactivate ? `Depot ${depot.depot_code} is switched off` : `Depot ${depot.depot_code} is active again`, {
            description: deactivate ? "Its panel login is off too." : "Its panel login can sign in again.",
          })
          onClose()
        },
        onError: (error) => toast.error("Could not do that", { description: getErrorMessage(error) }),
      }
    )
  }

  let body: string
  if (blockReason) body = blockReason
  else if (deactivate)
    body =
      "The depot is hidden from depot pickers, and its panel login is switched off and signed out everywhere. Nothing is deleted: its invoices and history stay, and you can switch it on again later."
  else body = "The depot shows in depot pickers again, and its panel login can sign in again with its current password."

  return (
    <AlertDialog open={!!action} onOpenChange={(open) => !open && !updateDepot.isPending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {blockReason ? `${label} cannot be switched off yet` : deactivate ? `Switch off ${label}?` : `Switch on ${label}?`}
          </AlertDialogTitle>
          <AlertDialogDescription>{body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          {blockReason ? (
            <AlertDialogCancel>OK</AlertDialogCancel>
          ) : (
            <>
              <AlertDialogCancel disabled={updateDepot.isPending}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant={deactivate ? "destructive" : "default"}
                onClick={(e) => {
                  e.preventDefault()
                  confirm()
                }}
                disabled={updateDepot.isPending}
              >
                {updateDepot.isPending ? "Saving..." : deactivate ? "Switch off" : "Switch on"}
              </AlertDialogAction>
            </>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
