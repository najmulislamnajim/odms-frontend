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

import { useDeleteRole } from "../hooks"
import type { Role } from "../types"

/** Asks before deleting a role. Only roles with no users get here (the button is off otherwise). */
export function DeleteRoleDialog({ role, onClose }: { role: Role | null; onClose: () => void }) {
  const deleteRole = useDeleteRole()

  function confirm() {
    if (!role) return
    deleteRole.mutate(role.role_code, {
      onSuccess: () => {
        toast.success(`Role "${role.role_name}" deleted`)
        onClose()
      },
      // e.g. 409 when a user was given this role after the list loaded.
      onError: (error) => toast.error("Could not delete the role", { description: getErrorMessage(error) }),
    })
  }

  return (
    <AlertDialog open={!!role} onOpenChange={(open) => !open && !deleteRole.isPending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete "{role?.role_name}"?</AlertDialogTitle>
          <AlertDialogDescription>
            The role and its permissions are removed for good. To stop using it for a while, switch it off instead.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteRole.isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={(e) => {
              e.preventDefault()
              confirm()
            }}
            disabled={deleteRole.isPending}
          >
            {deleteRole.isPending ? "Deleting..." : "Delete role"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
