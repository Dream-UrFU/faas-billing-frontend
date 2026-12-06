import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { PLAN_STANDARD } from '../mocks/data'
import { canOpen } from '../shared/session/roles'
import { currentActor, setSession } from '../shared/session/session'
import { renderApp, setupMockServer } from '../test/utils'
import { NAV_ITEMS } from './nav'

const server = setupMockServer()
const SECTIONS = NAV_ITEMS.map((i) => i.to)

async function navLinks() {
  const nav = (await screen.findAllByRole('navigation', { name: 'Разделы' }))[0]!
  return within(nav)
    .getAllByRole('link')
    .map((a) => a.textContent)
}

async function chooseRole(label: string) {
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: /^Роль: .*Сменить роль$/ }))
  // Поповер открывается с анимацией, а соседние экраны ещё грузят данные: ждём дольше обычного.
  const radio = await screen.findByRole(
    'radio',
    { name: new RegExp(`^${label}`) },
    { timeout: 6000 },
  )
  await user.click(radio)
  return user
}

describe('доступ ролей', () => {
  it('закрывает создание тарифа и подключение функции ролям без прав', () => {
    expect(canOpen('operator', '/plans/new', SECTIONS)).toBe(true)
    expect(canOpen('auditor', '/plans/new', SECTIONS)).toBe(false)
    expect(canOpen('auditor', '/plans/42', SECTIONS)).toBe(true)
    expect(canOpen('integrator', '/functions/new', SECTIONS)).toBe(true)
    expect(canOpen('client', '/functions/new', SECTIONS)).toBe(false)
    expect(canOpen('client', '/functions/42', SECTIONS)).toBe(true)
    expect(canOpen('client', '/journal', SECTIONS)).toBe(false)
    expect(canOpen('auditor', '/', SECTIONS)).toBe(false)
    // 404 видна всем
    expect(canOpen('client', '/nope', SECTIONS)).toBe(true)
  })

  it('имя в журнале по умолчанию совпадает с ролью', () => {
    expect(currentActor()).toBe('operator')
    setSession({ role: 'integrator' })
    expect(currentActor()).toBe('integrator')
    setSession({ name: '  ops-anna ' })
    expect(currentActor()).toBe('ops-anna')
  })
})

// Экраны с графиками рендерятся долго, когда тесты идут параллельно.
describe('переключатель ролей', { timeout: 15_000 }, () => {
  it('по умолчанию оператор видит все разделы', async () => {
    await renderApp('/')
    expect(await navLinks()).toEqual(['Дашборд', 'Функции', 'Тарифы', 'Счета', 'Журнал'])
    expect(screen.getByRole('button', { name: 'Роль: Оператор. Сменить роль' })).toBeInTheDocument()
  })

  it('клиент видит разделы из своих историй и не видит журнал', async () => {
    setSession({ role: 'client' })
    await renderApp('/invoices')
    expect(await navLinks()).toEqual(['Дашборд', 'Функции', 'Тарифы', 'Счета'])
    expect(screen.queryByRole('link', { name: 'Подключить функцию' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Роль: Клиент. Сменить роль' })).toBeInTheDocument()
  })

  it('при смене роли уводит с закрытого экрана на первый раздел роли', async () => {
    const { router } = await renderApp('/functions')
    await chooseRole('Аудитор')
    await waitFor(() => expect(router.state.location.pathname).toBe('/plans'))
    expect(await screen.findByRole('heading', { level: 1, name: 'Тарифы' })).toBeInTheDocument()
  })

  it('по прямой ссылке на чужой экран предлагает сменить роль', async () => {
    setSession({ role: 'client' })
    await renderApp('/journal')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Раздел для другой роли' }),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Перейти в роль «Аудитор»' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Журнал' })).toBeInTheDocument()
  })

  it('аудитор видит ставки тарифа только для чтения', async () => {
    setSession({ role: 'auditor' })
    await renderApp(`/plans/${PLAN_STANDARD}`)
    const callRate = await screen.findByRole('textbox', { name: /Плата за вызов/ })
    await waitFor(() => expect(callRate).toHaveValue('0.0000002'))
    expect(callRate).toBeDisabled()
    expect(
      screen.queryByRole('button', { name: 'Сохранить как новую версию' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Взять ставки/ })).not.toBeInTheDocument()
  })
})

describe('подпись изменений', () => {
  it('новая версия тарифа уходит с X-Actor из переключателя', async () => {
    setSession({ role: 'operator', name: 'ops-anna' })
    let actor: string | null = null
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith('/versions')) {
        actor = request.headers.get('X-Actor')
      }
    })
    const user = userEvent.setup()
    await renderApp(`/plans/${PLAN_STANDARD}`)
    const callRate = await screen.findByRole('textbox', { name: /Плата за вызов/ })
    await waitFor(() => expect(callRate).toHaveValue('0.0000002'))
    await user.click(screen.getByRole('button', { name: 'Сохранить как новую версию' }))
    expect(await screen.findByText('Версия v4 создана')).toBeInTheDocument()
    expect(actor).toBe('ops-anna')
    server.events.removeAllListeners()
  })
})
