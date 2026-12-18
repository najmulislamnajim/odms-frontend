/** Every backend response uses this envelope (app/core/response.py). */
export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T | null
  pagination?: Record<string, unknown> | null
}
