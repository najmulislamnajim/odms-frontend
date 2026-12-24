import type { LocalRowError } from "@/components/common/bulk-upload-sheet"
import { downloadExcel, excelFileName, parseActive, readExcel, type ExcelColumn } from "@/lib/excel"
import { formatDay } from "@/lib/dhaka-time"

import { exportRoutes } from "./api"
import type { RouteDepotOption, RouteFilters, RouteImportRow, RouteRecord } from "./types"

// Export and upload share column names, so an exported file can be edited and uploaded back.
const COLUMNS: ExcelColumn<RouteRecord>[] = [
  { header: "Route code", value: (r) => r.route_code },
  { header: "Route name", width: 30, value: (r) => r.route_name },
  { header: "Depot code", value: (r) => r.depot_code },
  { header: "Depot name", width: 24, value: (r) => r.depot_name },
  { header: "Status", value: (r) => (r.active ? "Active" : "Inactive") },
  { header: "Added", value: (r) => formatDay(r.created_at) },
]

/** Downloads every route matching the list filters. Returns how many rows were written. */
export async function exportRoutesToExcel(filters: RouteFilters): Promise<number> {
  const { page: _page, page_size: _size, ...rest } = filters
  const rows = await exportRoutes(rest)
  if (rows.length) await downloadExcel(excelFileName("routes"), "Routes", COLUMNS, rows)
  return rows.length
}

const TEMPLATE: ExcelColumn<Record<string, string>>[] = [
  { header: "Route code", value: (r) => r.route_code },
  { header: "Route name", width: 30, value: (r) => r.route_name },
  { header: "Depot code", value: (r) => r.depot_code },
  { header: "Status", value: (r) => r.status },
]

/** Empty upload file with one example row, and the depot codes on a second sheet. */
export async function downloadRouteTemplate(depots: RouteDepotOption[]) {
  await downloadExcel(
    "routes-upload-template.xlsx",
    "Routes",
    TEMPLATE,
    [
      {
        route_code: "400001",
        route_name: "Mirpur 10 Market",
        depot_code: depots[0]?.depot_code ?? "DN01",
        status: "Active",
      },
    ],
    [
      {
        name: "Depot codes",
        columns: [
          { header: "Depot code", value: (r) => r.depot_code },
          { header: "Depot name", width: 28, value: (r) => r.depot_name },
        ],
        rows: depots.map((d) => ({
          depot_code: d.depot_code,
          depot_name: d.depot_name,
        })),
      },
    ]
  )
}

/** Reads an upload file into rows for POST /routes/import, with problems found before sending. */
export async function readRouteFile(file: File): Promise<{
  rows: RouteImportRow[]
  errors: LocalRowError[]
  missingColumns: string[]
}> {
  const sheet = await readExcel(file, [
    { key: "route_code", headers: ["Route code", "Code"], required: true },
    { key: "route_name", headers: ["Route name", "Name"], required: true },
    { key: "depot_code", headers: ["Depot code", "Depot"], required: true },
    { key: "status", headers: ["Status", "Active"] },
  ])
  const rows: RouteImportRow[] = []
  const errors: LocalRowError[] = []
  for (const { rowNumber, cells } of sheet.rows) {
    const active = parseActive(cells.status ?? "")
    if (active === "invalid") {
      errors.push({
        row_number: rowNumber,
        message: `Status "${cells.status}" is not Active or Inactive`,
        summary: { code: (cells.route_code ?? "").toUpperCase(), name: cells.route_name ?? "", depot: (cells.depot_code ?? "").toUpperCase() },
      })
      continue
    }
    rows.push({
      row_number: rowNumber,
      route_code: (cells.route_code ?? "").toUpperCase(),
      route_name: cells.route_name ?? "",
      depot_code: (cells.depot_code ?? "").toUpperCase(),
      ...(active === undefined ? {} : { active }),
    })
  }
  return { rows, errors, missingColumns: sheet.missingColumns }
}
