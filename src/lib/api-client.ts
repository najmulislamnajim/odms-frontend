import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios"

import { useAuthStore } from "@/stores/auth-store"
import type { ApiResponse } from "@/types/api"

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api/v1"

/** The one axios instance the app uses. It adds the token and refreshes it on 401. */
export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
})

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Auth endpoints answer 401 for a wrong password; those must not trigger a refresh.
const NO_REFRESH = ["/panel/auth/login", "/panel/auth/refresh", "/panel/auth/logout"]

// When many requests get 401 at once, they all wait for one refresh call.
let refreshing: Promise<string> | null = null

async function refreshAccessToken(): Promise<string> {
  const { refreshToken, setAccessToken } = useAuthStore.getState()
  if (!refreshToken) throw new Error("No refresh token")
  // Plain axios, not `api`, so this call never loops back into the interceptor.
  const res = await axios.post<ApiResponse<{ access_token: string }>>(
    `${API_BASE_URL}/panel/auth/refresh`,
    { refresh_token: refreshToken }
  )
  const token = res.data.data?.access_token
  if (!token) throw new Error("Refresh returned no token")
  setAccessToken(token)
  return token
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined
    const isAuthCall = NO_REFRESH.some((path) => original?.url?.includes(path))

    if (error.response?.status !== 401 || !original || original._retried || isAuthCall) {
      throw error
    }

    original._retried = true
    try {
      refreshing ??= refreshAccessToken().finally(() => {
        refreshing = null
      })
      const token = await refreshing
      original.headers.Authorization = `Bearer ${token}`
      return api(original)
    } catch {
      // Refresh token expired or revoked (e.g. logged in on another device): sign out.
      useAuthStore.getState().clear()
      throw error
    }
  }
)

/** Turn any error into the message the backend sent, or a readable fallback. */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
    if (!error.response) return "Cannot reach the server. Check your connection."
    return error.response.data?.message || `Request failed (${error.response.status}).`
  }
  return error instanceof Error ? error.message : "Something went wrong."
}

/** HTTP status of an axios error, if any. */
export function getErrorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined
}
