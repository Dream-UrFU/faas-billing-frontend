import { Group, Loader, NumberInput, SimpleGrid, Stack, Table, Text } from '@mantine/core'
import { useDebouncedValue } from '@mantine/hooks'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { endpoints } from '../../shared/api/endpoints'
import type { PlanRates } from '../../shared/api/types'
import { formatPreciseMoney } from '../../shared/lib/format'
import { COST_PARTS } from '../dashboard/costParts'

interface CalculatorProps {
  /** Ставки из формы; null, пока в них есть ошибки. */
  rates: PlanRates | null
}

interface Workload {
  calls: number | string
  duration_ms: number | string
  memory_mb: number | string
  vcpu: number | string
  cold_calls: number | string
  init_ms: number | string
}

/** Нагрузка из вайрфрейма W3: 1 000 000 вызовов × 100 мс × 256 МБ. */
const DEFAULT_WORKLOAD: Workload = {
  calls: 1_000_000,
  duration_ms: 100,
  memory_mb: 256,
  vcpu: 0.25,
  cold_calls: 0,
  init_ms: 0,
}

function toRequest(rates: PlanRates, w: Workload) {
  const n = (v: number | string) => (typeof v === 'number' ? v : Number(v))
  const req = {
    rates,
    calls: n(w.calls),
    duration_ms: n(w.duration_ms),
    memory_mb: n(w.memory_mb),
    vcpu: n(w.vcpu),
    cold_calls: n(w.cold_calls),
    init_ms: n(w.init_ms),
  }
  const ok =
    Number.isInteger(req.calls) &&
    req.calls >= 1 &&
    Number.isInteger(req.duration_ms) &&
    Number.isInteger(req.memory_mb) &&
    req.memory_mb > 0 &&
    req.vcpu > 0 &&
    Number.isInteger(req.cold_calls) &&
    req.cold_calls <= req.calls &&
    Number.isInteger(req.init_ms)
  return ok ? req : null
}

/**
 * Калькулятор W3. Считает бэкенд той же функцией, что и биллинг
 * (POST /v1/plans/calculate), поэтому формулу на фронте не повторяем.
 * Пересчёт идёт после паузы во вводе.
 */
export function Calculator({ rates }: CalculatorProps) {
  const [workload, setWorkload] = useState<Workload>(DEFAULT_WORKLOAD)
  const set = (key: keyof Workload) => (value: number | string) =>
    setWorkload((w) => ({ ...w, [key]: value }))

  const request = rates ? toRequest(rates, workload) : null
  const [debounced] = useDebouncedValue(request, 400)

  const result = useQuery({
    queryKey: ['plans', 'calculate', debounced],
    queryFn: ({ signal }) => endpoints.calculate(debounced!, signal),
    enabled: debounced !== null,
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  })

  return (
    <Stack gap="md">
      <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="sm">
        <NumberInput
          label="Вызовов"
          value={workload.calls}
          onChange={set('calls')}
          min={1}
          allowDecimal={false}
          allowNegative={false}
          thousandSeparator=" "
        />
        <NumberInput
          label="Длительность"
          suffix=" мс"
          value={workload.duration_ms}
          onChange={set('duration_ms')}
          min={0}
          max={900_000}
          allowDecimal={false}
          allowNegative={false}
          thousandSeparator=" "
        />
        <NumberInput
          label="Память"
          suffix=" МБ"
          value={workload.memory_mb}
          onChange={set('memory_mb')}
          min={1}
          allowDecimal={false}
          allowNegative={false}
          thousandSeparator=" "
        />
        <NumberInput
          label="vCPU"
          value={workload.vcpu}
          onChange={set('vcpu')}
          min={0.001}
          step={0.25}
          decimalScale={3}
          decimalSeparator=","
          allowNegative={false}
        />
        <NumberInput
          label="Из них холодных"
          value={workload.cold_calls}
          onChange={set('cold_calls')}
          min={0}
          allowDecimal={false}
          allowNegative={false}
          thousandSeparator=" "
        />
        <NumberInput
          label="Инициализация"
          suffix=" мс"
          value={workload.init_ms}
          onChange={set('init_ms')}
          min={0}
          max={60_000}
          allowDecimal={false}
          allowNegative={false}
          thousandSeparator=" "
        />
      </SimpleGrid>

      <output aria-live="polite" style={{ display: 'block' }}>
        {!rates ? (
          <Text size="sm" c="dimmed">
            Исправьте ставки в форме, и калькулятор посчитает стоимость.
          </Text>
        ) : !request ? (
          <Text size="sm" c="dimmed">
            Проверьте нагрузку: вызовов не меньше 1, холодных не больше всех вызовов.
          </Text>
        ) : result.isError ? (
          <Text size="sm" c="red.9">
            Не удалось посчитать: {result.error.message}
          </Text>
        ) : result.data ? (
          <Stack gap="xs">
            <Group justify="space-between" align="baseline">
              <Text fw={600}>Итого</Text>
              <Group gap="xs" align="baseline">
                {result.isFetching && <Loader size={14} color="ink" aria-hidden />}
                <Text fz="xl" fw={600} className="numeric">
                  {formatPreciseMoney(result.data.cost_total)}
                </Text>
              </Group>
            </Group>
            <Text size="sm" c="dimmed" className="numeric">
              Один тёплый вызов: {formatPreciseMoney(result.data.cost_per_call)}
            </Text>
            <Table withRowBorders={false} verticalSpacing={4} highlightOnHover={false}>
              <Table.Tbody>
                {COST_PARTS.map(({ key, label }) => (
                  <Table.Tr key={key}>
                    <Table.Td c="dimmed" fz="sm" pl={0}>
                      {label}
                    </Table.Td>
                    <Table.Td ta="right" fz="sm" pr={0}>
                      {formatPreciseMoney(result.data.cost_breakdown[key])}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Stack>
        ) : (
          <Group gap="xs">
            <Loader size="sm" color="ink" aria-hidden />
            <Text size="sm">Считаем…</Text>
          </Group>
        )}
      </output>
    </Stack>
  )
}
