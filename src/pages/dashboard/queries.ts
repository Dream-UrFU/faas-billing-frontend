import { queryOptions } from '@tanstack/react-query'
import { endpoints } from '../../shared/api/endpoints'
import type { DashboardFilters } from './useDashboardFilters'

/**
 * Опрос раз в 5 секунд: контракт разрешает эндпоинты 1–3 опрашивать раз в 3–5 секунд.
 * Прошлые месяцы не опрашиваем: опоздавшие события там бывают, но редко.
 */
const POLL_MS = 5000

function polling(filters: DashboardFilters) {
  return filters.isCurrentMonth ? POLL_MS : false
}

function period(filters: DashboardFilters) {
  return {
    ...filters.period,
    ...(filters.functionId ? { function_id: filters.functionId } : {}),
  }
}

export const dashboardQueries = {
  summary: (filters: DashboardFilters) =>
    queryOptions({
      queryKey: ['usage', 'summary', period(filters)],
      queryFn: ({ signal }) => endpoints.usageSummary(period(filters), signal),
      refetchInterval: polling(filters),
      placeholderData: (previous) => previous,
    }),

  timeseries: (filters: DashboardFilters) =>
    queryOptions({
      queryKey: ['usage', 'timeseries', 'day', period(filters)],
      queryFn: ({ signal }) =>
        endpoints.usageTimeseries({ ...period(filters), granularity: 'day' }, signal),
      refetchInterval: polling(filters),
      placeholderData: (previous) => previous,
    }),

  /** Топ не принимает function_id: при выбранной функции его не показываем. */
  topFunctions: (filters: DashboardFilters) =>
    queryOptions({
      queryKey: ['usage', 'top-functions', filters.period],
      queryFn: ({ signal }) => endpoints.topFunctions({ ...filters.period, limit: 10 }, signal),
      refetchInterval: polling(filters),
      placeholderData: (previous) => previous,
      enabled: !filters.functionId,
    }),

  /** Список функций для фильтра. 200 — максимум страницы; функций в MVP меньше. */
  functions: () =>
    queryOptions({
      queryKey: ['functions', 'all'],
      queryFn: ({ signal }) => endpoints.functions({ limit: 200 }, signal),
      staleTime: 60_000,
    }),
}
