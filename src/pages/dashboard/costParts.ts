import type { MantineColor } from '@mantine/core'
import type { CostPart, Decimal } from '../../shared/api/types'

/**
 * Порядок, подписи и цвета частей стоимости, как в разбивке API.
 * Цвет по смыслу: вызовы — основной индиго, время — пурпурный, память —
 * бирюзовый, CPU — «горячий» оранжевый, cold start — «холодный» циан.
 * Оттенки подобраны так, чтобы на белом контраст был не ниже 3:1
 * (WCAG 1.4.11 для графики): от 3,6:1 у оранжевого до 4,4:1 у циана.
 * Смысл несёт подпись, цвет только помогает различать части.
 */
export const COST_PARTS: { key: CostPart; label: string; color: MantineColor }[] = [
  { key: 'calls', label: 'Вызовы', color: 'indigo.6' },
  { key: 'duration', label: 'Время исполнения', color: 'grape.6' },
  { key: 'memory', label: 'Память', color: 'teal.8' },
  { key: 'cpu', label: 'CPU', color: 'orange.8' },
  { key: 'cold_start', label: 'Cold start', color: 'cyan.8' },
]

/** Цвет вызовов: им же рисуем график «Потребление по дням». */
export const CALLS_COLOR: MantineColor = 'indigo.6'

/**
 * Доля части в итоге, 0–100. Деньги во float не переводим, но для ширины
 * полоски и процента точность до десятых достаточна.
 */
export function share(part: Decimal, total: Decimal): number {
  const t = Number(total)
  return t > 0 ? (Number(part) / t) * 100 : 0
}
