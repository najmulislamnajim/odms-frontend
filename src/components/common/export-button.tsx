import { Download } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/api-client"

/**
 * "Export" button for a list: runs `onExport` (fetch every matching row, write the .xlsx)
 * and shows a spinner text while it works.
 */
export function ExportButton({ onExport, label = "Export" }: { onExport: () => Promise<number>; label?: string }) {
  const [busy, setBusy] = useState(false)

  async function run() {
    setBusy(true)
    try {
      const count = await onExport()
      toast.success(count ? `${count.toLocaleString("en-IN")} row${count === 1 ? "" : "s"} exported` : "Nothing to export for these filters")
    } catch (error) {
      toast.error("Could not export", { description: getErrorMessage(error) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button variant="outline" onClick={run} disabled={busy}>
      <Download className="size-4" /> {busy ? "Exporting..." : label}
    </Button>
  )
}
