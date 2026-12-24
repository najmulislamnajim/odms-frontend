import { BulkUploadSheet } from "@/components/common/bulk-upload-sheet"

import { downloadRouteTemplate, readRouteFile } from "../excel"
import { useImportRoutes, useRouteDepotOptions } from "../hooks"

const COLUMNS = [
  {
    name: "Route code",
    required: true,
    note: "A new code adds a route; an existing code updates it.",
  },
  { name: "Route name", required: true },
  {
    name: "Depot code",
    required: true,
    note: "An active depot of yours. A different depot moves the route.",
  },
  {
    name: "Status",
    note: "Active or Inactive. Leave it empty to keep the current status.",
  },
]

const FIELD_LABELS: Record<string, string> = {
  route_code: "Route code",
  route_name: "Name",
  depot_code: "Depot",
  active: "Status",
}

/** Add and update many routes at once from an Excel file. */
export function RouteUploadSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const depots = useRouteDepotOptions()
  const runImport = useImportRoutes()
  return (
    <BulkUploadSheet
      open={open}
      onOpenChange={onOpenChange}
      noun={{ one: "route", many: "routes" }}
      columns={COLUMNS}
      fieldLabels={FIELD_LABELS}
      patternHelp={{ route_code: "Use only letters A-Z and digits 0-9, no spaces or dashes" }}
      downloadTemplate={() => downloadRouteTemplate(depots.data ?? [])}
      readFile={readRouteFile}
      runImport={runImport}
      summarize={(r) => ({
        code: r.route_code,
        name: r.route_name,
        depot: r.depot_code,
      })}
    />
  )
}
