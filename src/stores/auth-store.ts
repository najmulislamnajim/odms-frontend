import { create } from "zustand"
import { persist } from "zustand/middleware"

import type { PanelUser } from "@/features/auth/types"

interface AuthState {
  accessToken: string | null
  refreshToken: string | null
  /** True while the backend wants a new password before anything else. */
  mustReset: boolean
  user: PanelUser | null
  setSession: (tokens: { accessToken: string; refreshToken: string; mustReset: boolean }) => void
  setAccessToken: (accessToken: string) => void
  setUser: (user: PanelUser) => void
  clear: () => void
}

/**
 * Login session only. Server data (lists, reports) lives in React Query, not here.
 * Saved to localStorage so a page reload keeps the user signed in.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      mustReset: false,
      user: null,
      setSession: ({ accessToken, refreshToken, mustReset }) =>
        set({ accessToken, refreshToken, mustReset }),
      setAccessToken: (accessToken) => set({ accessToken }),
      setUser: (user) => set({ user }),
      clear: () => set({ accessToken: null, refreshToken: null, mustReset: false, user: null }),
    }),
    { name: "odms-auth" }
  )
)
