import { Building2, ImagePlus, RotateCcw, Trash2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { IMAGE_MAX_BYTES, IMAGE_TYPES, shrinkImage } from "@/lib/image"

/** What saving the form does to the photo. */
export type ImageChange = { kind: "keep" } | { kind: "new"; blob: Blob; previewUrl: string } | { kind: "remove" }

/**
 * The depot photo in the form: shows the current or newly chosen photo, with choose / change,
 * remove and undo. Nothing is uploaded until the form is saved.
 */
export function DepotImageField({
  currentUrl,
  value,
  onChange,
  disabled,
}: {
  currentUrl: string | null
  value: ImageChange
  onChange: (next: ImageChange) => void
  disabled?: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // A chosen photo is shown from memory; its URL is freed once it is replaced or the form closes.
  const previewUrl = value.kind === "new" ? value.previewUrl : null
  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  async function pick(file: File) {
    setError(null)
    if (!IMAGE_TYPES.includes(file.type)) {
      setError("Choose a JPG, PNG or WebP photo.")
      return
    }
    setBusy(true)
    try {
      const blob = await shrinkImage(file)
      if (blob.size > IMAGE_MAX_BYTES) setError("This photo is too large even after shrinking. Choose a smaller one.")
      else onChange({ kind: "new", blob, previewUrl: URL.createObjectURL(blob) })
    } catch {
      setError("Could not read this photo. Try another file.")
    } finally {
      setBusy(false)
    }
  }

  const shown = value.kind === "new" ? previewUrl : value.kind === "remove" ? null : currentUrl
  const changed = value.kind !== "keep"

  return (
    <div className="flex flex-wrap items-start gap-4">
      <div className="flex size-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-muted">
        {shown ? <img src={shown} alt="Depot photo" className="size-full object-cover" /> : <Building2 className="size-8 text-muted-foreground" />}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <input
          ref={inputRef}
          type="file"
          accept={IMAGE_TYPES.join(",")}
          className="sr-only"
          aria-label="Depot photo"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void pick(file)
            e.target.value = ""
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={disabled || busy}>
            <ImagePlus className="size-4" /> {busy ? "Reading..." : shown ? "Change photo" : "Choose photo"}
          </Button>
          {shown && (
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange(currentUrl ? { kind: "remove" } : { kind: "keep" })} disabled={disabled || busy}>
              <Trash2 className="size-4" /> Remove
            </Button>
          )}
          {changed && (
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ kind: "keep" })} disabled={disabled || busy}>
              <RotateCcw className="size-4" /> Undo
            </Button>
          )}
        </div>
        {error ? (
          <p className="text-xs text-danger" role="alert">
            {error}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            {value.kind === "new"
              ? "The new photo is saved with the depot."
              : value.kind === "remove"
                ? "The photo is removed when you save."
                : "JPG, PNG or WebP. Large photos are made smaller before upload."}
          </p>
        )}
      </div>
    </div>
  )
}
