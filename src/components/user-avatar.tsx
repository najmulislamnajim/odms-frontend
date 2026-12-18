import { cn } from "@/lib/utils"

/** First letters of the first two words: "Najmul Islam" -> "NI". */
function initials(name?: string | null) {
  if (!name) return "?"
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("")
}

/** Round avatar with the user's initials (there are no profile photos yet). */
export function UserAvatar({ name, className }: { name?: string | null; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground",
        className
      )}
    >
      {initials(name)}
    </span>
  )
}
