import { useSearchParams } from "react-router"

export type FilterChanges = Record<string, string | number | undefined>

/**
 * List filters kept in the URL (?search=...&page=2), so a filtered list can be
 * shared or refreshed, and the back button undoes a filter.
 */
export function useUrlFilters() {
  const [searchParams, setSearchParams] = useSearchParams()

  /** One filter as text; "" when it is not in the URL. */
  const read = (key: string) => searchParams.get(key) ?? ""

  /** A whole number above 0, or undefined. */
  const readId = (key: string) => {
    const value = Number.parseInt(read(key), 10)
    return value > 0 ? value : undefined
  }

  /** A "YYYY-MM-DD" day, or undefined when the URL holds something else. */
  const readDate = (key: string) => (/^\d{4}-\d{2}-\d{2}$/.test(read(key)) ? read(key) : undefined)

  /** Current page, at least 1. */
  const readPage = () => Math.max(1, Number.parseInt(read("page"), 10) || 1)

  /** Page size from the URL when it is one of the offered sizes, else the default. */
  const readPageSize = (sizes: readonly number[], fallback: number) => {
    const size = Number(read("page_size"))
    return sizes.includes(size) ? size : fallback
  }

  /** Change some filters. Any change except paging goes back to page 1. Empty values are removed. */
  function update(changes: FilterChanges) {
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

  /** Clear every filter, keeping only `keep` (e.g. the open tab). */
  function reset(keep: Record<string, string> = {}) {
    setSearchParams(keep, { replace: true })
  }

  return { read, readId, readDate, readPage, readPageSize, update, reset }
}
