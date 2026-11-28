import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { isMonthKey, monthKey, periodOfMonth, type Period } from '../../shared/lib/period'

export interface DashboardFilters {
  /** Расчётный месяц "2026-10". */
  month: string
  /** Период месяца для запросов. */
  period: Period
  /** Выбранная функция или null — все функции. */
  functionId: string | null
  /** Текущий месяц: данные ещё приходят, дашборд опрашивает API. */
  isCurrentMonth: boolean
}

/**
 * Фильтры дашборда живут в адресе (?month=2026-10&function=<id>),
 * чтобы ссылкой на дашборд можно было поделиться и вернуться кнопкой «Назад».
 */
export function useDashboardFilters() {
  const [params, setParams] = useSearchParams()
  // Текущий месяц фиксируем при входе на экран: в render время читать нельзя.
  const [current] = useState(() => monthKey(new Date()))
  const rawMonth = params.get('month')
  const month = isMonthKey(rawMonth) && rawMonth <= current ? rawMonth : current
  const functionId = params.get('function') || null

  const filters = useMemo<DashboardFilters>(
    () => ({
      month,
      period: periodOfMonth(month),
      functionId,
      isCurrentMonth: month === current,
    }),
    [month, functionId, current],
  )

  const update = useCallback(
    (patch: { month?: string; functionId?: string | null }) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (patch.month !== undefined) {
            if (patch.month === current) next.delete('month')
            else next.set('month', patch.month)
          }
          if (patch.functionId !== undefined) {
            if (patch.functionId) next.set('function', patch.functionId)
            else next.delete('function')
          }
          return next
        },
        { replace: true },
      )
    },
    [setParams, current],
  )

  return [filters, update] as const
}

/** Последние `count` месяцев, начиная с текущего: ["2026-11", "2026-10", ...]. */
export function recentMonths(count: number, now = new Date()): string[] {
  return Array.from({ length: count }, (_, i) =>
    monthKey(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))),
  )
}
