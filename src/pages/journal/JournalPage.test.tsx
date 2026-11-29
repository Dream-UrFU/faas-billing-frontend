import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderApp, setupMockServer } from '../../test/utils'

setupMockServer()

/** Строки таблицы без заголовка, текст с обычными пробелами. */
function bodyRows() {
  const table = screen.getByRole('table')
  return within(table)
    .getAllByRole('row')
    .slice(1)
    .map((r) => r.textContent?.replace(/\s+/g, ' ') ?? '')
}

describe('журнал W6', () => {
  it('показывает события за 24 часа со статусами и причинами', async () => {
    await renderApp('/journal')
    await screen.findByRole('table')
    const rows = bodyRows()
    expect(rows.length).toBeGreaterThan(10)
    expect(rows.some((r) => /принято.*учтено в счёте/.test(r))).toBe(true)
    expect(rows.some((r) => r.includes('конфликт'))).toBe(true)
  })

  it('фильтрует по статусу и запоминает фильтр в адресе', async () => {
    const user = userEvent.setup()
    const { router } = await renderApp('/journal?range=7d')
    await screen.findByRole('table')
    await user.click(screen.getByRole('radio', { name: 'Отклонено' }))

    await waitFor(() => expect(bodyRows().every((r) => r.includes('отклонено'))).toBe(true))
    expect(router.state.location.search).toBe('?range=7d&status=rejected')
  })

  it('по клику на invocation_id показывает принятое событие и его повтор', async () => {
    const user = userEvent.setup()
    await renderApp('/journal')
    await screen.findByRole('table')
    // Конфликт — повтор вызова с другими данными; рядом его исходное событие
    const conflictRow = screen.getAllByText('конфликт')[0]!.closest('tr')!
    const idButton = within(conflictRow).getByRole('button', { name: /показать все события/ })
    await user.click(idButton)

    await waitFor(() => expect(bodyRows()).toHaveLength(2))
    const [duplicate, accepted] = bodyRows()
    expect(duplicate).toMatch(/конфликт/)
    expect(accepted).toMatch(/принято.*учтено в счёте/)
    expect(screen.getByRole('textbox', { name: 'invocation_id' })).toHaveValue(idButton.textContent)
  })

  it('открывает месяц по ссылке из аудита счёта', async () => {
    await renderApp('/journal?month=2026-10')
    await screen.findByRole('table')
    expect(screen.getByRole('combobox', { name: 'Период' })).toHaveValue('октябрь 2026')
    expect(bodyRows()).toHaveLength(4)
  })

  it('догружает следующую страницу', async () => {
    const user = userEvent.setup()
    await renderApp('/journal?range=30d')
    await screen.findByRole('table')
    expect(bodyRows()).toHaveLength(50)
    await user.click(screen.getByRole('button', { name: 'Показать ещё' }))
    await waitFor(() => expect(bodyRows()).toHaveLength(100))
  })

  it('показывает историю изменений тарифов', async () => {
    const user = userEvent.setup()
    await renderApp('/journal')
    await user.click(screen.getByRole('tab', { name: 'Изменения тарифов' }))
    await screen.findByRole('table')
    expect(bodyRows()).toEqual([
      expect.stringContaining('ops-annaНовая версия тарифа Standard: v2 → v3'),
      expect.stringContaining('seedНовая версия тарифа Standard: v1 → v2'),
      expect.stringContaining('seedСоздан тариф Standard, версия v1'),
    ])
  })
})
