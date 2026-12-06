import { Anchor, Button, Paper, Skeleton, Table, Text } from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { endpoints } from '../../shared/api/endpoints'
import { formatDate } from '../../shared/lib/format'
import { useRole } from '../../shared/session/roles'
import { LoadMore } from '../../shared/ui/LoadMore'
import { PageHeader } from '../../shared/ui/PageHeader'
import { QueryError } from '../../shared/ui/QueryError'

/** Раздел «Функции»: список подключённых функций (эндпоинт 4), от новых к старым. */
export function FunctionsPage() {
  const { canConnect } = useRole()
  const list = useInfiniteQuery({
    queryKey: ['functions', 'pages'],
    queryFn: ({ pageParam, signal }) =>
      endpoints.functions({ limit: 50, cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
  })
  const items = list.data?.pages.flatMap((p) => p.items) ?? []

  return (
    <>
      <PageHeader
        title="Функции"
        description="Функции, которые присылают события вызовов в биллинг"
        actions={
          canConnect && (
            <Button
              component={Link}
              to="/functions/new"
              leftSection={<IconPlus size={16} stroke={1.75} aria-hidden />}
            >
              Подключить функцию
            </Button>
          )
        }
      />

      {list.isError ? (
        <QueryError
          title="Не удалось загрузить функции"
          error={list.error}
          onRetry={() => list.refetch()}
        />
      ) : !list.data ? (
        <Skeleton h={200} radius="md" aria-hidden />
      ) : items.length === 0 ? (
        <Paper withBorder p="xl">
          <Text mb={canConnect ? 'md' : 0}>
            {canConnect
              ? 'Функций пока нет. Подключите первую, и сюда начнут приходить вызовы.'
              : 'Функций пока нет.'}
          </Text>
          {canConnect && (
            <Button component={Link} to="/functions/new">
              Подключить функцию
            </Button>
          )}
        </Paper>
      ) : (
        <Paper withBorder p="md">
          <Table.ScrollContainer minWidth={520}>
            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Функция</Table.Th>
                  <Table.Th>Тариф</Table.Th>
                  <Table.Th>Подключена</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {items.map((fn) => (
                  <Table.Tr key={fn.id}>
                    <Table.Td>
                      <Anchor component={Link} to={`/functions/${fn.id}`} className="mono">
                        {fn.name}
                      </Anchor>
                    </Table.Td>
                    <Table.Td>
                      <Anchor component={Link} to={`/plans/${fn.plan.id}`} c="inherit">
                        {fn.plan.name}
                      </Anchor>
                      {fn.plan.version !== null ? ` v${fn.plan.version}` : ' (ещё не действует)'}
                    </Table.Td>
                    <Table.Td>{formatDate(fn.created_at)}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
          <LoadMore
            hasMore={list.hasNextPage}
            loading={list.isFetchingNextPage}
            shown={items.length}
            onLoad={() => list.fetchNextPage()}
          />
        </Paper>
      )}
    </>
  )
}
