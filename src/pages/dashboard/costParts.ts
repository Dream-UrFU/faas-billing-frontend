import type { CostPart, Decimal } from '../../shared/api/types'

/** Порядок и подписи частей стоимости, как в разбивке API. */
export const COST_PARTS: { key: CostPart; label: string }[] = [
  { key: 'calls', label: 'Вызовы' },
  { key: 'duration', label: 'Время исполнения' },
  { key: 'memory', label: 'Память' },
  { key: 'cpu', label: 'CPU' },
  { key: 'cold_start', label: 'Cold start' },
]

/**
 * Доля части в итоге, 0–100. Деньги во float не переводим, но для ширины
 * полоски и процента точность до десятых достаточна.
 */
export function share(part: Decimal, total: Decimal): number {
  const t = Number(total)
  return t > 0 ? (Number(part) / t) * 100 : 0
}
