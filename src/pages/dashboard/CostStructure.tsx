import { Group, Progress, Skeleton, Stack, Text } from '@mantine/core'
import type { CostBreakdown, Decimal } from '../../shared/api/types'
import { formatPercent, formatPreciseMoney } from '../../shared/lib/format'
import { COST_PARTS, share } from './costParts'

export function CostStructureSkeleton() {
  return (
    <Stack gap="md" aria-hidden>
      {COST_PARTS.map((p) => (
        <Skeleton key={p.key} h={28} />
      ))}
    </Stack>
  )
}

interface CostStructureProps {
  breakdown: CostBreakdown
  total: Decimal
}

/** «Структура стоимости»: пять частей, в сумме дают итог. */
export function CostStructure({ breakdown, total }: CostStructureProps) {
  return (
    <Stack gap="sm" component="ul" p={0} m={0} style={{ listStyle: 'none' }}>
      {COST_PARTS.map(({ key, label, color }) => {
        const pct = share(breakdown[key], total)
        return (
          <li key={key}>
            <Group justify="space-between" gap="xs" mb={4} wrap="nowrap">
              <Text size="sm">{label}</Text>
              <Text size="sm" className="numeric">
                {formatPreciseMoney(breakdown[key])}
                <Text span c="dimmed" ml="xs" size="sm">
                  {formatPercent(pct)}
                </Text>
              </Text>
            </Group>
            <Progress
              value={pct}
              color={color}
              size="sm"
              aria-label={`${label}: ${formatPercent(pct)}`}
            />
          </li>
        )
      })}
    </Stack>
  )
}
