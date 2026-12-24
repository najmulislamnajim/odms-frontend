import { ArrowLeft, CircleCheck, Download, FileSpreadsheet, TriangleAlert, Upload } from "lucide-react"
import { useRef, useState, type ReactNode } from "react"
import { toast } from "sonner"

import { FormError, FormNote } from "@/components/common/form-parts"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { getErrorMessage } from "@/lib/api-client"
import { IMPORT_MAX_ROWS, type ImportResult, type ImportRowStatus } from "@/lib/bulk-import"
import { cn } from "@/lib/utils"

/** A row the file reader could not turn into an upload row (e.g. a bad Status word). */
export interface LocalRowError {
  /** Excel row number. */
  row_number: number
  message: string
  /** What the row holds, so the preview can still name it. */
  summary?: RowSummary
}

export interface ReadFileResult<R> {
  rows: R[]
  errors: LocalRowError[]
  missingColumns: string[]
}

/** What the preview shows for one sent row. */
export interface RowSummary {
  code: string
  name: string
  depot: string
}

export interface UploadColumnHelp {
  name: string
  required?: boolean
  note?: string
}

interface BulkUploadSheetProps<R extends { row_number: number }> {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** "route" / "DA": used in titles and counts. */
  noun: { one: string; many: string }
  columns: UploadColumnHelp[]
  /** Field names in "changes" -> labels, e.g. depot_code -> "Depot". */
  fieldLabels: Record<string, string>
  downloadTemplate: () => Promise<void>
  readFile: (file: File) => Promise<ReadFileResult<R>>
  runImport: (rows: R[], dryRun: boolean) => Promise<ImportResult>
  summarize: (row: R) => RowSummary
  /** Extra settings above the file box, e.g. the first password for new DAs. */
  options?: ReactNode
  /** Field -> plain words for a format rule the backend reports as a pattern, e.g. route_code. */
  patternHelp?: Record<string, string>
  /** Why a file cannot be checked yet (e.g. a bad password above); disables the file box. */
  blocked?: string | null
  /** One line under the counts on the preview, e.g. what new DAs get as password. */
  previewNote?: (result: ImportResult) => ReactNode
}

/**
 * Bulk upload from Excel: download the template, choose a filled file, see a checked
 * preview (new / changed / no change / error per row), then save. Nothing is saved
 * while any row has an error.
 */
export function BulkUploadSheet<R extends { row_number: number }>(props: BulkUploadSheetProps<R>) {
  const { open, onOpenChange, noun } = props
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-3xl">
        <SheetHeader className="border-b px-6 py-5">
          <SheetTitle className="flex items-center gap-2 text-lg">
            <FileSpreadsheet className="size-5 text-muted-foreground" /> Upload {noun.many} from Excel
          </SheetTitle>
          <SheetDescription>New codes are added and existing codes are updated. You will see every row checked before anything is saved.</SheetDescription>
        </SheetHeader>
        {/* Starts fresh every time it opens. */}
        {open && <UploadFlow {...props} onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  )
}

interface Checked<R> {
  fileName: string
  rows: R[]
  localErrors: LocalRowError[]
  result: ImportResult
}

function UploadFlow<R extends { row_number: number }>({
  noun,
  columns,
  fieldLabels,
  patternHelp,
  downloadTemplate,
  readFile,
  runImport,
  summarize,
  options,
  blocked,
  previewNote,
  onDone,
}: BulkUploadSheetProps<R> & { onDone: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<"template" | "checking" | "saving" | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [checked, setChecked] = useState<Checked<R> | null>(null)

  async function getTemplate() {
    setBusy("template")
    try {
      await downloadTemplate()
    } catch (e) {
      toast.error("Could not make the template", {
        description: getErrorMessage(e),
      })
    } finally {
      setBusy(null)
    }
  }

  async function check(file: File) {
    setError(null)
    if (!/\.xlsx$/i.test(file.name)) {
      setError("Choose an Excel .xlsx file. Old .xls and .csv files are not read: save the file as .xlsx first.")
      return
    }
    setBusy("checking")
    try {
      let read: ReadFileResult<R>
      try {
        read = await readFile(file)
      } catch {
        setError("Could not read this file. Is it a real .xlsx file, and not open with a password?")
        return
      }
      if (read.missingColumns.length) {
        setError(`The first sheet has no ${read.missingColumns.join(", ")} column. Row 1 must have the column names, as in the template.`)
        return
      }
      const total = read.rows.length + read.errors.length
      if (!total) {
        setError("The first sheet has no rows under the column names.")
        return
      }
      if (total > IMPORT_MAX_ROWS) {
        setError(`The file has ${total.toLocaleString("en-IN")} rows. Upload at most ${IMPORT_MAX_ROWS.toLocaleString("en-IN")} at a time.`)
        return
      }
      const result = read.rows.length ? await runImport(read.rows, true) : { created: 0, updated: 0, unchanged: 0, errors: [], rows: [] }
      setChecked({
        fileName: file.name,
        rows: read.rows,
        localErrors: read.errors,
        result,
      })
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  async function save() {
    if (!checked) return
    setError(null)
    setBusy("saving")
    try {
      const result = await runImport(checked.rows, false)
      if (result.errors.length) {
        // Something changed since the preview (e.g. someone added the same code): show it.
        setChecked({ ...checked, result })
        setError("Some rows were refused, so nothing was saved. The list below shows why.")
        return
      }
      const parts = [result.created && `${result.created} added`, result.updated && `${result.updated} updated`].filter(Boolean)
      toast.success(`${noun.many[0].toUpperCase()}${noun.many.slice(1)} uploaded`, { description: parts.join(", ") || "Nothing needed a change." })
      onDone()
    } catch (e) {
      setError(`${getErrorMessage(e)}. Nothing was saved.`)
    } finally {
      setBusy(null)
    }
  }

  function chooseAgain() {
    setChecked(null)
    setError(null)
    if (inputRef.current) inputRef.current.value = ""
  }

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      className="sr-only"
      aria-label="Excel file"
      onChange={(e) => {
        const file = e.target.files?.[0]
        if (file) void check(file)
        e.target.value = "" // choosing the same file again still triggers a check
      }}
    />
  )

  if (checked) {
    return (
      <Preview
        checked={checked}
        noun={noun}
        fieldLabels={fieldLabels}
        patternHelp={patternHelp}
        summarize={summarize}
        previewNote={previewNote}
        error={error}
        saving={busy === "saving"}
        onBack={chooseAgain}
        onSave={save}
      />
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
        <section className="space-y-3">
          <h3 className="text-sm font-semibold">1. Fill in the template</h3>
          <p className="text-sm text-muted-foreground">
            One {noun.one} per row on the first sheet. The template also lists your depot codes. An exported list can be edited and uploaded back too.
          </p>
          <ul className="divide-y rounded-lg border text-sm">
            {columns.map((c) => (
              <li key={c.name} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-3 py-2">
                <span className="w-32 shrink-0 font-medium">{c.name}</span>
                <span className={cn("text-xs font-medium", c.required ? "text-danger" : "text-muted-foreground")}>{c.required ? "Required" : "Optional"}</span>
                {c.note && <span className="basis-full text-xs text-muted-foreground sm:basis-auto">{c.note}</span>}
              </li>
            ))}
          </ul>
          <Button type="button" variant="outline" onClick={getTemplate} disabled={busy !== null}>
            <Download className="size-4" /> {busy === "template" ? "Making template..." : "Download template"}
          </Button>
        </section>

        {options}

        <section className="space-y-3">
          <h3 className="text-sm font-semibold">2. Choose the filled file</h3>
          {fileInput}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const file = e.dataTransfer.files?.[0]
              if (file && busy === null && !blocked) void check(file)
            }}
            disabled={busy !== null || !!blocked}
            className="flex w-full cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 text-center text-sm transition-colors hover:border-primary/50 hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Upload className="size-6 text-muted-foreground" />
            <span className="font-medium">{busy === "checking" ? "Checking the rows..." : "Choose an .xlsx file or drop it here"}</span>
            <span className="text-xs text-muted-foreground">Up to {IMPORT_MAX_ROWS.toLocaleString("en-IN")} rows. Nothing is saved yet.</span>
          </button>
          {blocked && <p className="text-sm text-muted-foreground">{blocked}</p>}
          {error && <FormError alert>{error}</FormError>}
        </section>
      </div>
      <div className="flex justify-end border-t bg-card px-6 py-4">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </div>
  )
}

type PreviewStatus = ImportRowStatus
const STATUS_TEXT: Record<PreviewStatus, string> = {
  created: "New",
  updated: "Changed",
  unchanged: "No change",
  error: "Error",
}
const STATUS_STYLE: Record<PreviewStatus, string> = {
  created: "bg-success-soft text-success",
  updated: "bg-info-soft text-info",
  unchanged: "bg-muted text-muted-foreground",
  error: "bg-danger-soft text-danger",
}
const PREVIEW_LIMIT = 300

interface PreviewRow {
  row: number
  status: PreviewStatus
  summary: RowSummary | null
  messages: string[]
  changes: string[]
}

/** Backend validation texts ("String should match pattern '^[A-Z0-9]+$'") in plain words. */
function plainMessage(message: string, patternText?: string): string {
  if (/should match pattern/i.test(message)) return patternText ?? "Has characters that are not allowed"
  const most = message.match(/should have at most (\d+) characters?/i)
  if (most) return `At most ${most[1]} characters`
  const least = message.match(/should have at least (\d+) characters?/i)
  if (least) return least[1] === "1" ? "Must not be empty" : `At least ${least[1]} characters`
  return message
}

function showValue(v: unknown): string {
  if (v === null || v === undefined || v === "") return "empty"
  if (typeof v === "boolean") return v ? "Active" : "Inactive"
  return String(v)
}

function Preview<R extends { row_number: number }>({
  checked,
  noun,
  fieldLabels,
  patternHelp,
  summarize,
  previewNote,
  error,
  saving,
  onBack,
  onSave,
}: {
  checked: Checked<R>
  noun: { one: string; many: string }
  fieldLabels: Record<string, string>
  patternHelp?: Record<string, string>
  summarize: (row: R) => RowSummary
  previewNote?: (result: ImportResult) => ReactNode
  error: string | null
  saving: boolean
  onBack: () => void
  onSave: () => void
}) {
  const { result, localErrors, rows, fileName } = checked
  const [filter, setFilter] = useState<PreviewStatus | "all">(result.errors.length || localErrors.length ? "error" : "all")

  // One line per Excel row: what the backend says, plus the file's own problems.
  const sent = new Map(rows.map((r) => [r.row_number, r]))
  const byRow = new Map<number, PreviewRow>()
  for (const r of result.rows) {
    const row = sent.get(r.row_number)
    byRow.set(r.row_number, {
      row: r.row_number,
      status: r.status,
      summary: row ? summarize(row) : { code: r.code, name: "", depot: "" },
      messages: [],
      changes: Object.entries(r.changes ?? {}).map(([f, c]) => `${fieldLabels[f] ?? f}: ${showValue(c.old)} → ${showValue(c.new)}`),
    })
  }
  for (const e of [...result.errors, ...localErrors]) {
    const line = byRow.get(e.row_number) ?? {
      row: e.row_number,
      status: "error" as const,
      summary: sent.has(e.row_number) ? summarize(sent.get(e.row_number)!) : "summary" in e ? (e.summary ?? null) : null,
      messages: [],
      changes: [],
    }
    line.status = "error"
    const fieldName = "field" in e && typeof e.field === "string" ? e.field : null
    const field = fieldName ? (fieldLabels[fieldName] ?? fieldName) : null
    const message = plainMessage(e.message, fieldName ? patternHelp?.[fieldName] : undefined)
    line.messages.push(field ? `${field}: ${message}` : message)
    byRow.set(e.row_number, line)
  }
  const all = [...byRow.values()].sort((a, b) => a.row - b.row)
  const counts: Record<PreviewStatus, number> = {
    created: 0,
    updated: 0,
    unchanged: 0,
    error: 0,
  }
  for (const r of all) counts[r.status]++
  const shown = filter === "all" ? all : all.filter((r) => r.status === filter)
  const toSave = counts.created + counts.updated
  const hasErrors = counts.error > 0
  const plural = (n: number) => `${n} ${n === 1 ? noun.one : noun.many}`

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
        <div className="flex items-center gap-2 text-sm">
          <FileSpreadsheet className="size-4 text-muted-foreground" />
          <span className="truncate font-medium">{fileName}</span>
          <span className="text-muted-foreground">· {all.length} rows checked</span>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Show rows">
          {(["all", "created", "updated", "unchanged", "error"] as const).map((s) => {
            const n = s === "all" ? all.length : counts[s]
            return (
              <button
                key={s}
                type="button"
                onClick={() => setFilter(s)}
                aria-pressed={filter === s}
                disabled={!n && s !== "all"}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1 text-sm transition-colors disabled:cursor-default disabled:opacity-50",
                  filter === s ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted"
                )}
              >
                {s === "all" ? "All" : STATUS_TEXT[s]}
                <span className="font-semibold tabular-nums">{n}</span>
              </button>
            )
          })}
        </div>

        {hasErrors ? (
          <FormNote tone="warning" icon={<TriangleAlert className="mt-0.5 size-4 shrink-0" />}>
            <p>
              {counts.error} row{counts.error === 1 ? " has" : "s have"} a problem, so nothing can be saved yet. Fix {counts.error === 1 ? "it" : "them"} in the
              file and choose it again.
            </p>
          </FormNote>
        ) : (
          <FormNote icon={<CircleCheck className="mt-0.5 size-4 shrink-0" />}>
            <p>
              {toSave
                ? `Every row is fine. Saving adds ${plural(counts.created)} and updates ${plural(counts.updated)}.`
                : `Every row matches what is saved already. There is nothing to change.`}
              {counts.unchanged > 0 && toSave > 0 && ` ${plural(counts.unchanged)} stay as they are.`}
            </p>
            {previewNote?.(result)}
          </FormNote>
        )}

        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th className="w-14 px-3 py-2 font-medium">Row</th>
                <th className="px-3 py-2 font-medium">{noun.one[0].toUpperCase() + noun.one.slice(1)}</th>
                <th className="w-20 px-3 py-2 font-medium">Depot</th>
                <th className="w-24 px-3 py-2 font-medium">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {shown.slice(0, PREVIEW_LIMIT).map((r) => (
                <tr key={r.row} className="align-top">
                  <td className="px-3 py-2 font-mono text-xs text-muted-foreground tabular-nums">{r.row}</td>
                  <td className="min-w-0 px-3 py-2">
                    {r.summary ? (
                      <div className="min-w-0">
                        <code className="font-mono text-xs font-semibold">{r.summary.code || "(no code)"}</code>
                        <span className="ml-2 break-words">{r.summary.name}</span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">Not read from the file</span>
                    )}
                    {r.changes.map((c) => (
                      <p key={c} className="mt-0.5 text-xs text-info">
                        {c}
                      </p>
                    ))}
                    {r.messages.map((m, i) => (
                      <p key={i} className="mt-0.5 text-xs text-danger">
                        {m}
                      </p>
                    ))}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">{r.summary?.depot}</td>
                  <td className="px-3 py-2">
                    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", STATUS_STYLE[r.status])}>
                      {STATUS_TEXT[r.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {shown.length > PREVIEW_LIMIT && (
            <p className="border-t bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              Showing the first {PREVIEW_LIMIT} of {shown.length} rows. All of them are checked.
            </p>
          )}
        </div>
      </div>
      <div className="space-y-3 border-t bg-card px-6 py-4">
        {error && <FormError alert>{error}</FormError>}
        <div className="flex justify-between gap-2">
          <Button type="button" variant="outline" onClick={onBack} disabled={saving}>
            <ArrowLeft className="size-4" /> Choose another file
          </Button>
          <Button type="button" onClick={onSave} disabled={saving || hasErrors || !toSave}>
            {saving ? "Saving..." : hasErrors ? "Fix the errors first" : toSave ? `Save ${toSave} ${toSave === 1 ? noun.one : noun.many}` : "Nothing to save"}
          </Button>
        </div>
      </div>
    </div>
  )
}
