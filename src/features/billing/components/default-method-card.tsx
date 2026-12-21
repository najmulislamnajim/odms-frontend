import { useState } from "react"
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
import { SegmentedControl } from "@/components/ui/segmented-control"
import { getErrorMessage } from "@/lib/api-client"
import { formatDateTime } from "@/lib/dhaka-time"

import { METHOD_LABELS } from "../constants"
import { useBillingSetting, useUpdateSetting } from "../hooks"
import type { BillingMethod } from "../types"

/**
 * The fallback: what an invoice becomes when no active rule matches. Changing it
 * touches every unmatched invoice from the next transform, so it asks first.
 */
export function DefaultMethodCard() {
  const { data: setting, isLoading, error } = useBillingSetting()
  const updateSetting = useUpdateSetting()
  // What the admin picked but has not saved yet; empty means "same as saved".
  const [picked, setPicked] = useState<BillingMethod | null>(null)
  const [confirming, setConfirming] = useState(false)

  const saved = setting?.default_billing_method
  const shown = picked ?? saved
  const changed = !!picked && picked !== saved

  function save() {
    if (!picked) return
    updateSetting.mutate(picked, {
      onSuccess: (next) => {
        toast.success(`Default is now ${METHOD_LABELS[next.default_billing_method]}`)
        setPicked(null)
      },
      onError: (err) => toast.error("Could not change the default", { description: getErrorMessage(err) }),
      onSettled: () => setConfirming(false),
    })
  }

  return (
    <section className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="text-base font-semibold">When no rule matches</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Invoices that match none of the active rules get this billing method.
        </p>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
      {error && !setting && (
        <p className="text-sm text-danger" role="alert">
          {getErrorMessage(error)}
        </p>
      )}

      {shown && (
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl
            ariaLabel="Default billing method"
            className="w-56"
            value={shown}
            onChange={(value) => setPicked(value === saved ? null : value)}
            disabled={updateSetting.isPending}
            options={[
              { value: "cash", label: METHOD_LABELS.cash },
              { value: "credit", label: METHOD_LABELS.credit },
            ]}
          />
          {changed && (
            <div className="flex gap-2">
              <Button size="sm" onClick={() => setConfirming(true)} disabled={updateSetting.isPending}>
                Save
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setPicked(null)} disabled={updateSetting.isPending}>
                Undo
              </Button>
            </div>
          )}
        </div>
      )}
      {setting && (
        <p className="text-xs text-muted-foreground">Last changed {formatDateTime(setting.updated_at)}</p>
      )}

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Make {picked ? METHOD_LABELS[picked] : ""} the default?</AlertDialogTitle>
            <AlertDialogDescription>
              From the next transform, every invoice that matches no rule will be{" "}
              {picked ? METHOD_LABELS[picked].toLowerCase() : ""}. Invoices already transformed keep their billing
              method.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updateSetting.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                // Keep the dialog open until the server answers.
                e.preventDefault()
                save()
              }}
              disabled={updateSetting.isPending}
            >
              {updateSetting.isPending ? "Saving..." : "Change default"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
