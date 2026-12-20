import { Play } from "lucide-react"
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
import { getErrorMessage } from "@/lib/api-client"
import { formatDate } from "@/lib/dhaka-time"

import { useRunSync } from "../hooks"

interface RunSyncButtonProps {
  syncDate: string
  /** True while a sync is already running: the backend would refuse anyway. */
  disabled?: boolean
  onStarted?: () => void
}

/**
 * Starts a full SAP sync for the date after the user confirms. A sync pulls a
 * lot from SAP and rewrites the day's invoices, so it is never one click.
 */
export function RunSyncButton({ syncDate, disabled, onStarted }: RunSyncButtonProps) {
  const [open, setOpen] = useState(false)
  const runSync = useRunSync()

  function start() {
    runSync.mutate(syncDate, {
      onSuccess: () => {
        toast.success(`Sync started for ${formatDate(syncDate)}`, {
          description: "This page updates by itself while it runs.",
        })
        onStarted?.()
      },
      onError: (error) => {
        // 409: someone else (or a scheduled job) is already syncing; show the server's own words.
        toast.error("Could not start the sync", { description: getErrorMessage(error) })
      },
      onSettled: () => setOpen(false),
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <Button onClick={() => setOpen(true)} disabled={disabled || runSync.isPending}>
        <Play className="size-4" /> Run sync
      </Button>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Run a full sync for {formatDate(syncDate)}?</AlertDialogTitle>
          <AlertDialogDescription>
            This pulls materials, customers, sales and delivery info from SAP, then rebuilds the day's
            invoices. It runs in the background and can take a few minutes. Only one sync can run at a time.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={runSync.isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              // Keep the dialog open until the server answers.
              e.preventDefault()
              start()
            }}
            disabled={runSync.isPending}
          >
            {runSync.isPending ? "Starting..." : "Start sync"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
