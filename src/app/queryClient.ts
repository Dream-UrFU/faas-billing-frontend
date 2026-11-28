import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '../shared/api/client'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      // Ошибки клиента (4xx) повтором не лечатся, сетевые и 5xx — пробуем ещё два раза.
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.status < 500) && failureCount < 2,
    },
    mutations: { retry: false },
  },
})
