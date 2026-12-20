import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios"

import { useAuthStore } from "@/stores/auth-store"
import type { ApiResponse, Page } from "@/types/api"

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
  const token = unwrap<{ access_token: string }>(res.data).access_token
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

/** Thrown when the server answers, but not with the ApiResponse envelope we expect. */
export class UnexpectedResponseError extends Error {
  constructor() {
    super("The server sent an unexpected response. Please try again later.")
    this.name = "UnexpectedResponseError"
  }
}

/**
 * Take `data` out of an ApiResponse. If the reply is not our envelope (for example
 * an HTML page because /api is not routed to the backend), fail with a clear error
 * instead of crashing later on `undefined`.
 */
export function unwrap<T>(body: unknown): T {
  const envelope = body as ApiResponse<T> | null
  if (!envelope || typeof envelope !== "object" || envelope.data === null || envelope.data === undefined) {
    console.error("Unexpected API response:", body)
    throw new UnexpectedResponseError()
  }
  return envelope.data
}

/**
 * Take a list and its page info out of an ApiResponse. Same safety check as unwrap():
 * a reply without a list or without pagination is treated as unexpected.
 */
export function unwrapPage<T>(body: unknown): Page<T> {
  const envelope = body as ApiResponse<T[]> | null
  if (!envelope || typeof envelope !== "object" || !Array.isArray(envelope.data) || !envelope.pagination) {
    console.error("Unexpected API list response:", body)
    throw new UnexpectedResponseError()
  }
  return { items: envelope.data, pagination: envelope.pagination }
}

/**
 * Turn any error into a message that is safe to show to the user: the backend's own
 * message, or a plain fallback. Programming errors are logged, never shown.
 */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
    if (!error.response) return "Cannot reach the server. Check your connection."
    const message = error.response.data?.message
    if (typeof message === "string" && message) return message
    if (error.response.status >= 500) return "The server had a problem. Please try again later."
    return `Request failed (${error.response.status}).`
  }
  if (error instanceof UnexpectedResponseError) return error.message
  console.error(error)
  return "Something went wrong. Please try again."
}

/** HTTP status of an axios error, if any. */
export function getErrorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined
}
