import { Anchor, Skeleton, Table, Text } from '@mantine/core'
import { useInfiniteQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { endpoints } from '../../shared/api/endpoints'
import { formatDateTime } from '../../shared/lib/format'
import { LoadMore } from '../../shared/ui/LoadMore'
import { QueryError } from '../../shared/ui/QueryError'

/**
 * Вкладка «Изменения тарифов» (эндпоинт 16): кто и когда создал версию тарифа.
 * В MVP один тип записи. Неизвестные action пропускаем, как требует контракт.
 */
export function AuditTab() {
  const log = useInfiniteQuery({
    queryKey: ['audit-log'],
    queryFn: ({ pageParam, signal }) =>
      endpoints.auditLog({ limit: 50, cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
  })
  const all = log.data?.pages.flatMap((p) => p.items) ?? []
  const items = all.filter((e) => e.action === 'plan_version_created')

  if (log.isError) {
    return (
      <QueryError
        title="Не удалось загрузить изменения тарифов"
        error={log.error}
        onRetry={() => log.refetch()}
      />
    )
  }
  if (!log.data) return <Skeleton h={200} radius="md" aria-hidden />
  if (items.length === 0) {
    return (
      <Text size="sm" c="dimmed" py="md">
        Тарифы ещё не менялись.
      </Text>
    )
  }

  return (
    <>
      <Table.ScrollContainer minWidth={600}>
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Когда</Table.Th>
              <Table.Th>Кто</Table.Th>
              <Table.Th>Изменение</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {items.map((e) => (
              <Table.Tr key={`${e.ts}-${e.plan.id}-${e.to_version}`}>
                <Table.Td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(e.ts)}</Table.Td>
                <Table.Td className="mono">{e.actor}</Table.Td>
                <Table.Td>
                  {e.from_version === null ? 'Создан тариф ' : 'Новая версия тарифа '}
                  <Anchor component={Link} to={`/plans/${e.plan.id}`}>
                    {e.plan.name}
                  </Anchor>
                  {e.from_version === null
                    ? `, версия v${e.to_version}`
                    : `: v${e.from_version} → v${e.to_version}`}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
      <LoadMore
        hasMore={log.hasNextPage}
        loading={log.isFetchingNextPage}
        shown={items.length}
        onLoad={() => log.fetchNextPage()}
      />
    </>
  )
}
