/**
 * Расчётный период — календарный месяц по UTC (так считает база, см. database.md).
 * Период в API задаётся from (включительно) и to (не включая).
 */
export interface Period {
  from: string
  to: string
}

/** Месяц, в который попадает дата, в UTC. */
export function monthPeriod(date: Date): Period {
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth()
  return {
    from: new Date(Date.UTC(year, month, 1)).toISOString(),
    to: new Date(Date.UTC(year, month + 1, 1)).toISOString(),
  }
}

/** Ключ месяца для счёта: "2026-10". */
export function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

const MONTH_KEY_RE = /^\d{4}-(0[1-9]|1[0-2])$/

export function isMonthKey(value: string | null | undefined): value is string {
  return typeof value === 'string' && MONTH_KEY_RE.test(value)
}

/** Период месяца по ключу "2026-10". */
export function periodOfMonth(key: string): Period {
  const [year, month] = key.split('-').map(Number) as [number, number]
  return monthPeriod(new Date(Date.UTC(year, month - 1, 1)))
}

/** Последние `count` месяцев, начиная с текущего: ["2026-11", "2026-10", ...]. */
export function recentMonths(count: number, now = new Date()): string[] {
  return Array.from({ length: count }, (_, i) =>
    monthKey(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))),
  )
}
