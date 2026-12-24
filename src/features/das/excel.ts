import type { LocalRowError } from "@/components/common/bulk-upload-sheet"
import { downloadExcel, excelFileName, parseActive, readExcel, type ExcelColumn } from "@/lib/excel"
import { formatDay } from "@/lib/dhaka-time"

import { exportDas } from "./api"
import type { DaDepotOption, DaFilters, DaImportRow, DaRecord } from "./types"

const yesNo = (v: boolean) => (v ? "Yes" : "No")

// Export and upload share column names, so an exported file can be edited and uploaded back.
const COLUMNS: ExcelColumn<DaRecord>[] = [
  { header: "DA code", value: (d) => d.da_code },
  { header: "Name", width: 26, value: (d) => d.da_name },
  { header: "Mobile", width: 16, text: true, value: (d) => d.mobile_no },
  { header: "User type", width: 20, value: (d) => d.user_type },
  { header: "Designation", width: 16, value: (d) => d.designation },
  { header: "Depot code", value: (d) => d.depot_code },
  { header: "Depot name", width: 24, value: (d) => d.depot_name },
  { header: "Status", value: (d) => (d.active ? "Active" : "Removed") },
  { header: "Has password", value: (d) => yesNo(d.has_password) },
  { header: "Locked", value: (d) => yesNo(d.is_locked) },
  {
    header: "Must change password",
    width: 22,
    value: (d) => yesNo(d.must_reset),
  },
  {
    header: "More than one phone",
    width: 20,
    value: (d) => yesNo(d.allow_multi_device),
  },
  { header: "Added", value: (d) => formatDay(d.created_at) },
]

/** Downloads every DA matching the list filters. Returns how many rows were written. */
export async function exportDasToExcel(filters: DaFilters): Promise<number> {
  const { page: _page, page_size: _size, ...rest } = filters
  const rows = await exportDas(rest)
  if (rows.length) await downloadExcel(excelFileName("das"), "DAs", COLUMNS, rows)
  return rows.length
}

const TEMPLATE: ExcelColumn<Record<string, string>>[] = [
  { header: "DA code", value: (r) => r.da_code },
  { header: "Name", width: 26, value: (r) => r.da_name },
  { header: "Mobile", width: 16, text: true, value: (r) => r.mobile_no },
  { header: "User type", width: 20, value: (r) => r.user_type },
  { header: "Designation", width: 16, value: (r) => r.designation },
  { header: "Depot code", value: (r) => r.depot_code },
  { header: "Status", value: (r) => r.status },
]

/** Empty upload file with one example row, and the depot codes on a second sheet. */
export async function downloadDaTemplate(depots: DaDepotOption[]) {
  await downloadExcel(
    "das-upload-template.xlsx",
    "DAs",
    TEMPLATE,
    [
      {
        da_code: "10234",
        da_name: "Abdul Karim",
        mobile_no: "01812000000",
        user_type: "Delivery Assistant",
        designation: "Sr. DA",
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

/**
 * A mobile typed into a number cell loses its leading 0 (01812345678 -> 1812345678).
 * A 10-digit Bangladesh number that starts with 1 gets the 0 back.
 */
function fixMobile(text: string): string {
  const v = text.replace(/\s+/g, "")
  return /^1[3-9][0-9]{8}$/.test(v) ? `0${v}` : v
}

/** Reads an upload file into rows for POST /das/import, with problems found before sending. */
export async function readDaFile(file: File): Promise<{
  rows: DaImportRow[]
  errors: LocalRowError[]
  missingColumns: string[]
}> {
  const sheet = await readExcel(file, [
    { key: "da_code", headers: ["DA code", "Code"], required: true },
    { key: "da_name", headers: ["Name", "DA name"], required: true },
    { key: "mobile_no", headers: ["Mobile", "Mobile no"], required: true },
    { key: "user_type", headers: ["User type"] },
    { key: "designation", headers: ["Designation"] },
    { key: "depot_code", headers: ["Depot code", "Depot"], required: true },
    { key: "status", headers: ["Status", "Active"] },
  ])
  const rows: DaImportRow[] = []
  const errors: LocalRowError[] = []
  for (const { rowNumber, cells } of sheet.rows) {
    const active = parseActive(cells.status ?? "")
    if (active === "invalid") {
      errors.push({
        row_number: rowNumber,
        message: `Status "${cells.status}" is not Active or Removed`,
        summary: { code: cells.da_code ?? "", name: cells.da_name ?? "", depot: (cells.depot_code ?? "").toUpperCase() },
      })
      continue
    }
    rows.push({
      row_number: rowNumber,
      da_code: cells.da_code ?? "",
      da_name: cells.da_name ?? "",
      mobile_no: fixMobile(cells.mobile_no ?? ""),
      // Empty optional cells are left out, so they do not wipe what the DA already has.
      ...(cells.user_type ? { user_type: cells.user_type } : {}),
      ...(cells.designation ? { designation: cells.designation } : {}),
      depot_code: (cells.depot_code ?? "").toUpperCase(),
      ...(active === undefined ? {} : { active }),
    })
  }
  return { rows, errors, missingColumns: sheet.missingColumns }
}
