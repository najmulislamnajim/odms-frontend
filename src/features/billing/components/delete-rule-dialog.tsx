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

import { useDeleteRule } from "../hooks"
import type { BillingRule } from "../types"

/** Asks before deleting a rule. Suggests switching it off instead, which can be undone. */
export function DeleteRuleDialog({ rule, onClose }: { rule: BillingRule | null; onClose: () => void }) {
  const deleteRule = useDeleteRule()

  function confirm() {
    if (!rule) return
    deleteRule.mutate(rule.id, {
      onSuccess: () => {
        toast.success(`Rule "${rule.name}" deleted`)
        onClose()
      },
      onError: (error) => toast.error("Could not delete the rule", { description: getErrorMessage(error) }),
    })
  }

  return (
    <AlertDialog open={!!rule} onOpenChange={(open) => !open && !deleteRule.isPending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete "{rule?.name}"?</AlertDialogTitle>
          <AlertDialogDescription>
            The rule and its conditions are removed for good. Invoices already transformed keep their billing method. To
            stop using it for a while, switch it off instead.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteRule.isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={(e) => {
              e.preventDefault()
              confirm()
            }}
            disabled={deleteRule.isPending}
          >
            {deleteRule.isPending ? "Deleting..." : "Delete rule"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
