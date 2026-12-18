import { api, unwrap } from "@/lib/api-client"
import type { ApiResponse } from "@/types/api"

import type { LoginResponse, PanelUser } from "./types"

// Raw HTTP calls for panel auth. Components use the hooks in hooks.ts, not these.

export async function login(body: { username: string; password: string; force?: boolean }) {
  const res = await api.post<ApiResponse<LoginResponse>>("/panel/auth/login", body)
  return unwrap<LoginResponse>(res.data)
}

export async function getMe() {
  const res = await api.get<ApiResponse<PanelUser>>("/panel/auth/me")
  return unwrap<PanelUser>(res.data)
}

export async function logout(refreshToken: string) {
  await api.post("/panel/auth/logout", { refresh_token: refreshToken })
}

export async function changePassword(body: { old_password: string; new_password: string }) {
  await api.post("/panel/auth/change-password", body)
}
