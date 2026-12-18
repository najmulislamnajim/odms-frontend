import { useEffect } from "react"

import { useResolvedTheme } from "./use-resolved-theme"

/** Puts the "dark" class on <html> so the whole app switches palette. Renders nothing. */
export function ThemeSync() {
  const resolved = useResolvedTheme()

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle("dark", resolved === "dark")
    root.style.colorScheme = resolved
  }, [resolved])

  return null
}
