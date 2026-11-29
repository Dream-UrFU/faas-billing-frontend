import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { FunctionEvent } from '../../shared/api/types'
import { renderApp, setupMockServer } from '../../test/utils'

const server = setupMockServer()

const event: FunctionEvent = {
  invocation_id: 'test-1',
  start_ts: '2026-11-28T09:00:00.000Z',
  duration_ms: 120,
  init_ms: 0,
  memory_mb: 256,
  vcpu: 0.25,
  cold_start: false,
  status: 'ok',
  plan_version: 3,
  cost: '0.0000013475',
}

async function createFunction(name: string) {
  const user = userEvent.setup()
  await renderApp('/functions/new')
  // Ждём, пока подставится тариф по умолчанию
  await waitFor(() =>
    expect(screen.getByRole('combobox', { name: /Тариф/ })).toHaveValue('Standard v3'),
  )
  await user.type(screen.getByRole('textbox', { name: /Название функции/ }), name)
  await user.click(screen.getByRole('button', { name: 'Создать функцию и получить ключ' }))
  return user
}

describe('подключение функции W4', () => {
  it('проверяет имя до отправки и объясняет правило', async () => {
    await createFunction('Resize Image')
    expect(
      screen.getByText('Только строчные буквы: resize-image, а не Resize-Image'),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Функция' })).toBeInTheDocument()
  })

  it('показывает ошибку бэкенда у поля имени', async () => {
    await createFunction('resize-image')
    expect(await screen.findByText('Функция resize-image уже есть')).toBeInTheDocument()
  })

  it('проводит по трём шагам до первого события', async () => {
    let calls = 0
    server.use(
      http.get('/v1/functions/:id/events', () => {
        calls += 1
        return HttpResponse.json({ items: calls > 1 ? [event] : [], next_cursor: null })
      }),
    )
    const user = await createFunction('thumbnail')

    // Шаг 2: ключ и обязательная отметка «сохранил»
    const keyHeading = await screen.findByRole('heading', { level: 2, name: 'API-ключ' })
    await waitFor(() => expect(keyHeading).toHaveFocus())
    expect(screen.getByText(/^fb_live_/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Дальше: отправить тестовое событие' }))
    expect(
      screen.getByText('Отметьте, что сохранили ключ: показать его ещё раз не получится'),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'Я сохранил ключ' }))
    await user.click(screen.getByRole('button', { name: 'Дальше: отправить тестовое событие' }))

    // Шаг 3: пример запроса с ключом и ожидание события
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Тестовое событие' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/curl -X POST http:\/\/localhost\/v1\/events/)).toBeInTheDocument()
    const status = screen.getByRole('status')
    expect(within(status).getByText(/Ждём первое событие/)).toBeInTheDocument()
    expect(
      await within(status).findByText('Событие получено и посчитано', {}, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(within(status).getByText(/0,0000013475 ₽/)).toBeInTheDocument()
  })

  it('не даёт молча уйти, пока ключ не сохранён', async () => {
    const user = await createFunction('thumbnail-2')
    await screen.findByRole('heading', { level: 2, name: 'API-ключ' })

    const nav = screen.getAllByRole('navigation', { name: 'Разделы' })[0]!
    await user.click(within(nav).getByRole('link', { name: 'Дашборд' }))
    const dialog = await screen.findByRole('dialog', { name: 'Ключ не сохранён' })

    await user.click(within(dialog).getByRole('button', { name: 'Остаться' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByRole('heading', { level: 2, name: 'API-ключ' })).toBeInTheDocument()
  })
})
