import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { FN_AUTH, FN_RESIZE, PLAN_STANDARD } from '../../mocks/data'
import { renderApp, setupMockServer } from '../../test/utils'

const server = setupMockServer()

const text = (el: Element) => el.textContent?.replace(/\s+/g, ' ').trim() ?? ''

describe('список функций', () => {
  it('показывает функции от новых к старым со ссылками на детализацию и тариф', async () => {
    await renderApp('/functions')
    const table = await screen.findByRole('table')
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows.map(text)).toEqual([
      'auth-hookStandard v35 окт. 2026 г.',
      'send-emailStandard v32 окт. 2026 г.',
      'resize-imageStandard v31 окт. 2026 г.',
    ])
    expect(within(rows[0]!).getByRole('link', { name: 'auth-hook' })).toHaveAttribute(
      'href',
      `/functions/${FN_AUTH}`,
    )
    expect(within(rows[0]!).getByRole('link', { name: 'Standard' })).toHaveAttribute(
      'href',
      `/plans/${PLAN_STANDARD}`,
    )
  })

  it('пустой список ведёт к подключению', async () => {
    server.use(http.get('/v1/functions', () => HttpResponse.json({ items: [], next_cursor: null })))
    await renderApp('/functions')
    expect(await screen.findByText(/Функций пока нет/)).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Подключить функцию' }).length).toBeGreaterThan(0)
  })
})

describe('детализация функции W2', () => {
  it('показывает карточки, график и последние события', async () => {
    await renderApp(`/functions/${FN_RESIZE}`)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'resize-image' }),
    ).toBeInTheDocument()
    expect(screen.getByText('58 мс / 140 мс / 410 мс')).toBeInTheDocument()
    expect(screen.getByText('2,1 % вызовов')).toBeInTheDocument()

    const events = screen.getByRole('region', { name: 'Последние события' })
    const table = await within(events).findByRole('table')
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(50)
    // Стоимость события всегда с 10 знаками
    expect(text(rows[0]!)).toMatch(/0,\d{10} ₽$/)
    expect(within(events).getByRole('button', { name: 'Показать ещё' })).toBeInTheDocument()

    expect(
      within(screen.getByRole('region', { name: 'Вызовы по дням' })).getByRole('table', {
        name: 'Вызовы и стоимость по дням',
      }),
    ).toBeInTheDocument()
  })

  it('отмечает холодный старт', async () => {
    await renderApp(`/functions/${FN_RESIZE}`)
    const events = await screen.findByRole('region', { name: 'Последние события' })
    await within(events).findByRole('table')
    expect(within(events).getAllByText(/^cold \d+$/).length).toBeGreaterThan(0)
  })

  it('ведёт в журнал и на дашборд с фильтром по функции', async () => {
    await renderApp(`/functions/${FN_RESIZE}?month=2026-10`)
    const events = await screen.findByRole('region', { name: 'Последние события' })
    expect(within(events).getByRole('link', { name: 'Дубли и отказы в журнале' })).toHaveAttribute(
      'href',
      `/journal?function=${FN_RESIZE}&month=2026-10`,
    )
    expect(within(events).getByRole('link', { name: 'На дашборде' })).toHaveAttribute(
      'href',
      `/?function=${FN_RESIZE}&month=2026-10`,
    )
  })

  it('за октябрь показывает события из примера контракта', async () => {
    await renderApp(`/functions/${FN_RESIZE}?month=2026-10`)
    const events = await screen.findByRole('region', { name: 'Последние события' })
    const table = await within(events).findByRole('table')
    await waitFor(() => expect(within(table).getAllByRole('row')).toHaveLength(3))
    expect(within(table).getByText('b02c7e10')).toBeInTheDocument()
    expect(within(table).getByText('cold 320')).toBeInTheDocument()
  })

  it('неизвестная функция: понятное сообщение', async () => {
    await renderApp('/functions/00000000-0000-0000-0000-000000000000')
    expect(await screen.findByText(/Такой функции нет/)).toBeInTheDocument()
  })

  it('месяц берётся из адреса', async () => {
    await renderApp(`/functions/${FN_RESIZE}?month=2026-10`)
    expect(await screen.findByRole('combobox', { name: 'Месяц' })).toHaveValue('октябрь 2026')
  })
})
