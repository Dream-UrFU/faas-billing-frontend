import { Anchor, Grid, Stack, Text } from '@mantine/core'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { formatMonth } from '../../shared/lib/format'
import { PageHeader } from '../../shared/ui/PageHeader'
import { Panel } from '../../shared/ui/Panel'
import { QueryError } from '../../shared/ui/QueryError'
import { CostStructure, CostStructureSkeleton } from './CostStructure'
import { DashboardFilters } from './DashboardFilters'
import { FreshnessBadge } from '../../shared/ui/FreshnessBadge'
import { dashboardQueries } from './queries'
import { SummaryCards, SummaryCardsSkeleton } from './SummaryCards'
import { TopFunctions, TopFunctionsSkeleton } from './TopFunctions'
import { UsageChart, UsageChartSkeleton } from './UsageChart'
import { useDashboardFilters } from './useDashboardFilters'

/** W1. Дашборд потребления: сводка, график по дням, структура стоимости, топ функций. */
export function DashboardPage() {
  const [filters, setFilters] = useDashboardFilters()
  const summary = useQuery(dashboardQueries.summary(filters))
  const timeseries = useQuery(dashboardQueries.timeseries(filters))
  const top = useQuery(dashboardQueries.topFunctions(filters))

  return (
    <>
      <PageHeader
        title="Дашборд"
        description={`Потребление и начисления за ${formatMonth(filters.month)}`}
        actions={<DashboardFilters filters={filters} onChange={setFilters} />}
      />

      <Stack gap="lg">
        {summary.data && (
          <FreshnessBadge updatedAt={summary.data.updated_at} live={filters.isCurrentMonth} />
        )}

        {summary.isError ? (
          <QueryError
            title="Не удалось загрузить сводку"
            error={summary.error}
            onRetry={() => summary.refetch()}
          />
        ) : summary.data ? (
          <SummaryCards summary={summary.data} />
        ) : (
          <SummaryCardsSkeleton />
        )}

        {summary.data?.calls === 0 && filters.isCurrentMonth && (
          <Text size="sm">
            В этом месяце вызовов ещё не было.{' '}
            <Anchor component={Link} to="/functions/new">
              Подключите функцию
            </Anchor>
            , и данные появятся через несколько секунд после первого события.
          </Text>
        )}

        <Grid gap="lg">
          <Grid.Col span={{ base: 12, md: 8 }}>
            <Panel title="Потребление по дням">
              {timeseries.isError ? (
                <QueryError
                  title="Не удалось загрузить график"
                  error={timeseries.error}
                  onRetry={() => timeseries.refetch()}
                />
              ) : timeseries.data ? (
                <UsageChart points={timeseries.data.points} />
              ) : (
                <UsageChartSkeleton />
              )}
            </Panel>
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 4 }}>
            <Panel title="Структура стоимости">
              {summary.isError ? (
                <Text size="sm" c="dimmed">
                  Нет данных: сводка не загрузилась.
                </Text>
              ) : summary.data ? (
                <CostStructure
                  breakdown={summary.data.cost_breakdown}
                  total={summary.data.cost_total}
                />
              ) : (
                <CostStructureSkeleton />
              )}
            </Panel>
          </Grid.Col>
        </Grid>

        {!filters.functionId && (
          <Panel title="Топ функций по стоимости">
            {top.isError ? (
              <QueryError
                title="Не удалось загрузить топ функций"
                error={top.error}
                onRetry={() => top.refetch()}
              />
            ) : top.data ? (
              <TopFunctions items={top.data.items} />
            ) : (
              <TopFunctionsSkeleton />
            )}
          </Panel>
        )}
      </Stack>
    </>
  )
}
