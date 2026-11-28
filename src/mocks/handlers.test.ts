import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { ApiError } from '../shared/api/client'
import { endpoints } from '../shared/api/endpoints'
import type { PlanRates } from '../shared/api/types'
import { PLAN_STANDARD } from './data'
import { handlers } from './handlers'

/*
 * Моки должны вести себя как бэкенд по API_CONTRACT.md: иначе экраны,
 * отлаженные на моках, сломаются на настоящем API.
 */

const server = setupServer(...handlers)
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

/** Сумма десятичных строк с 4 знаками без float: в десятитысячных долях. */
function sum4(values: string[]): string {
  const total = values.reduce((acc, v) => acc + BigInt(v.replace('.', '')), 0n)
  const s = total.toString().padStart(5, '0')
  return `${s.slice(0, -4)}.${s.slice(-4)}`
}

const october = { from: '2026-10-01T00:00:00.000Z', to: '2026-11-01T00:00:00.000Z' }

const rates: PlanRates = {
  price_per_call: '0.0000002',
  price_per_ms: '0.000000001',
  price_per_gb_second: '0.0000166',
  price_per_vcpu_second: '0.000018',
  rounding_ms: 1,
  min_duration_ms: 1,
  cold_start_policy: 'as_duration',
  cold_start_rate_per_second: null,
}

async function expectApiError(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  )
  expect(error).toBeInstanceOf(ApiError)
  return error as ApiError
}

describe('моки по контракту бэкенда', () => {
  it('части стоимости в сводке сходятся с итогом', async () => {
    const summary = await endpoints.usageSummary(october)
    expect(Object.keys(summary.cost_breakdown)).toEqual([
      'calls',
      'duration',
      'memory',
      'cpu',
      'cold_start',
    ])
    expect(sum4(Object.values(summary.cost_breakdown))).toBe(summary.cost_total)
  })

  it('строки счёта сходятся с итогом, id счёта равен периоду', async () => {
    const invoice = await endpoints.invoice('2026-10')
    expect(invoice.id).toBe('2026-10')
    expect(invoice.lines).toHaveLength(5)
    expect(sum4(invoice.lines.map((l) => l.amount))).toBe(invoice.total)
  })

  it('счёт за будущий месяц даёт 422', async () => {
    const error = await expectApiError(endpoints.invoice('2999-01'))
    expect(error.status).toBe(422)
    expect(error.field).toBe('period')
  })

  it('аудит строки отдаёт формулу и параметры версии', async () => {
    const audit = await endpoints.invoiceLineAudit('2026-10', `${PLAN_STANDARD}-v3-memory`)
    expect(audit.type).toBe('memory')
    expect(audit.params).toEqual({
      rounding_ms: 1,
      min_duration_ms: 1,
      cold_start_policy: 'as_duration',
    })
    expect(audit.amount).toBe('0.7978')
  })

  it('калькулятор совпадает с примером контракта', async () => {
    const result = await endpoints.calculate({
      rates,
      calls: 1_000_000,
      duration_ms: 100,
      memory_mb: 256,
      vcpu: 0.25,
    })
    expect(result).toEqual({
      cost_total: '1.1650',
      cost_per_call: '0.0000011650',
      cost_breakdown: {
        calls: '0.2000',
        duration: '0.1000',
        memory: '0.4150',
        cpu: '0.4500',
        cold_start: '0.0000',
      },
    })
  })

  it('калькулятор возвращает все ошибки ставок с префиксом rates.', async () => {
    const error = await expectApiError(
      endpoints.calculate({
        rates: { ...rates, price_per_call: '-1', rounding_ms: 0 },
        calls: 1,
        duration_ms: 1,
        memory_mb: 128,
        vcpu: 1,
      }),
    )
    expect(error.code).toBe('validation_error')
    expect(Object.keys(error.fieldErrors())).toEqual(['rates.price_per_call', 'rates.rounding_ms'])
  })

  it('новая версия тарифа не раньше чем через 60 секунд', async () => {
    const error = await expectApiError(
      endpoints.createPlanVersion(PLAN_STANDARD, {
        ...rates,
        valid_from: new Date(Date.now() + 10_000).toISOString(),
      }),
    )
    expect(error.field).toBe('valid_from')
  })

  it('новая версия получает номер, статус scheduled и автора из X-Actor', async () => {
    const version = await endpoints.createPlanVersion(
      PLAN_STANDARD,
      { ...rates, rounding_ms: 100 },
      { actor: 'ivan' },
    )
    expect(version).toMatchObject({ version: 4, status: 'scheduled', created_by: 'ivan' })

    const [plans, log] = await Promise.all([endpoints.plans(), endpoints.auditLog()])
    expect(plans.items[0]?.scheduled_version?.version).toBe(4)
    expect(log.items[0]).toMatchObject({ actor: 'ivan', from_version: 3, to_version: 4 })
  })

  it('повтор имени функции даёт 409 на поле name', async () => {
    const error = await expectApiError(
      endpoints.createFunction({ name: 'resize-image', plan_id: PLAN_STANDARD }),
    )
    expect(error).toMatchObject({ status: 409, code: 'conflict', field: 'name' })
  })

  it('новая функция приходит с ключом один раз', async () => {
    const created = await endpoints.createFunction({ name: 'thumbnail', plan_id: PLAN_STANDARD })
    expect(created.api_key).toMatch(/^fb_live_/)
    const list = await endpoints.functions()
    expect(list.items[0]).toEqual({
      id: created.id,
      name: 'thumbnail',
      mode: 'production',
      plan: created.plan,
      created_at: created.created_at,
    })
  })
})
