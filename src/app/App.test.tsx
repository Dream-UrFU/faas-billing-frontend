import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderApp, setupMockServer } from '../test/utils'

setupMockServer()

describe('приложение', () => {
  it('открывает дашборд по умолчанию', async () => {
    renderApp('/')
    expect(screen.getByRole('heading', { level: 1, name: 'Дашборд' })).toBeInTheDocument()
    expect(await screen.findByText('1 284 500')).toBeInTheDocument()
  })

  it('переходит между разделами и отмечает текущий', async () => {
    const { router } = renderApp('/')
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
