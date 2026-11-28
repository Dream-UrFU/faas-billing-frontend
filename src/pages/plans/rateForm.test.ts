import { describe, expect, it } from 'vitest'
import type { PlanVersion } from '../../shared/api/types'
import {
  changedFields,
  fromVersion,
  nextMonthStart,
  toRates,
  toValidFrom,
  validateRate,
  validateRateForm,
} from './rateForm'

const v3: PlanVersion = {
  version: 3,
  status: 'active',
  valid_from: '2026-10-01T00:00:00.000Z',
  price_per_call: '0.0000002',
  price_per_ms: '0.000000001',
  price_per_gb_second: '0.0000166',
  price_per_vcpu_second: '0.000018',
  rounding_ms: 1,
  min_duration_ms: 1,
  cold_start_policy: 'as_duration',
  cold_start_rate_per_second: null,
  created_at: '2026-09-30T09:12:00.000Z',
  created_by: 'ops-anna',
}

describe('validateRate', () => {
  it('принимает ставки по формату контракта, с точкой и с запятой', () => {
    expect(validateRate('0')).toBeNull()
    expect(validateRate('0.0000002')).toBeNull()
    expect(validateRate('0,0000002')).toBeNull()
    expect(validateRate('1234567890.0123456789')).toBeNull()
  })

  it('объясняет ошибку', () => {
    expect(validateRate('')).toBe('Укажите ставку, можно 0')
    expect(validateRate('-1')).toBe('Ставка не может быть отрицательной')
    expect(validateRate('2e-7')).toMatch(/Только цифры/)
    expect(validateRate('0.00000000001')).toBe('Не больше 10 знаков после точки')
    expect(validateRate('007')).toMatch(/ведущих нулей/)
  })
})

describe('форма ставок', () => {
  it('из версии и обратно в запрос без потерь', () => {
    expect(toRates(fromVersion(v3))).toEqual({
      price_per_call: '0.0000002',
      price_per_ms: '0.000000001',
      price_per_gb_second: '0.0000166',
      price_per_vcpu_second: '0.000018',
      rounding_ms: 1,
      min_duration_ms: 1,
      cold_start_policy: 'as_duration',
      cold_start_rate_per_second: null,
    })
  })

  it('запятую отправляет точкой, ставку cold start только при separate_rate', () => {
    const values = {
      ...fromVersion(v3),
      price_per_call: '0,0000003',
      cold_start_rate_per_second: '0.5',
    }
    expect(toRates(values).price_per_call).toBe('0.0000003')
    expect(toRates(values).cold_start_rate_per_second).toBeNull()
    expect(
      toRates({ ...values, cold_start_policy: 'separate_rate' }).cold_start_rate_per_second,
    ).toBe('0.5')
  })

  it('требует ставку cold start и границы целых полей', () => {
    const errors = validateRateForm({
      ...fromVersion(v3),
      cold_start_policy: 'separate_rate',
      rounding_ms: 0,
      min_duration_ms: 60_001,
    })
    expect(errors).toEqual({
      rounding_ms: 'От 1 до 1000',
      min_duration_ms: 'От 0 до 60000',
      cold_start_rate_per_second: 'Укажите ставку, можно 0',
    })
  })

  it('своя дата начала не раньше чем через минуту', () => {
    const now = Date.parse('2026-11-28T10:00:00')
    const base = { ...fromVersion(v3), start: 'custom' as const }
    expect(
      validateRateForm({ ...base, custom_from: '2026-11-28T10:00' }, { now }).custom_from,
    ).toMatch(/через минуту/)
    expect(validateRateForm({ ...base, custom_from: '2026-11-28T10:05' }, { now })).toEqual({})
    // У первой версии нового тарифа ограничения нет
    expect(
      validateRateForm({ ...base, custom_from: '2026-01-01T00:00' }, { now, firstVersion: true }),
    ).toEqual({})
  })

  it('valid_from: не передаём, начало месяца по UTC или своя дата', () => {
    const now = new Date('2026-11-28T10:00:00.000Z')
    const base = fromVersion(v3)
    expect(toValidFrom(base, now)).toBeUndefined()
    expect(toValidFrom({ ...base, start: 'next_month' }, now)).toBe('2026-12-01T00:00:00.000Z')
    expect(nextMonthStart(new Date('2026-12-31T23:00:00.000Z'))).toBe('2027-01-01T00:00:00.000Z')
  })

  it('находит изменённые поля, не считая разницей запись "0.10" и "0.1"', () => {
    const values = { ...fromVersion(v3), price_per_call: '0.00000020', rounding_ms: 100 }
    expect([...changedFields(values, v3)]).toEqual(['rounding_ms'])
  })
})
