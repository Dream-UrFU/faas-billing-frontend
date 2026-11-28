import { Anchor, Code, Group, Loader, SimpleGrid, Stack, Text } from '@mantine/core'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { endpoints } from '../../shared/api/endpoints'
import type { ColdStartPolicy } from '../../shared/api/types'
import { formatInteger, formatPreciseMoney, formatQuantity } from '../../shared/lib/format'
import { CopyableCode } from '../../shared/ui/CopyableCode'
import { QueryError } from '../../shared/ui/QueryError'
import { COLD_START_POLICY_LABELS, INTERMEDIATE_LABELS } from './labels'

interface LineAuditProps {
  period: string
  lineId: string
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text size="sm" className="numeric">
        {children}
      </Text>
    </div>
  )
}

function intermediateValue(value: number | string) {
  return typeof value === 'number' ? formatInteger(value) : formatQuantity(value)
}

/**
 * «Аудит расчёта» строки счёта (история F2): формула, версия тарифа, параметры,
 * число событий, отброшенные дубли и хэш набора событий. Бэкенд считает его по
 * сырым событиям, поэтому грузим только при раскрытии и не чаще раза в 30 секунд.
 */
export function LineAudit({ period, lineId }: LineAuditProps) {
  const audit = useQuery({
    queryKey: ['invoices', period, 'lines', lineId, 'audit'],
    queryFn: ({ signal }) => endpoints.invoiceLineAudit(period, lineId, signal),
    staleTime: 30_000,
  })

  if (audit.isError) {
    return (
      <QueryError
        title="Не удалось загрузить аудит строки"
        error={audit.error}
        onRetry={() => audit.refetch()}
      />
    )
  }

  if (!audit.data) {
    return (
      <Group gap="sm" py="xs">
        <Loader size="sm" color="ink" aria-hidden />
        <Text size="sm">
          Пересчитываем строку по исходным событиям. На большом месяце это занимает несколько
          секунд.
        </Text>
      </Group>
    )
  }

  const a = audit.data
  const policy = a.params.cold_start_policy as ColdStartPolicy

  return (
    <Stack gap="md" py="xs">
      <div>
        <Text size="xs" c="dimmed" mb={4}>
          Формула
        </Text>
        <Code block className="mono">
          {a.formula}
        </Code>
      </div>

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md" verticalSpacing="sm">
        <Fact label="Версия тарифа">
          {a.plan.name} v{a.plan.version}
        </Fact>
        <Fact label="Ставка">{a.rate ? formatPreciseMoney(a.rate) : 'нет отдельной'}</Fact>
        <Fact label="Округление">
          {a.params.rounding_ms} мс, минимум {a.params.min_duration_ms} мс
        </Fact>
        <Fact label="Cold start">{COLD_START_POLICY_LABELS[policy] ?? policy}</Fact>
        <Fact label="Событий в строке">{formatInteger(a.events_count)}</Fact>
        <Fact label="Дублей отброшено">{formatInteger(a.duplicates_dropped)}</Fact>
        {Object.entries(a.intermediate).map(([key, value]) => (
          <Fact key={key} label={INTERMEDIATE_LABELS[key] ?? key}>
            {intermediateValue(value)}
          </Fact>
        ))}
        <Fact label="Сумма строки">{formatPreciseMoney(a.amount)}</Fact>
      </SimpleGrid>

      <div>
        <Text size="xs" c="dimmed" mb={4}>
          Хэш набора событий, SHA-256. Тот же набор событий всегда даёт тот же хэш
        </Text>
        <CopyableCode code={a.events_hash} what="хэш" />
      </div>

      <Text size="sm">
        <Anchor component={Link} to={`/journal?month=${period}`}>
          События за этот месяц в журнале
        </Anchor>
      </Text>
    </Stack>
  )
}
