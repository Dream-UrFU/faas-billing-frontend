import { Anchor, Group, Select, SimpleGrid, Skeleton, Stack, Text } from '@mantine/core'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { ApiError } from '../../shared/api/client'
import { endpoints } from '../../shared/api/endpoints'
import { formatDate, formatMonth } from '../../shared/lib/format'
import { isMonthKey, monthKey, periodOfMonth, recentMonths } from '../../shared/lib/period'
import { PageHeader } from '../../shared/ui/PageHeader'
import { Panel } from '../../shared/ui/Panel'
import { QueryError } from '../../shared/ui/QueryError'
import { UsageChart, UsageChartSkeleton } from '../dashboard/UsageChart'
import { FunctionEvents } from './FunctionEvents'
import { FunctionStats } from './FunctionStats'

/** Эндпоинт 11 читает сырые события: контракт просит не опрашивать чаще раза в 30 секунд. */
const DETAIL_POLL_MS = 30_000

/**
 * W2. Детализация функции за месяц: карточки, вызовы по дням, последние события.
 * Месяц не длиннее 31 дня — это ограничение эндпоинта 11.
 */
export function FunctionDetailPage() {
  const { id = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const [current] = useState(() => monthKey(new Date()))
  const raw = params.get('month')
  const month = isMonthKey(raw) && raw <= current ? raw : current
  const period = useMemo(() => periodOfMonth(month), [month])
  const isCurrent = month === current

  const months = useMemo(
    () => recentMonths(12).map((m) => ({ value: m, label: formatMonth(m) })),
    [],
  )

  const detail = useQuery({
    queryKey: ['functions', id, 'detail', period],
    queryFn: ({ signal }) => endpoints.functionDetail(id, period, signal),
    refetchInterval: isCurrent ? DETAIL_POLL_MS : false,
    placeholderData: keepPreviousData,
  })
  const series = useQuery({
    queryKey: ['usage', 'timeseries', 'day', { ...period, function_id: id }],
    queryFn: ({ signal }) =>
      endpoints.usageTimeseries({ ...period, function_id: id, granularity: 'day' }, signal),
    placeholderData: keepPreviousData,
  })

  if (detail.error instanceof ApiError && detail.error.status === 404) {
    return (
      <>
        <PageHeader title="Функция не найдена" />
        <Text>
          Такой функции нет.{' '}
          <Anchor component={Link} to="/functions">
            Вернуться к списку функций
          </Anchor>
        </Text>
      </>
    )
  }

  const fn = detail.data
  const query = `function=${id}${isCurrent ? '' : `&month=${month}`}`

  return (
    <>
      <PageHeader
        title={fn ? fn.name : 'Функция'}
        description={
          fn &&
          `Тариф ${fn.plan.name}${fn.plan.version !== null ? ` v${fn.plan.version}` : ''}, подключена ${formatDate(fn.created_at)}`
        }
        actions={
          <Group gap="md" align="flex-end">
            <Anchor component={Link} to="/functions" size="sm" mb={8}>
              Все функции
            </Anchor>
            <Select
              label="Месяц"
              data={months}
              value={month}
              onChange={(value) =>
                value && setParams(value === current ? {} : { month: value }, { replace: true })
              }
              allowDeselect={false}
              w={180}
            />
          </Group>
        }
      />

      <Stack gap="lg">
        {detail.isError ? (
          <QueryError
            title="Не удалось загрузить функцию"
            error={detail.error}
            onRetry={() => detail.refetch()}
          />
        ) : fn ? (
          <FunctionStats stats={fn.stats} />
        ) : (
          <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }} aria-hidden>
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} h={100} radius="md" />
            ))}
          </SimpleGrid>
        )}

        <Panel title="Вызовы по дням">
          {series.isError ? (
            <QueryError
              title="Не удалось загрузить график"
              error={series.error}
              onRetry={() => series.refetch()}
            />
          ) : series.data ? (
            <UsageChart points={series.data.points} />
          ) : (
            <UsageChartSkeleton />
          )}
        </Panel>

        <Panel
          title="Последние события"
          aside={
            <Group gap="md">
              <Anchor component={Link} to={`/journal?${query}`} size="sm">
                Дубли и отказы в журнале
              </Anchor>
              <Anchor component={Link} to={`/?${query}`} size="sm">
                На дашборде
              </Anchor>
            </Group>
          }
        >
          <FunctionEvents functionId={id} period={period} />
        </Panel>
      </Stack>
    </>
  )
}
