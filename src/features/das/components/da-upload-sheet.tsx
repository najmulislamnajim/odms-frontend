import { KeyRound } from "lucide-react"
import { useState } from "react"

import { BulkUploadSheet } from "@/components/common/bulk-upload-sheet"
import { FormField } from "@/components/common/form-parts"
import { PasswordField } from "@/features/users/components/password-field"
import { passwordSchema } from "@/features/users/schemas"

import { downloadDaTemplate, readDaFile } from "../excel"
import { useDaDepotOptions, useImportDas } from "../hooks"

const COLUMNS = [
  {
    name: "DA code",
    required: true,
    note: "Digits only. A new code adds a DA; an existing code updates them.",
  },
  { name: "Name", required: true },
  { name: "Mobile", required: true },
  { name: "User type", note: "Left empty: a DA keeps what they have." },
  { name: "Designation", note: "Left empty: a DA keeps what they have." },
  {
    name: "Depot code",
    required: true,
    note: "An active depot of yours. A different depot moves the DA.",
  },
  {
    name: "Status",
    note: "Active or Removed. Leave it empty to keep the current status.",
  },
]

const FIELD_LABELS: Record<string, string> = {
  da_code: "DA code",
  da_name: "Name",
  mobile_no: "Mobile",
  user_type: "User type",
  designation: "Designation",
  depot_code: "Depot",
  active: "Status",
}

/** Add and update many DAs at once from an Excel file, with one first password for the new ones. */
export function DaUploadSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const depots = useDaDepotOptions()
  const runImport = useImportDas()
  const [password, setPassword] = useState("")
  const passwordCheck = password ? passwordSchema.safeParse(password) : null
  const passwordError = passwordCheck && !passwordCheck.success ? passwordCheck.error.issues[0]?.message : undefined

  return (
    <BulkUploadSheet
      open={open}
      onOpenChange={(next) => {
        if (!next) setPassword("") // the next upload starts without a password
        onOpenChange(next)
      }}
      noun={{ one: "DA", many: "DAs" }}
      columns={COLUMNS}
      fieldLabels={FIELD_LABELS}
      patternHelp={{ da_code: "Use digits only, not starting with 0", mobile_no: "Use 6 to 15 digits; a + is allowed at the start" }}
      downloadTemplate={() => downloadDaTemplate(depots.data ?? [])}
      readFile={readDaFile}
      runImport={(rows, dryRun) => runImport(rows, dryRun, password || undefined)}
      summarize={(r) => ({
        code: r.da_code,
        name: r.da_name,
        depot: r.depot_code,
      })}
      blocked={passwordError ? "Fix the first password above, or clear it, before choosing a file." : null}
      options={
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <KeyRound className="size-4 text-muted-foreground" /> First password for new DAs
          </h3>
          <FormField
            id="da-upload-password"
            label="Password (optional)"
            error={passwordError}
            help="Every new DA in the file gets this password and must change it at first sign-in. Leave it empty to add them with no password: set one later from each DA's menu. Existing DAs keep their password."
          >
            <PasswordField id="da-upload-password" value={password} onChange={setPassword} invalid={!!passwordError} />
          </FormField>
        </section>
      }
      previewNote={(result) =>
        result.created > 0 ? (
          <p className="mt-1">
            {result.created === 1 ? "The new DA" : `The ${result.created} new DAs`}{" "}
            {password
              ? `${result.created === 1 ? "gets" : "get"} the first password you typed and must change it at first sign-in.`
              : `${result.created === 1 ? "gets" : "get"} no password and cannot sign in until you set one.`}
          </p>
        ) : null
      }
    />
  )
}
