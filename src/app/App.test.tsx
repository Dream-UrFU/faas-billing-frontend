import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderApp, setupMockServer } from '../test/utils'

setupMockServer()

describe('приложение', () => {
  it('открывает дашборд по умолчанию', async () => {
    await renderApp('/')
    expect(await screen.findByRole('heading', { level: 1, name: 'Дашборд' })).toBeInTheDocument()
    expect(await screen.findByText('1 284 500')).toBeInTheDocument()
  })

  it('переходит между разделами и отмечает текущий', async () => {
    const { router } = await renderApp('/')
    const nav = (await screen.findAllByRole('navigation', { name: 'Разделы' }))[0]!
    await userEvent.click(within(nav).getByRole('link', { name: 'Тарифы' }))

    // Экран тарифов грузится лениво: ждём заголовок
    expect(await screen.findByRole('heading', { level: 1, name: 'Тарифы' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/plans')
    expect(within(nav).getByRole('link', { name: 'Тарифы' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('после перехода переводит фокус на заголовок нового экрана', async () => {
    await renderApp('/')
    const nav = (await screen.findAllByRole('navigation', { name: 'Разделы' }))[0]!
    await userEvent.click(within(nav).getByRole('link', { name: 'Журнал' }))
    const heading = await screen.findByRole('heading', { level: 1, name: 'Журнал' })
    await waitFor(() => expect(heading).toHaveFocus())
  })

  it('первой по Tab идёт ссылка в обход шапки', async () => {
    await renderApp('/')
    await userEvent.tab()
    const skip = screen.getByRole('link', { name: 'Перейти к содержимому' })
    expect(skip).toHaveFocus()
    expect(skip).toHaveAttribute('href', '#main')
    expect(document.getElementById('main')).toBeInTheDocument()
  })

  it('показывает 404 на неизвестном адресе', async () => {
    await renderApp('/nope')
    expect(screen.getByRole('heading', { name: 'Страница не найдена' })).toBeInTheDocument()
  })
})
