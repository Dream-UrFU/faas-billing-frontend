import { Anchor, Skeleton, Table, Text } from '@mantine/core'
import { Link } from 'react-router'
import type { TopFunction } from '../../shared/api/types'
import { formatInteger, formatPercent, formatPreciseMoney } from '../../shared/lib/format'

export function TopFunctionsSkeleton() {
  return <Skeleton h={160} radius="md" aria-hidden />
}

/** «Топ функций по стоимости»: имя ведёт на детализацию функции (W2). */
export function TopFunctions({ items }: { items: TopFunction[] }) {
  if (!items.length) {
    return (
      <Text size="sm" c="dimmed">
        За этот период вызовов не было.
      </Text>
    )
  }

  return (
    <Table.ScrollContainer minWidth={520}>
      <Table>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Функция</Table.Th>
            <Table.Th ta="right">Вызовы</Table.Th>
            <Table.Th ta="right">Cold start</Table.Th>
            <Table.Th ta="right">Стоимость</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {items.map((fn) => (
            <Table.Tr key={fn.function_id}>
              <Table.Td>
                <Anchor component={Link} to={`/functions/${fn.function_id}`} className="mono">
                  {fn.name}
                </Anchor>
              </Table.Td>
              <Table.Td ta="right">{formatInteger(fn.calls)}</Table.Td>
              <Table.Td ta="right">
                {fn.cold_start_pct === null ? '—' : formatPercent(fn.cold_start_pct)}
              </Table.Td>
              <Table.Td ta="right">{formatPreciseMoney(fn.cost)}</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  )
}
