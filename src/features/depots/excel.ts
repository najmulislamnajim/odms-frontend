import { downloadExcel, excelFileName, type ExcelColumn } from "@/lib/excel"
import { formatDay } from "@/lib/dhaka-time"

import { exportDepots } from "./api"
import type { DepotFilters, DepotRecord } from "./types"

const COLUMNS: ExcelColumn<DepotRecord>[] = [
  { header: "Depot code", value: (d) => d.depot_code },
  { header: "Depot name", width: 28, value: (d) => d.depot_name },
  { header: "Mobile", width: 16, text: true, value: (d) => d.mobile_no },
  { header: "Email", width: 28, value: (d) => d.email },
  { header: "Latitude", value: (d) => d.latitude },
  { header: "Longitude", value: (d) => d.longitude },
  { header: "Status", value: (d) => (d.active ? "Active" : "Inactive") },
  { header: "Active DAs", value: (d) => d.da_count },
  { header: "Active routes", value: (d) => d.route_count },
  { header: "Added", value: (d) => formatDay(d.created_at) },
]

/** Downloads every depot matching the list filters. Returns how many rows were written. */
export async function exportDepotsToExcel(filters: DepotFilters): Promise<number> {
  const { page: _page, page_size: _size, ...rest } = filters
  const rows = await exportDepots(rest)
  if (rows.length) await downloadExcel(excelFileName("depots"), "Depots", COLUMNS, rows)
  return rows.length
}
