import { Paper, SimpleGrid, Skeleton, Text } from '@mantine/core'
import type { UsageSummary } from '../../shared/api/types'
import {
  formatInteger,
  formatMoney,
  formatMs,
  formatPercent,
  formatPreciseMoney,
  formatQuantity,
} from '../../shared/lib/format'

interface StatProps {
  label: string
  value: string
  hint: string
}

function Stat({ label, value, hint }: StatProps) {
  return (
    <Paper withBorder p="md">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Text fz={28} fw={600} lh={1.2} mt={4} className="numeric">
        {value}
      </Text>
      <Text size="xs" c="dimmed" mt={4} className="numeric">
        {hint}
      </Text>
    </Paper>
  )
}

const GRID = { base: 1, xs: 2, lg: 4 }

export function SummaryCardsSkeleton() {
  return (
    <SimpleGrid cols={GRID} aria-hidden>
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} h={110} radius="md" />
      ))}
    </SimpleGrid>
  )
}

/** Четыре карточки сводки из W1. */
export function SummaryCards({ summary }: { summary: UsageSummary }) {
  return (
    <SimpleGrid cols={GRID}>
      <Stat
        label="Вызовы"
        value={formatInteger(summary.calls)}
        hint={
          summary.calls_change_pct === null
            ? 'в прошлом периоде вызовов не было'
            : `${formatPercent(summary.calls_change_pct, { signed: true })} к прошлому периоду`
        }
      />
      <Stat
        label="Время исполнения"
        value={formatMs(summary.duration_ms_sum)}
        hint={
          summary.duration_ms_avg === null
            ? 'вызовов пока нет'
            : `в среднем ${formatMs(summary.duration_ms_avg)}`
        }
      />
      <Stat
        label="ГБ·с памяти"
        value={formatQuantity(summary.gb_seconds)}
        hint={`vCPU·с: ${formatQuantity(summary.vcpu_seconds)}`}
      />
      <Stat
        label="Начислено"
        value={formatMoney(summary.cost_total)}
        hint={`точно: ${formatPreciseMoney(summary.cost_total)}`}
      />
    </SimpleGrid>
  )
}
