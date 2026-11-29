import {
  Anchor,
  CloseButton,
  Group,
  SegmentedControl,
  Select,
  Skeleton,
  Stack,
  Table,
  Text,
  TextInput,
} from '@mantine/core'
import { IconSearch } from '@tabler/icons-react'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { endpoints } from '../../shared/api/endpoints'
import { StatusBadge } from '../../shared/ui/StatusBadge'
import { formatMonth, formatTimestamp } from '../../shared/lib/format'
import { recentMonths } from '../../shared/lib/period'
import { LoadMore } from '../../shared/ui/LoadMore'
import { QueryError } from '../../shared/ui/QueryError'
import { dashboardQueries } from '../dashboard/queries'
import { reasonCodeLabel, STATUS_OPTIONS, statusBadge } from './labels'
import { RELATIVE_RANGES, type JournalFilterPatch, type JournalFilters } from './useJournalFilters'

const PAGE_SIZE = 50
/** Скользящее окно обновляем, чтобы новые события и дубли появлялись сами. */
const POLL_MS = 10_000

interface EventsTabProps {
  filters: JournalFilters
  onChange: (patch: JournalFilterPatch) => void
}

/** Вкладка «События»: судьба каждого пришедшего события (эндпоинт 15). */
export function EventsTab({ filters, onChange }: EventsTabProps) {
  const functions = useQuery(dashboardQueries.functions())
  const [search, setSearch] = useState(filters.invocationId ?? '')

  const ranges = useMemo(
    () => [
      ...Object.entries(RELATIVE_RANGES).map(([value, r]) => ({ value, label: r.label })),
      ...recentMonths(12).map((m) => ({ value: m, label: formatMonth(m) })),
    ],
    [],
  )

  const params = {
    ...filters.period,
    status: filters.status ?? undefined,
    function_id: filters.functionId ?? undefined,
    invocation_id: filters.invocationId ?? undefined,
  }

  // Курсор живёт вместе с фильтрами: при смене фильтра ключ другой, пагинация с начала.
  const events = useInfiniteQuery({
    queryKey: ['events', params],
    queryFn: ({ pageParam, signal }) =>
      endpoints.events({ ...params, limit: PAGE_SIZE, cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
    refetchInterval: filters.live ? POLL_MS : false,
  })
  const items = events.data?.pages.flatMap((p) => p.items) ?? []

  /** Все события одного вызова: принятое и его повторы. Видно, что дубль не учтён второй раз. */
  function showInvocation(id: string) {
    setSearch(id)
    onChange({ invocation: id, status: null })
  }

  return (
    <Stack gap="md">
      <Group gap="sm" align="flex-end">
        <Select
          label="Период"
          data={ranges}
          value={filters.range}
          onChange={(value) => value && onChange({ range: value })}
          allowDeselect={false}
          w={170}
        />
        <Select
          label="Функция"
          data={[
            { value: 'all', label: 'Все функции' },
            ...(functions.data?.items.map((f) => ({ value: f.id, label: f.name })) ?? []),
          ]}
          value={filters.functionId ?? 'all'}
          onChange={(value) => onChange({ function: value === 'all' ? null : value })}
          allowDeselect={false}
          searchable
          w={200}
        />
        <search>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              onChange({ invocation: search.trim() || null })
            }}
          >
            <TextInput
              label="invocation_id"
              placeholder="Точный id и Enter"
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
              leftSection={<IconSearch size={16} stroke={1.75} aria-hidden />}
              rightSection={
                search ? (
                  <CloseButton
                    aria-label="Сбросить поиск"
                    onClick={() => {
                      setSearch('')
                      onChange({ invocation: null })
                    }}
                  />
                ) : null
              }
              classNames={{ input: 'mono' }}
              autoComplete="off"
              spellCheck={false}
              w={220}
            />
          </form>
        </search>
      </Group>

      <SegmentedControl
        aria-label="Статус события"
        data={STATUS_OPTIONS}
        value={filters.status ?? 'all'}
        onChange={(value) => onChange({ status: value === 'all' ? null : value })}
        w="fit-content"
      />

      {events.isError ? (
        <QueryError
          title="Не удалось загрузить журнал"
          error={events.error}
          onRetry={() => events.refetch()}
        />
      ) : !events.data ? (
        <Skeleton h={280} radius="md" aria-hidden />
      ) : items.length === 0 ? (
        <Text size="sm" c="dimmed" py="md">
          Под эти фильтры событий нет. Попробуйте период побольше или другой статус.
        </Text>
      ) : (
        <>
          <Table.ScrollContainer minWidth={760}>
            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Получено, UTC</Table.Th>
                  <Table.Th>Статус</Table.Th>
                  <Table.Th>invocation_id</Table.Th>
                  <Table.Th>Функция</Table.Th>
                  <Table.Th>Причина</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {items.map((e, i) => {
                  const badge = statusBadge(e)
                  return (
                    <Table.Tr key={`${e.received_at}-${e.invocation_id}-${i}`}>
                      <Table.Td style={{ whiteSpace: 'nowrap' }}>
                        {formatTimestamp(e.received_at)}
                      </Table.Td>
                      <Table.Td>
                        <StatusBadge color={badge.color}>{badge.label}</StatusBadge>
                      </Table.Td>
                      <Table.Td>
                        {e.invocation_id === null ? (
                          <Text span c="dimmed" size="sm">
                            не прочитан
                          </Text>
                        ) : filters.invocationId ? (
                          <span className="mono">{e.invocation_id}</span>
                        ) : (
                          <Anchor
                            component="button"
                            type="button"
                            className="mono"
                            aria-label={`${e.invocation_id}: показать все события с этим id`}
                            title="Показать все события с этим id"
                            onClick={() => showInvocation(e.invocation_id!)}
                          >
                            {e.invocation_id}
                          </Anchor>
                        )}
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: 'nowrap' }}>
                        <Anchor
                          component={Link}
                          to={`/functions/${e.function_id}`}
                          className="mono"
                        >
                          {e.function_name}
                        </Anchor>
                      </Table.Td>
                      <Table.Td>
                        {e.reason ? (
                          <>
                            <Text span size="sm">
                              {e.reason}
                            </Text>
                            {e.reason_code && (
                              <Text span size="xs" c="dimmed" ml="xs">
                                {reasonCodeLabel(e.reason_code)}
                              </Text>
                            )}
                          </>
                        ) : (
                          <Text span c="dimmed" size="sm">
                            учтено в счёте
                          </Text>
                        )}
                      </Table.Td>
                    </Table.Tr>
                  )
                })}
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
      )}
    </Stack>
  )
}
