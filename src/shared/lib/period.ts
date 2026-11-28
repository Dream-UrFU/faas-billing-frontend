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
