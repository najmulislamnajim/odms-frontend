import { useSearchParams } from "react-router"

import { daysBetween, dhakaToday } from "@/lib/dhaka-time"

import { DEFAULT_PAGE_SIZE, MAX_RANGE_DAYS, PAGE_SIZES } from "./constants"

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** URL keys that are not filters, so they don't make the Reset button show. */
const KEEP_ON_RESET = new Set(["tab", "page", "page_size"])

type Change = Record<string, string | number | undefined>

/**
 * Filters of a sync list tab, kept in the URL (?date_from=...&page=2).
 * The URL is the single source of truth, so a filtered list can be bookmarked or
 * shared, the browser back button undoes a filter, and a refresh keeps it.
 * Missing dates mean today in Bangladesh.
 */
export function useListParams<K extends string>(extraKeys: readonly K[]) {
  const [searchParams, setSearchParams] = useSearchParams()
  const today = dhakaToday()

  const readDate = (key: string) => {
    const value = searchParams.get(key)
    return value && ISO_DATE.test(value) ? value : today
  }
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "", 10) || 1)
  const sizeParam = Number(searchParams.get("page_size"))
  const pageSize = (PAGE_SIZES as readonly number[]).includes(sizeParam) ? sizeParam : DEFAULT_PAGE_SIZE

  const dateFrom = readDate("date_from")
  const dateTo = readDate("date_to")
  const extras = Object.fromEntries(extraKeys.map((key) => [key, searchParams.get(key) ?? ""])) as Record<K, string>

  // Checked here so a bad range shows a clear message instead of a server error.
  let rangeError: string | null = null
  if (dateFrom > dateTo) rangeError = "The start date must be on or before the end date."
  else if (daysBetween(dateFrom, dateTo) > MAX_RANGE_DAYS) rangeError = `Pick at most ${MAX_RANGE_DAYS} days.`

  /** Change some filters. Any change except paging goes back to page 1. Empty values are removed. */
  function update(changes: Change) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [key, value] of Object.entries(changes)) {
          if (value === undefined || value === "") next.delete(key)
          else next.set(key, String(value))
        }
        if (!("page" in changes)) next.delete("page")
        return next
      },
      { replace: true }
    )
  }

  /** Back to the defaults: today, page 1, no filters. The open tab stays. */
  function reset() {
    const tab = searchParams.get("tab")
    setSearchParams(tab ? { tab } : {}, { replace: true })
  }

  const isFiltered = [...searchParams.keys()].some((key) => !KEEP_ON_RESET.has(key))

  return { dateFrom, dateTo, page, pageSize, extras, rangeError, isFiltered, update, reset }
}

/** "true" / "false" from a select -> boolean, anything else -> no filter. */
export function parseBoolParam(value: string): boolean | undefined {
  if (value === "true") return true
  if (value === "false") return false
  return undefined
}
