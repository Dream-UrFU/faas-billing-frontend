import { Skeleton, Table, Text } from '@mantine/core'
import { useInfiniteQuery } from '@tanstack/react-query'
import { endpoints } from '../../shared/api/endpoints'
import { StatusBadge } from '../../shared/ui/StatusBadge'
import { formatEventCost, formatInteger, formatTimestamp } from '../../shared/lib/format'
import type { Period } from '../../shared/lib/period'
import { LoadMore } from '../../shared/ui/LoadMore'
import { QueryError } from '../../shared/ui/QueryError'

interface FunctionEventsProps {
  functionId: string
  period: Period
}

/**
 * «Последние события» W2: принятые и посчитанные вызовы функции (эндпоинт 6).
 * Дубли и отказы здесь не показываются, они в журнале.
 */
export function FunctionEvents({ functionId, period }: FunctionEventsProps) {
  const events = useInfiniteQuery({
    queryKey: ['functions', functionId, 'events', period],
    queryFn: ({ pageParam, signal }) =>
      endpoints.functionEvents(functionId, { ...period, limit: 50, cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
  })
  const items = events.data?.pages.flatMap((p) => p.items) ?? []

  if (events.isError) {
    return (
      <QueryError
        title="Не удалось загрузить события"
        error={events.error}
        onRetry={() => events.refetch()}
      />
    )
  }
  if (!events.data) return <Skeleton h={240} radius="md" aria-hidden />
  if (items.length === 0) {
    return (
      <Text size="sm" c="dimmed">
        За этот период принятых событий нет.
      </Text>
    )
  }

  return (
    <>
      <Table.ScrollContainer
        minWidth={860}
        type="native"
        // В таблице нет ссылок и кнопок: без tabIndex её прокрутку не достать с клавиатуры.
        tabIndex={0}
        aria-label="Последние события, прокрутка по горизонтали"
      >
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>invocation_id</Table.Th>
              <Table.Th>Начало, UTC</Table.Th>
              <Table.Th ta="right">Длительность, мс</Table.Th>
              <Table.Th ta="right">Init, мс</Table.Th>
              <Table.Th ta="right">Память</Table.Th>
              <Table.Th ta="right">vCPU</Table.Th>
              <Table.Th>Вызов</Table.Th>
              <Table.Th ta="right">Тариф</Table.Th>
              <Table.Th ta="right">Стоимость</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {items.map((e) => (
              <Table.Tr key={e.invocation_id}>
                <Table.Td className="mono">{e.invocation_id}</Table.Td>
                <Table.Td style={{ whiteSpace: 'nowrap' }}>{formatTimestamp(e.start_ts)}</Table.Td>
                <Table.Td ta="right">{formatInteger(e.duration_ms)}</Table.Td>
                <Table.Td ta="right">
                  {e.cold_start ? (
                    <StatusBadge color="blue" size="sm">
                      cold {formatInteger(e.init_ms)}
                    </StatusBadge>
                  ) : (
                    <Text span c="dimmed" size="sm">
                      —
                    </Text>
                  )}
                </Table.Td>
                <Table.Td ta="right">{formatInteger(e.memory_mb)} МБ</Table.Td>
                <Table.Td ta="right">{String(e.vcpu).replace('.', ',')}</Table.Td>
                <Table.Td>
                  {e.status === 'ok' ? (
                    'успешно'
                  ) : (
                    <Text
                      span
                      c="red.9"
                      size="sm"
                      title="Вызовы с ошибкой тарифицируются как обычные"
                    >
                      ошибка
                    </Text>
                  )}
                </Table.Td>
                <Table.Td ta="right">v{e.plan_version}</Table.Td>
                <Table.Td ta="right">{formatEventCost(e.cost)}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
      <LoadMore
        hasMore={events.hasNextPage}
        loading={events.isFetchingNextPage}
        shown={items.length}
        onLoad={() => events.fetchNextPage()}
      />
    </>
  )
}
