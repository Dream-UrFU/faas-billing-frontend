import type { ColdStartPolicy, PlanRates, PlanVersion } from '../../shared/api/types'

/**
 * Модель формы ставок тарифа (W3). Ставки вводятся строкой и уходят строкой:
 * во float не переводим. Запятую принимаем как десятичный разделитель,
 * в API отправляем точку.
 */

export const PRICE_FIELDS = [
  'price_per_call',
  'price_per_ms',
  'price_per_gb_second',
  'price_per_vcpu_second',
] as const

export type PriceField = (typeof PRICE_FIELDS)[number]

/** Когда начинает действовать новая версия. */
export type StartMode = 'asap' | 'next_month' | 'custom'

export interface RateFormValues extends Record<PriceField, string> {
  rounding_ms: number | string
  min_duration_ms: number | string
  cold_start_policy: ColdStartPolicy
  cold_start_rate_per_second: string
  start: StartMode
  /** Значение input type="datetime-local": местное время пользователя. */
  custom_from: string
}

/** Формат ставки из контракта: не меньше 0, до 10 знаков после точки. */
const RATE_RE = /^(0|[1-9]\d{0,9})(\.\d{1,10})?$/

export function normalizeRate(raw: string): string {
  return raw.trim().replace(',', '.')
}

export function validateRate(raw: string): string | null {
  const value = normalizeRate(raw)
  if (!value) return 'Укажите ставку, можно 0'
  if (value.startsWith('-')) return 'Ставка не может быть отрицательной'
  if (!/^\d+(\.\d+)?$/.test(value)) return 'Только цифры и десятичная точка: 0.0000002'
  if ((value.split('.')[1]?.length ?? 0) > 10) return 'Не больше 10 знаков после точки'
  if (!RATE_RE.test(value)) return 'Не больше 10 цифр до точки, без ведущих нулей'
  return null
}

function validateInt(value: number | string, min: number, max: number): string | null {
  const n = typeof value === 'number' ? value : Number(value)
  if (value === '' || !Number.isInteger(n)) return 'Введите целое число'
  if (n < min || n > max) return `От ${min} до ${max}`
  return null
}

/** Минимальный отступ от текущего момента для новой версии (правило бэкенда). */
export const MIN_LEAD_MS = 60_000

/**
 * Проверка формы. firstVersion: первая версия нового тарифа может начинаться
 * когда угодно, в том числе в прошлом (контракт, ответ 5 раздела 3).
 */
export function validateRateForm(
  values: RateFormValues,
  { now = Date.now(), firstVersion = false }: { now?: number; firstVersion?: boolean } = {},
) {
  const errors: Partial<Record<keyof RateFormValues, string>> = {}
  for (const field of PRICE_FIELDS) {
    const error = validateRate(values[field])
    if (error) errors[field] = error
  }
  const rounding = validateInt(values.rounding_ms, 1, 1000)
  if (rounding) errors.rounding_ms = rounding
  const min = validateInt(values.min_duration_ms, 0, 60_000)
  if (min) errors.min_duration_ms = min
  if (values.cold_start_policy === 'separate_rate') {
    const error = validateRate(values.cold_start_rate_per_second)
    if (error) errors.cold_start_rate_per_second = error
  }
  if (values.start === 'custom') {
    const at = Date.parse(values.custom_from)
    if (!values.custom_from || Number.isNaN(at)) errors.custom_from = 'Укажите дату и время'
    else if (!firstVersion && at < now + MIN_LEAD_MS)
      errors.custom_from = 'Не раньше чем через минуту от текущего момента'
  }
  return errors
}

export function toRates(values: RateFormValues): PlanRates {
  return {
    price_per_call: normalizeRate(values.price_per_call),
    price_per_ms: normalizeRate(values.price_per_ms),
    price_per_gb_second: normalizeRate(values.price_per_gb_second),
    price_per_vcpu_second: normalizeRate(values.price_per_vcpu_second),
    rounding_ms: Number(values.rounding_ms),
    min_duration_ms: Number(values.min_duration_ms),
    cold_start_policy: values.cold_start_policy,
    cold_start_rate_per_second:
      values.cold_start_policy === 'separate_rate'
        ? normalizeRate(values.cold_start_rate_per_second)
        : null,
  }
}

/** Ставки годятся для калькулятора: без ошибок в полях ставок. */
export function ratesValid(values: RateFormValues): boolean {
  const errors = validateRateForm({ ...values, start: 'asap' })
  return Object.keys(errors).length === 0
}

/** Начало следующего месяца по UTC: так совпадёт с границей счёта. */
export function nextMonthStart(now: Date): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString()
}

/** valid_from для запроса. asap — не передаём, сервер поставит «сейчас + 60 секунд». */
export function toValidFrom(values: RateFormValues, now = new Date()): string | undefined {
  if (values.start === 'next_month') return nextMonthStart(now)
  if (values.start === 'custom') return new Date(values.custom_from).toISOString()
  return undefined
}

export function fromVersion(version: PlanRates): RateFormValues {
  return {
    price_per_call: version.price_per_call,
    price_per_ms: version.price_per_ms,
    price_per_gb_second: version.price_per_gb_second,
    price_per_vcpu_second: version.price_per_vcpu_second,
    rounding_ms: version.rounding_ms,
    min_duration_ms: version.min_duration_ms,
    cold_start_policy: version.cold_start_policy,
    cold_start_rate_per_second: version.cold_start_rate_per_second ?? '',
    start: 'asap',
    custom_from: '',
  }
}

/** Пустая форма для нового тарифа: значения как у AWS Lambda по умолчанию не навязываем. */
export const EMPTY_RATES: RateFormValues = {
  price_per_call: '',
  price_per_ms: '0',
  price_per_gb_second: '',
  price_per_vcpu_second: '',
  rounding_ms: 1,
  min_duration_ms: 1,
  cold_start_policy: 'as_duration',
  cold_start_rate_per_second: '',
  start: 'asap',
  custom_from: '',
}

/** Поля, в которых значение отличается от базовой версии. */
export function changedFields(values: RateFormValues, base: PlanVersion | undefined) {
  if (!base) return new Set<keyof PlanRates>()
  const rates = toRates(values)
  const changed = new Set<keyof PlanRates>()
  for (const key of Object.keys(rates) as (keyof PlanRates)[]) {
    const a = rates[key]
    const b = base[key]
    // Ставки сравниваем как числа в записи: "0.10" и "0.1" одинаковы.
    const same =
      typeof a === 'string' && typeof b === 'string' ? sameDecimal(a, b) : String(a) === String(b)
    if (!same) changed.add(key)
  }
  return changed
}

function sameDecimal(a: string, b: string): boolean {
  const trim = (s: string) => (s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s)
  return trim(a) === trim(b)
}
