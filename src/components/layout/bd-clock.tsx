import { Clock } from "lucide-react"
import { useEffect, useState } from "react"

// Always Bangladesh time, whatever the computer's own time zone is.
const TIME_ZONE = "Asia/Dhaka"

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  weekday: "long",
  day: "2-digit",
  month: "short",
  year: "numeric",
})

const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
})

/** "Saturday, 19 Dec 2026 · 1:20:05 AM", ticking every second. Only this component re-renders. */
export function BdClock() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <div
      className="hidden items-center gap-2.5 rounded-lg border bg-background px-3 py-1.5 md:flex"
      title="Bangladesh time (GMT+6)"
    >
      <Clock className="size-4 text-muted-foreground" />
      <span className="text-xs text-muted-foreground">{dateFormat.format(now)}</span>
      <span className="size-1 rounded-full bg-input" />
      <time className="min-w-[78px] text-sm font-semibold tabular-nums" dateTime={now.toISOString()}>
        {timeFormat.format(now)}
      </time>
    </div>
  )
}
