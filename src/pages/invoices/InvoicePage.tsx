import { Alert, Anchor, Group, Paper, Select, Skeleton, Stack, Text } from '@mantine/core'
import { IconInfoCircle } from '@tabler/icons-react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { endpoints } from '../../shared/api/endpoints'
import { formatMonth } from '../../shared/lib/format'
import { isMonthKey, monthKey, recentMonths } from '../../shared/lib/period'
import { FreshnessBadge } from '../../shared/ui/FreshnessBadge'
import { StatusBadge } from '../../shared/ui/StatusBadge'
import { PageHeader } from '../../shared/ui/PageHeader'
import { Panel } from '../../shared/ui/Panel'
import { QueryError } from '../../shared/ui/QueryError'
import { InvoiceTable } from './InvoiceTable'

/** Открытый счёт меняется вместе с потреблением, опрашиваем его как дашборд. */
const POLL_MS = 5000

/**
 * W5. Счёт за месяц (GET /v1/invoices/{period}). Счёт не хранится, а считается
 * при запросе, поэтому закрытый месяц тоже может измениться: опоздавшее событие
 * (до 30 дней) попадает в месяц своего start_ts.
 */
export function InvoicePage() {
  const navigate = useNavigate()
  const params = useParams()
  const [current] = useState(() => monthKey(new Date()))
  const period = isMonthKey(params.period) && params.period <= current ? params.period : current
  const isCurrent = period === current

  const months = useMemo(
    () => recentMonths(12).map((m) => ({ value: m, label: formatMonth(m) })),
    [],
  )

  const invoice = useQuery({
    queryKey: ['invoices', period],
    queryFn: ({ signal }) => endpoints.invoice(period, signal),
    refetchInterval: isCurrent ? POLL_MS : false,
    placeholderData: keepPreviousData,
  })
  const data = invoice.data?.period === period ? invoice.data : undefined

  return (
    <>
      <PageHeader
        title={`Счёт за ${formatMonth(period)}`}
        description="Расчётный месяц по UTC, суммы с точностью до 4 знаков"
        actions={
          <Select
            label="Месяц"
            data={months}
            value={period}
            onChange={(value) =>
              value && void navigate(value === current ? '/invoices' : `/invoices/${value}`)
            }
            allowDeselect={false}
            w={{ base: 180, sm: 200 }}
          />
        }
      />

      <Stack gap="lg">
        {data && (
          <Group gap="md">
            <StatusBadge color={data.status === 'open' ? 'blue' : 'gray'} size="lg">
              {data.status === 'open' ? 'Открыт' : 'Закрыт'}
            </StatusBadge>
            <FreshnessBadge updatedAt={data.updated_at} live={isCurrent} />
          </Group>
        )}

        {data?.status === 'open' && (
          <Text size="sm" c="dimmed">
            Счёт открыт до конца месяца: суммы растут вместе с потреблением.
          </Text>
        )}
        {data?.status === 'closed' && (
          <Alert
            color="ink"
            variant="light"
            icon={<IconInfoCircle size={20} stroke={1.75} aria-hidden />}
          >
            Месяц закончился, но счёт ещё может немного измениться: событие, которое пришло с
            опозданием до 30 дней, попадает в месяц своего вызова.
          </Alert>
        )}

        {invoice.isError ? (
          <QueryError
            title="Не удалось загрузить счёт"
            error={invoice.error}
            onRetry={() => invoice.refetch()}
          />
        ) : !data ? (
          <Skeleton h={320} radius="md" aria-hidden />
        ) : data.lines.length === 0 ? (
          <Paper withBorder p="xl">
            <Text>
              За {formatMonth(period)} вызовов не было, счёт пустой.{' '}
              <Anchor component={Link} to="/functions/new">
                Подключить функцию
              </Anchor>
            </Text>
          </Paper>
        ) : (
          <Panel
            title="Позиции счёта"
            aside={
              <Text size="sm" c="dimmed">
                Раскройте строку, чтобы проверить расчёт
              </Text>
            }
          >
            <InvoiceTable invoice={data} />
          </Panel>
        )}
      </Stack>
    </>
  )
}
