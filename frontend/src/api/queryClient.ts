import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './client'

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 10_000,
        // Retry once after a network or server failure; a missing record (404) will not appear by retrying.
        retry: (failures, error) =>
          !(error instanceof ApiError && error.status === 404) && failures < 1,
        refetchOnWindowFocus: false,
      },
    },
  })
}
