import { X } from "lucide-react"
import { useId, useState, type ClipboardEvent, type KeyboardEvent } from "react"

import { cn } from "@/lib/utils"

interface TagInputProps {
  value: string[]
  onChange: (values: string[]) => void
  placeholder?: string
  /** Longest value allowed; longer typed or pasted values are refused with a message. */
  maxLength?: number
  maxItems?: number
  invalid?: boolean
  id?: string
  "aria-describedby"?: string
}

// Enter, comma, space and newlines all end a value; a pasted list is split on them.
const SEPARATORS = /[\s,;]+/

/**
 * A box of short codes shown as chips. Type a code and press Enter (or comma /
 * space) to add it; Backspace on an empty box removes the last one. Pasting
 * "ZF2, ZF5 ZF8" adds all three. Duplicates are ignored.
 */
export function TagInput({
  value,
  onChange,
  placeholder,
  maxLength,
  maxItems,
  invalid,
  id,
  "aria-describedby": describedBy,
}: TagInputProps) {
  const [draft, setDraft] = useState("")
  const [notice, setNotice] = useState<string | null>(null)
  const noticeId = useId()
  const full = maxItems !== undefined && value.length >= maxItems

  /** Adds the parts of `text` that are new and fit. Returns the values refused as too long. */
  function add(text: string): string[] {
    const parts = text.split(SEPARATORS).map((p) => p.trim()).filter(Boolean)
    if (!parts.length) return []

    const next = [...value]
    const tooLong: string[] = []
    let overLimit = false
    for (const part of parts) {
      if (maxLength !== undefined && part.length > maxLength) tooLong.push(part)
      else if (next.includes(part)) continue
      else if (maxItems !== undefined && next.length >= maxItems) overLimit = true
      else next.push(part)
    }
    if (next.length !== value.length) onChange(next)

    if (tooLong.length) setNotice(`Too long (max ${maxLength} characters): ${tooLong.join(", ")}`)
    else if (overLimit) setNotice(`You can add at most ${maxItems} values.`)
    else setNotice(null)
    return tooLong
  }

  function commitDraft() {
    // Too-long values stay in the box so they can be fixed instead of retyped.
    setDraft(add(draft).join(" "))
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === "," || e.key === " " || e.key === "Tab") {
      // Tab with an empty box moves focus as usual.
      if (e.key === "Tab" && !draft.trim()) return
      e.preventDefault()
      commitDraft()
    } else if (e.key === "Backspace" && !draft && value.length) {
      onChange(value.slice(0, -1))
    }
  }

  function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData("text")
    if (!SEPARATORS.test(text)) return // one value: let the browser paste it normally
    e.preventDefault()
    setDraft(add(`${draft} ${text}`).join(" "))
  }

  function remove(item: string) {
    onChange(value.filter((v) => v !== item))
    setNotice(null)
  }

  return (
    <div>
      <div
        className={cn(
          "flex min-h-9 w-full flex-wrap items-center gap-1.5 rounded-md border border-input bg-card px-2 py-1.5 shadow-xs transition-[color,box-shadow] dark:bg-input/30",
          "focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
          invalid && "border-destructive ring-destructive/20 dark:ring-destructive/40"
        )}
      >
        {value.map((item) => (
          <span
            key={item}
            className="inline-flex items-center gap-1 rounded bg-secondary py-0.5 pr-1 pl-2 font-mono text-xs font-medium text-secondary-foreground"
          >
            {item}
            <button
              type="button"
              onClick={() => remove(item)}
              className="cursor-pointer rounded-sm p-0.5 text-muted-foreground outline-none hover:bg-secondary-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              aria-label={`Remove ${item}`}
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value)
            if (notice) setNotice(null)
          }}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onBlur={() => draft.trim() && commitDraft()}
          placeholder={full ? "" : value.length ? "Add more..." : placeholder}
          disabled={full}
          aria-invalid={invalid || undefined}
          aria-describedby={[describedBy, notice ? noticeId : undefined].filter(Boolean).join(" ") || undefined}
          className="h-6 min-w-24 flex-1 bg-transparent px-1 font-mono text-sm outline-none placeholder:font-sans placeholder:text-muted-foreground disabled:cursor-not-allowed"
        />
      </div>
      {notice && (
        <p id={noticeId} className="mt-1 text-xs text-warning" role="status">
          {notice}
        </p>
      )}
    </div>
  )
}
