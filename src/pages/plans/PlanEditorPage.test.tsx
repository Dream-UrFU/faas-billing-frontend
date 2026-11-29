import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { PLAN_STANDARD } from '../../mocks/data'
import { renderApp, setupMockServer } from '../../test/utils'

const server = setupMockServer()

async function openEditor() {
  const user = userEvent.setup()
  await renderApp(`/plans/${PLAN_STANDARD}`)
  const callRate = await screen.findByRole('textbox', { name: /Плата за вызов/ })
  await waitFor(() => expect(callRate).toHaveValue('0.0000002'))
  return user
}

describe('редактор тарифа W3', () => {
  it('открывается со ставками действующей версии и историей', async () => {
    await openEditor()
    expect(screen.getByRole('heading', { level: 1, name: 'Тариф Standard' })).toBeInTheDocument()
    const form = screen.getByRole('region', { name: 'Новая версия' })
    expect(within(form).getByRole('textbox', { name: /^Память/ })).toHaveValue('0.0000166')
    expect(screen.getByRole('radio', { name: /Как обычное время/ })).toBeChecked()

    const history = screen.getByRole('region', { name: 'История версий' })
    const rows = within(history).getAllByRole('row').slice(1)
    expect(rows.map((r) => r.textContent)).toEqual([
      expect.stringMatching(/^v3действует/),
      expect.stringMatching(/^v2в архиве/),
      expect.stringMatching(/^v1в архиве/),
    ])
  })

  it('калькулятор считает на бэкенде по ставкам из формы', async () => {
    await openEditor()
    const calc = screen.getByRole('region', { name: 'Калькулятор' })
    // Пример контракта: 1 000 000 вызовов × 100 мс × 256 МБ × 0,25 vCPU
    expect(await within(calc).findByText('1,165 ₽', {}, { timeout: 3000 })).toBeInTheDocument()
  })

  it('подсказывает, что было в действующей версии, и не пускает неверную ставку', async () => {
    const user = await openEditor()
    const callRate = screen.getByRole('textbox', { name: /Плата за вызов/ })
    await user.clear(callRate)
    await user.type(callRate, '0,0000003')
    expect(screen.getByText('в v3: 0.0000002')).toBeInTheDocument()
    expect(screen.getByText('Изменено полей: 1')).toBeInTheDocument()

    await user.clear(callRate)
    await user.type(callRate, '-1')
    await user.click(screen.getByRole('button', { name: 'Сохранить как новую версию' }))
    expect(screen.getByText('Ставка не может быть отрицательной')).toBeInTheDocument()
  })

  it('сохраняет новую версию: она запланирована и видна в истории', async () => {
    const user = await openEditor()
    await user.click(screen.getByRole('radio', { name: /Не тарифицировать/ }))
    await user.click(screen.getByRole('button', { name: 'Сохранить как новую версию' }))

    expect(await screen.findByText('Версия v4 создана')).toBeInTheDocument()
    expect(await screen.findByText('Запланирована версия v4')).toBeInTheDocument()
    const history = screen.getByRole('region', { name: 'История версий' })
    expect(await within(history).findByText('запланирована')).toBeInTheDocument()
  })

  it('показывает ошибку бэкенда про дату у выбора начала', async () => {
    server.use(
      http.post('/v1/plans/:id/versions', () =>
        HttpResponse.json(
          {
            error: {
              code: 'validation_error',
              message: 'valid_from должен быть позже всех версий плана',
              field: 'valid_from',
              details: [
                { field: 'valid_from', message: 'valid_from должен быть позже всех версий плана' },
              ],
            },
          },
          { status: 422 },
        ),
      ),
    )
    const user = await openEditor()
    await user.click(screen.getByRole('button', { name: 'Сохранить как новую версию' }))
    expect(
      await screen.findByText('valid_from должен быть позже всех версий плана'),
    ).toBeInTheDocument()
  })

  it('неизвестный тариф: понятное сообщение и путь назад', async () => {
    await renderApp('/plans/00000000-0000-0000-0000-000000000000')
    expect(await screen.findByText(/Такого тарифа нет/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Вернуться к списку тарифов' })).toHaveAttribute(
      'href',
      '/plans',
    )
  })
})

describe('новый тариф', () => {
  it('создаёт тариф и открывает его редактор', async () => {
    const user = userEvent.setup()
    const { router } = await renderApp('/plans/new')
    await user.type(screen.getByRole('textbox', { name: /Название тарифа/ }), 'Economy')
    await user.type(screen.getByRole('textbox', { name: /Плата за вызов/ }), '0.0000001')
    const form = screen.getByRole('region', { name: 'Первая версия' })
    await user.type(within(form).getByRole('textbox', { name: /^Память/ }), '0.00001')
    await user.type(within(form).getByRole('textbox', { name: /^CPU/ }), '0.00001')
    await user.click(screen.getByRole('button', { name: 'Создать тариф' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Тариф Economy' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toMatch(/^\/plans\/[0-9a-f-]{36}$/)
  })

  it('не создаёт тариф без названия и ставок', async () => {
    const user = userEvent.setup()
    await renderApp('/plans/new')
    await user.click(screen.getByRole('button', { name: 'Создать тариф' }))
    expect(screen.getByText('Введите название тарифа')).toBeInTheDocument()
    expect(screen.getAllByText('Укажите ставку, можно 0')).toHaveLength(3)
  })
})
