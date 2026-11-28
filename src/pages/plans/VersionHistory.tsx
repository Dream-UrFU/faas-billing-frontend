import { Badge, Button, Table, Text, VisuallyHidden } from '@mantine/core'
import type { PlanVersion, PlanVersionStatus } from '../../shared/api/types'
import { formatDateTime } from '../../shared/lib/format'

const STATUS: Record<PlanVersionStatus, { label: string; color: string; variant: string }> = {
  scheduled: { label: 'запланирована', color: 'blue', variant: 'light' },
  active: { label: 'действует', color: 'green', variant: 'light' },
  archived: { label: 'в архиве', color: 'gray', variant: 'outline' },
}

const COLD_START: Record<string, string> = {
  free: 'не тарифицируется',
  as_duration: 'как обычное время',
  separate_rate: 'отдельная ставка',
}

interface VersionHistoryProps {
  versions: PlanVersion[]
  /** Подставить ставки версии в форму. */
  onUse: (version: PlanVersion) => void
}

/** «История версий»: от новой к старой, версии неизменяемы. */
export function VersionHistory({ versions, onUse }: VersionHistoryProps) {
  return (
    <Table.ScrollContainer minWidth={640}>
      <Table>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Версия</Table.Th>
            <Table.Th>Действует с</Table.Th>
            <Table.Th>Округление</Table.Th>
            <Table.Th>Cold start</Table.Th>
            <Table.Th>Создал</Table.Th>
            <Table.Th>
              <VisuallyHidden>Действие</VisuallyHidden>
            </Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {versions.map((v) => {
            const status = STATUS[v.status] ?? STATUS.archived
            return (
              <Table.Tr key={v.version}>
                <Table.Td>
                  <Text span fw={600} mr="xs">
                    v{v.version}
                  </Text>
                  <Badge color={status.color} variant={status.variant} size="sm">
                    {status.label}
                  </Badge>
                </Table.Td>
                <Table.Td>{formatDateTime(v.valid_from)}</Table.Td>
                <Table.Td>
                  {v.rounding_ms} мс, мин. {v.min_duration_ms} мс
                </Table.Td>
                <Table.Td>{COLD_START[v.cold_start_policy] ?? v.cold_start_policy}</Table.Td>
                <Table.Td>{v.created_by}</Table.Td>
                <Table.Td ta="right">
                  <Button size="compact-sm" variant="subtle" onClick={() => onUse(v)}>
                    Взять ставки v{v.version}
                  </Button>
                </Table.Td>
              </Table.Tr>
            )
          })}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  )
}
