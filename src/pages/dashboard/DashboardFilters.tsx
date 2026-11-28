import { Group, Select } from '@mantine/core'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { formatMonth } from '../../shared/lib/format'
import { dashboardQueries } from './queries'
import { recentMonths } from '../../shared/lib/period'
import type { DashboardFilters as Filters } from './useDashboardFilters'

const ALL = 'all'

interface DashboardFiltersProps {
  filters: Filters
  onChange: (patch: { month?: string; functionId?: string | null }) => void
}

/** Период и функция. Список месяцев — последний год, данных старше в API нет. */
export function DashboardFilters({ filters, onChange }: DashboardFiltersProps) {
  const functions = useQuery(dashboardQueries.functions())

  const months = useMemo(
    () => recentMonths(12).map((m) => ({ value: m, label: formatMonth(m) })),
    [],
  )

  const functionOptions = [
    { value: ALL, label: 'Все функции' },
    ...(functions.data?.items.map((fn) => ({ value: fn.id, label: fn.name })) ?? []),
  ]

  return (
    <Group gap="sm" align="flex-end">
      <Select
        label="Период"
        data={months}
        value={filters.month}
        onChange={(value) => value && onChange({ month: value })}
        allowDeselect={false}
        w={{ base: 156, sm: 180 }}
        comboboxProps={{ withinPortal: true }}
      />
      <Select
        label="Функция"
        data={functionOptions}
        value={filters.functionId ?? ALL}
        onChange={(value) => onChange({ functionId: value === ALL ? null : value })}
        allowDeselect={false}
        searchable
        nothingFoundMessage="Такой функции нет"
        w={{ base: 156, sm: 220 }}
        disabled={functions.isPending}
        error={functions.isError ? 'Не удалось загрузить функции' : undefined}
      />
    </Group>
  )
}
