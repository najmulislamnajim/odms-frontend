import { create } from "zustand"
import { persist } from "zustand/middleware"

/** "system" follows the computer's light/dark setting. */
export type Theme = "light" | "dark" | "system"

interface UiState {
  /** Desktop sidebar shows icons only. Remembered between visits. */
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  /** Colour theme. Remembered between visits; index.html reads it before the first paint. */
  theme: Theme
  setTheme: (theme: Theme) => void
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      theme: "system",
      setTheme: (theme) => set({ theme }),
    }),
    { name: "odms-ui" }
  )
)
