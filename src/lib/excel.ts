// Excel (.xlsx) read and write for list exports and bulk uploads. exceljs is large,
// so it is loaded only when someone actually exports or uploads.

import { dhakaToday } from "./dhaka-time"

export interface ExcelColumn<T> {
  header: string
  /** Column width in characters. */
  width?: number
  /** Keep the cells as text, so Excel does not drop a leading 0 (mobile numbers, codes). */
  text?: boolean
  value: (row: T) => string | number | boolean | null | undefined
}

async function loadExcelJs() {
  const mod = await import("exceljs")
  // exceljs ships CommonJS: the classes sit on the default export in the browser build.
  return (mod as unknown as { default?: typeof mod }).default ?? mod
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Give the browser a moment to start the download before the URL goes away.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** "depots" -> "depots-2026-12-24.xlsx" (today in Bangladesh). */
export function excelFileName(base: string): string {
  return `${base}-${dhakaToday()}.xlsx`
}

/** One sheet with a bold, frozen header row, downloaded as `filename`. */
export async function downloadExcel<T>(
  filename: string,
  sheetName: string,
  columns: ExcelColumn<T>[],
  rows: T[],
  /** Extra sheets, e.g. the list of depot codes next to an upload template. */
  extraSheets: {
    name: string
    columns: ExcelColumn<Record<string, string>>[]
    rows: Record<string, string>[]
  }[] = []
) {
  const ExcelJS = await loadExcelJs()
  const workbook = new ExcelJS.Workbook()
  workbook.creator = "ODMS Panel"
  for (const sheet of [{ name: sheetName, columns, rows }, ...extraSheets] as {
    name: string
    columns: ExcelColumn<unknown>[]
    rows: unknown[]
  }[]) {
    const ws = workbook.addWorksheet(sheet.name, {
      views: [{ state: "frozen", ySplit: 1 }],
    })
    ws.columns = sheet.columns.map((c) => ({
      header: c.header,
      width: c.width ?? Math.max(12, c.header.length + 2),
      ...(c.text ? { style: { numFmt: "@" } } : {}),
    }))
    ws.getRow(1).font = { bold: true }
    for (const row of sheet.rows) ws.addRow(sheet.columns.map((c) => c.value(row) ?? null))
  }
  const buffer = await workbook.xlsx.writeBuffer()
  saveBlob(
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    filename
  )
}

/** One data row of an uploaded sheet: its Excel row number and its cells by column key. */
export interface ExcelRow {
  rowNumber: number
  cells: Record<string, string>
}

export interface ReadSheetResult {
  rows: ExcelRow[]
  /** Required columns the header row does not have. */
  missingColumns: string[]
}

/** Header text -> column key, e.g. "Route code" and "route_code" both -> "route_code". */
function normalizeHeader(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
}

/** A cell as plain text: numbers without ".0", dates as YYYY-MM-DD, formulas as their result. */
function cellText(value: unknown): string {
  if (value === null || value === undefined) return ""
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  if (typeof value === "object") {
    const v = value as {
      result?: unknown
      text?: unknown
      richText?: { text: string }[]
    }
    if ("result" in v) return cellText(v.result)
    if (Array.isArray(v.richText)) return v.richText.map((r) => r.text).join("")
    if (typeof v.text === "string") return v.text
    return ""
  }
  return String(value).trim()
}

/**
 * Reads the first sheet of an .xlsx file. Row 1 is the header; `columns` maps each key
 * to the header names it may have. Empty rows are skipped.
 */
export async function readExcel(file: File, columns: { key: string; headers: string[]; required?: boolean }[]): Promise<ReadSheetResult> {
  const ExcelJS = await loadExcelJs()
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(await file.arrayBuffer())
  const ws = workbook.worksheets[0]
  if (!ws)
    return {
      rows: [],
      missingColumns: columns.filter((c) => c.required).map((c) => c.headers[0]),
    }

  // Which column number holds which key.
  const byHeader = new Map<string, string>()
  for (const c of columns) for (const h of [c.key, ...c.headers]) byHeader.set(normalizeHeader(h), c.key)
  const keyAt = new Map<number, string>()
  ws.getRow(1).eachCell((cell, col) => {
    const key = byHeader.get(normalizeHeader(cellText(cell.value)))
    if (key && ![...keyAt.values()].includes(key)) keyAt.set(col, key)
  })
  const found = new Set(keyAt.values())
  const missingColumns = columns.filter((c) => c.required && !found.has(c.key)).map((c) => c.headers[0])

  const rows: ExcelRow[] = []
  ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return
    const cells: Record<string, string> = {}
    for (const [col, key] of keyAt) cells[key] = cellText(row.getCell(col).value)
    if (Object.values(cells).some((v) => v !== "")) rows.push({ rowNumber, cells })
  })
  return { rows, missingColumns }
}

/** "Active"/"yes"/"1"/"true" -> true, "Inactive"/"Removed"/"no"/"0"/"false" -> false, empty -> undefined (not sent). */
export function parseActive(text: string): boolean | undefined | "invalid" {
  const v = text.trim().toLowerCase()
  if (!v) return undefined
  if (["active", "yes", "y", "1", "true"].includes(v)) return true
  if (["inactive", "removed", "no", "n", "0", "false"].includes(v)) return false
  return "invalid"
}
