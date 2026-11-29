import { MantineProvider } from '@mantine/core'
import { Notifications } from '@mantine/notifications'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterAll, afterEach, beforeAll, expect } from 'vitest'
import { routes } from '../app/router'
import { cssVariablesResolver, theme } from '../app/theme'
import { handlers } from '../mocks/handlers'

/*
 * Intl ставит неразрывные пробелы, а Testing Library при сравнении
 * сводит любые пробелы текста к обычному, поэтому в ожиданиях пишем обычные пробелы.
 */

/** MSW-сервер с моками контракта на время файла тестов. */
export function setupMockServer() {
  const server = setupServer(...handlers)
  beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
  afterEach(() => server.resetHandlers())
  afterAll(() => server.close())
  return server
}

/**
 * Всё приложение с маршрутами на нужном адресе. Экраны грузятся лениво,
 * поэтому ждём, пока роутер загрузит экран первого адреса.
 */
export async function renderApp(path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, refetchInterval: false } },
  })
  const view = render(
    <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver}>
      <Notifications />
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </MantineProvider>,
  )
  await waitFor(() => expect(router.state.initialized).toBe(true))
  // Роутер мог уже загрузить чанк, но React ещё не отрисовал экран.
  // Заголовок первого уровня есть на каждом экране, ждём его.
  await screen.findByRole('heading', { level: 1 })
  return { router, ...view }
}
