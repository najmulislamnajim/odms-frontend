import { useSyncExternalStore } from "react"

import { useUiStore } from "@/stores/ui-store"

const darkQuery = "(prefers-color-scheme: dark)"

function subscribe(onChange: () => void) {
  const media = window.matchMedia(darkQuery)
  media.addEventListener("change", onChange)
  return () => media.removeEventListener("change", onChange)
}

function systemPrefersDark() {
  return window.matchMedia(darkQuery).matches
}

/** The theme actually shown: the user's choice, or the computer's setting when "system". */
export function useResolvedTheme(): "light" | "dark" {
  const theme = useUiStore((s) => s.theme)
  const systemDark = useSyncExternalStore(subscribe, systemPrefersDark)
  if (theme === "system") return systemDark ? "dark" : "light"
  return theme
}
