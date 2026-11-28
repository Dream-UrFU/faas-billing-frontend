import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { EventStatus } from '../../shared/api/types'
import { isMonthKey, periodOfMonth } from '../../shared/lib/period'

export type JournalTab = 'events' | 'audit'

/** Скользящие окна от момента открытия экрана или расчётный месяц "2026-10". */
export const RELATIVE_RANGES = {
  '24h': { label: 'За 24 часа', ms: 24 * 3_600_000 },
  '7d': { label: 'За 7 дней', ms: 7 * 24 * 3_600_000 },
  '30d': { label: 'За 30 дней', ms: 30 * 24 * 3_600_000 },
} as const

export type RelativeRange = keyof typeof RELATIVE_RANGES

const STATUSES: EventStatus[] = ['accepted', 'duplicate', 'rejected']

export interface JournalFilters {
  tab: JournalTab
  /** '24h' | '7d' | '30d' или месяц "2026-10". */
  range: string
  status: EventStatus | null
  functionId: string | null
  invocationId: string | null
  /** Период запроса по received_at. Для скользящего окна to нет: новые события тоже видны. */
  period: { from: string; to?: string }
  live: boolean
}

export type JournalFilterPatch = Partial<
  Record<'tab' | 'range' | 'status' | 'function' | 'invocation', string | null>
>

function isRelative(range: string): range is RelativeRange {
  return range in RELATIVE_RANGES
}

/**
 * Фильтры журнала живут в адресе. Ссылка из аудита строки счёта приходит
 * как ?month=2026-10 — это тот же фильтр периода.
 */
export function useJournalFilters() {
  const [params, setParams] = useSearchParams()
  // Скользящее окно отсчитываем от момента входа на экран.
  const [openedAt] = useState(() => Date.now())

  const rawRange = params.get('range') ?? params.get('month')
  const range = rawRange && (isRelative(rawRange) || isMonthKey(rawRange)) ? rawRange : '24h'
  const rawStatus = params.get('status')
  const status = STATUSES.includes(rawStatus as EventStatus) ? (rawStatus as EventStatus) : null
  const functionId = params.get('function') || null
  const invocationId = params.get('invocation') || null
  const tab: JournalTab = params.get('tab') === 'audit' ? 'audit' : 'events'

  const filters = useMemo<JournalFilters>(() => {
    const period = isRelative(range)
      ? { from: new Date(openedAt - RELATIVE_RANGES[range].ms).toISOString() }
      : periodOfMonth(range)
    return { tab, range, status, functionId, invocationId, period, live: isRelative(range) }
  }, [tab, range, status, functionId, invocationId, openedAt])

  const update = useCallback(
    (patch: JournalFilterPatch) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if ('range' in patch) next.delete('month')
          for (const [key, value] of Object.entries(patch)) {
            const isDefault =
              (key === 'range' && value === '24h') || (key === 'tab' && value === 'events')
            if (!value || isDefault) next.delete(key)
            else next.set(key, value)
          }
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  return [filters, update] as const
}
