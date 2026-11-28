import { MantineProvider } from '@mantine/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { handlers } from '../mocks/handlers'
import { routes } from './router'
import { theme } from './theme'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

function renderApp(path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <MantineProvider theme={theme}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </MantineProvider>,
  )
  return router
}

/*
 * Intl ставит неразрывные пробелы, а Testing Library при сравнении
 * сводит любые пробелы текста к обычному, поэтому в ожиданиях обычные пробелы.
 */
describe('приложение', () => {
  it('показывает сводку дашборда из API', async () => {
    renderApp('/')
    expect(screen.getByRole('heading', { level: 1, name: 'Дашборд' })).toBeInTheDocument()
    expect(await screen.findByText('1 284 500')).toBeInTheDocument()
    expect(screen.getByText('2,26 ₽')).toBeInTheDocument()
    expect(screen.getByText('точно: 2,2572 ₽')).toBeInTheDocument()
  })

  it('показывает ошибку API и даёт повторить запрос', async () => {
    server.use(
      http.get('/v1/usage/summary', () =>
        HttpResponse.json(
          { error: { code: 'internal', message: 'База недоступна' } },
          { status: 503 },
        ),
      ),
    )
    renderApp('/')
    expect(await screen.findByText('База недоступна', {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument()
  })

  it('переходит между разделами и отмечает текущий', async () => {
    const router = renderApp('/')
    const nav = screen.getAllByRole('navigation', { name: 'Разделы' })[0]!
    await userEvent.click(within(nav).getByRole('link', { name: 'Тарифы' }))

    expect(router.state.location.pathname).toBe('/plans')
    expect(screen.getByRole('heading', { level: 1, name: 'Тарифы' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Тарифы' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('показывает 404 на неизвестном адресе', () => {
    renderApp('/nope')
    expect(screen.getByRole('heading', { name: 'Страница не найдена' })).toBeInTheDocument()
  })
})
