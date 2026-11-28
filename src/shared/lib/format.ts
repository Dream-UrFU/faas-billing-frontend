import type { Decimal } from '../api/types'

/**
 * Форматирование чисел для интерфейса. Локаль одна, ru-RU:
 * пробел между разрядами, запятая в дробной части, знак ₽ после суммы.
 *
 * Деньги приходят строкой ("0.000021") и форматируются без перевода во float:
 * Intl.NumberFormat принимает строку как точное десятичное число.
 */
const LOCALE = 'ru-RU'

const DECIMAL_RE = /^-?\d+(\.\d+)?$/

function assertDecimal(value: Decimal): Intl.StringNumericLiteral {
  if (!DECIMAL_RE.test(value)) throw new RangeError(`Не десятичное число: "${value}"`)
  return value as Intl.StringNumericLiteral
}

const moneyFormat = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  roundingMode: 'halfExpand',
})

/**
 * Для ставок и стоимости одного вызова: копеек мало,
 * показываем значащие цифры (до 10 знаков после запятой).
 */
const preciseMoneyFormat = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 2,
  maximumFractionDigits: 10,
})

/** Итоговые суммы: "142,37 ₽". Округление половины вверх, как в счёте. */
export function formatMoney(value: Decimal): string {
  return moneyFormat.format(assertDecimal(value))
}

/** Ставки и копеечные суммы: "0,0000002 ₽". */
export function formatPreciseMoney(value: Decimal): string {
  return preciseMoneyFormat.format(assertDecimal(value))
}

const integerFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 })

/** Целые количества: "1 284 500". */
export function formatInteger(value: number): string {
  return integerFormat.format(value)
}

const decimalFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 })

/** Дробные количества (ГБ·с, vCPU·с), строкой или числом: "48 060,2". */
export function formatQuantity(value: Decimal | number): string {
  return decimalFormat.format(typeof value === 'number' ? value : assertDecimal(value))
}

const percentFormat = new Intl.NumberFormat(LOCALE, {
  maximumFractionDigits: 1,
  signDisplay: 'auto',
})

/** Проценты, которые API отдаёт числом 0–100: "2,1 %". */
export function formatPercent(value: number, { signed = false } = {}): string {
  const text = percentFormat.format(value)
  const sign = signed && value > 0 ? '+' : ''
  return `${sign}${text} %`
}

/** Длительность в миллисекундах: "74 мс". */
export function formatMs(value: number): string {
  return `${formatInteger(Math.round(value))} мс`
}

/* ---------- Даты ---------- */

/** День бакета графика по UTC: "1 окт.". Сутки в API считаются по UTC. */
const dayFormat = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

export function formatDay(iso: string): string {
  return dayFormat.format(new Date(iso))
}

/** Расчётный месяц "2026-10": "октябрь 2026". */
const monthFormat = new Intl.DateTimeFormat(LOCALE, {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export function formatMonth(month: string): string {
  // В родительном падеже ru-RU даёт «октября 2026 г.», поэтому берём части отдельно.
  const parts = monthFormat.formatToParts(new Date(`${month}-01T00:00:00.000Z`))
  const name = parts.find((p) => p.type === 'month')?.value ?? month
  const year = parts.find((p) => p.type === 'year')?.value ?? ''
  return `${name} ${year}`.trim()
}

const relativeFormat = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' })

/** Сколько прошло с момента: "5 секунд назад", "2 минуты назад", "сейчас". */
export function formatAgo(iso: string, now: number): string {
  const seconds = Math.round((Date.parse(iso) - now) / 1000)
  if (seconds > -1) return relativeFormat.format(0, 'second')
  if (seconds > -60) return relativeFormat.format(seconds, 'second')
  const minutes = Math.round(seconds / 60)
  if (minutes > -60) return relativeFormat.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  if (hours > -24) return relativeFormat.format(hours, 'hour')
  return relativeFormat.format(Math.round(hours / 24), 'day')
}

const dateTimeFormat = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
})

/** Момент по UTC с пометкой: "1 дек. 2026 г., 00:00 UTC". Границы тарифов и счетов — в UTC. */
export function formatDateTime(iso: string): string {
  return `${dateTimeFormat.format(new Date(iso))} UTC`
}

const dateFormat = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

/** Дата по UTC: "1 окт. 2026 г.". */
export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso))
}

const timestampFormat = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  timeZone: 'UTC',
})

/** Момент события по UTC с секундами, без года: "28 окт., 13:30:02". */
export function formatTimestamp(iso: string): string {
  return timestampFormat.format(new Date(iso))
}

const eventCostFormat = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 10,
  maximumFractionDigits: 10,
})

/** Стоимость одного события: всегда 10 знаков, как в API, чтобы столбец не прыгал. */
export function formatEventCost(value: Decimal): string {
  return eventCostFormat.format(assertDecimal(value))
}
