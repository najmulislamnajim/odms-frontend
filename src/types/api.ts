/** Page info sent with every list response (app/core/response.py Pagination). */
export interface Pagination {
  page: number
  page_size: number
  total: number
}

/** Every backend response uses this envelope (app/core/response.py). */
export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T | null
  pagination?: Pagination | null
}

/** One page of a list endpoint: the rows plus the page info. */
export interface Page<T> {
  items: T[]
  pagination: Pagination
}
