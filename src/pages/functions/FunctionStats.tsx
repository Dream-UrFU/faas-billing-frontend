import { Paper, SimpleGrid, Text } from '@mantine/core'
import type { FunctionDetail } from '../../shared/api/types'
import { formatInteger, formatMs, formatPercent, formatPreciseMoney } from '../../shared/lib/format'

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <Paper withBorder p="md">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Text fz={24} fw={600} lh={1.2} mt={4} className="numeric">
        {value}
      </Text>
      <Text size="xs" c="dimmed" mt={4} className="numeric">
        {hint}
      </Text>
    </Paper>
  )
}

const ms = (v: number | null) => (v === null ? '—' : formatMs(v))

/** Карточки W2: вызовы, стоимость, перцентили длительности, cold start. */
export function FunctionStats({ stats }: { stats: FunctionDetail['stats'] }) {
  const cold = stats.cold_start
  const noCalls = stats.calls === 0

  return (
    <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }}>
      <Stat
        label="Вызовы"
        value={formatInteger(stats.calls)}
        hint={noCalls ? 'за период вызовов не было' : `суммарно ${formatMs(stats.duration_ms_sum)}`}
      />
      <Stat
        label="Стоимость"
        value={formatPreciseMoney(stats.cost_total)}
        hint="за выбранный период"
      />
      <Stat
        label="Длительность p50 / p95 / p99"
        value={`${ms(stats.duration_ms.p50)} / ${ms(stats.duration_ms.p95)} / ${ms(stats.duration_ms.p99)}`}
        hint="по всем вызовам за период"
      />
      <Stat
        label="Cold start"
        value={cold.calls_pct === null ? '—' : `${formatPercent(cold.calls_pct)} вызовов`}
        hint={
          cold.calls === 0
            ? 'холодных стартов не было'
            : `${formatInteger(cold.calls)} стартов, init ${ms(cold.init_ms_avg)} в среднем, ${formatPreciseMoney(cold.cost)}${
                cold.cost_pct === null ? '' : ` (${formatPercent(cold.cost_pct)} стоимости)`
              }`
        }
      />
    </SimpleGrid>
  )
}
