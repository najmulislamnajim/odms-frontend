import { create } from "zustand"
import { persist } from "zustand/middleware"

interface UiState {
  /** Desktop sidebar shows icons only. Remembered between visits. */
  sidebarCollapsed: boolean
  toggleSidebar: () => void
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
    }),
    { name: "odms-ui" }
  )
)
