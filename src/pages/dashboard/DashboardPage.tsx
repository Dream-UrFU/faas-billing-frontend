import { Alert, Button, Paper, SimpleGrid, Skeleton, Stack, Text } from '@mantine/core'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { endpoints } from '../../shared/api/endpoints'
import {
  formatInteger,
  formatMoney,
  formatMs,
  formatPercent,
  formatPreciseMoney,
  formatQuantity,
} from '../../shared/lib/format'
import { monthPeriod } from '../../shared/lib/period'
import { PageHeader } from '../../shared/ui/PageHeader'
import { WipNotice } from '../../shared/ui/WipNotice'

/** Как часто дашборд опрашивает сводку (A3: данные отстают на секунды). */
const POLL_MS = 5000

interface StatProps {
  label: string
  value: string
  hint: string
}

function Stat({ label, value, hint }: StatProps) {
  return (
    <Paper withBorder p="md">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Text fz={28} fw={600} lh={1.2} mt={4} className="numeric">
        {value}
      </Text>
      <Text size="xs" c="dimmed" mt={4} className="numeric">
        {hint}
      </Text>
    </Paper>
  )
}

export function DashboardPage() {
  // Период фиксируем при входе на экран, иначе ключ запроса менялся бы на каждом рендере.
  const [period] = useState(() => monthPeriod(new Date()))
  const summary = useQuery({
    queryKey: ['usage', 'summary', period],
    queryFn: ({ signal }) => endpoints.usageSummary(period, signal),
    refetchInterval: POLL_MS,
  })

  return (
    <>
      <PageHeader title="Дашборд" description="Потребление и начисления за текущий месяц" />

      {summary.isError ? (
        <Alert color="red" title="Не удалось загрузить сводку" mb="lg">
          <Stack gap="xs" align="flex-start">
            <Text size="sm">{summary.error.message}</Text>
            <Button size="xs" variant="default" onClick={() => summary.refetch()}>
              Повторить
            </Button>
          </Stack>
        </Alert>
      ) : (
        <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }} mb="lg" aria-busy={summary.isPending}>
          {summary.isPending ? (
            Array.from({ length: 4 }, (_, i) => <Skeleton key={i} h={110} radius="md" />)
          ) : (
            <>
              <Stat
                label="Вызовы"
                value={formatInteger(summary.data.calls)}
                hint={
                  summary.data.calls_change_pct === null
                    ? 'нет данных за прошлый период'
                    : `${formatPercent(summary.data.calls_change_pct, { signed: true })} к прошлому периоду`
                }
              />
              <Stat
                label="Время исполнения"
                value={formatMs(summary.data.duration_ms_sum)}
                hint={
                  summary.data.duration_ms_avg === null
                    ? 'вызовов пока нет'
                    : `в среднем ${formatMs(summary.data.duration_ms_avg)}`
                }
              />
              <Stat
                label="ГБ·с памяти"
                value={formatQuantity(summary.data.gb_seconds)}
                hint={`vCPU·с: ${formatQuantity(summary.data.vcpu_seconds)}`}
              />
              <Stat
                label="Начислено"
                value={formatMoney(summary.data.cost_total)}
                hint={`точно: ${formatPreciseMoney(summary.data.cost_total)}`}
              />
            </>
          )}
        </SimpleGrid>
      )}

      <WipNotice
        wireframe="W1"
        items={[
          'график потребления по дням',
          'структура стоимости: вызовы, время, память, CPU, cold start',
          'топ функций по стоимости',
          'фильтры периода и функции',
        ]}
      />
    </>
  )
}
