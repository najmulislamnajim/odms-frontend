import { QueryClient } from "@tanstack/react-query"

import { getErrorStatus } from "@/lib/api-client"

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // Retrying a 4xx (forbidden, not found) never helps; retry network/5xx once.
      retry: (failureCount, error) => {
        const status = getErrorStatus(error)
        if (status && status < 500) return false
        return failureCount < 1
      },
    },
  },
})
