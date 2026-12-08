import { BarChart } from '@mantine/charts'
import { Skeleton, Text, VisuallyHidden } from '@mantine/core'
import type { UsagePoint } from '../../shared/api/types'
import { formatDay, formatInteger, formatPreciseMoney } from '../../shared/lib/format'
import { CALLS_COLOR } from './costParts'

interface UsageChartProps {
  points: UsagePoint[]
}

export function UsageChartSkeleton() {
  return <Skeleton h={240} radius="md" aria-hidden />
}

/**
 * «Потребление по дням»: вызовы по суткам UTC. Пустые дни бэкенд отдаёт с нулями,
 * поэтому столбики стоят на своих местах. Для скринридера рядом скрытая таблица.
 */
export function UsageChart({ points }: UsageChartProps) {
  const data = points.map((p) => ({ day: formatDay(p.bucket_ts), calls: p.calls }))
  const first = points[0]
  const last = points.at(-1)

  return (
    <>
      <BarChart
        h={240}
        data={data}
        dataKey="day"
        series={[{ name: 'calls', label: 'Вызовы', color: CALLS_COLOR }]}
        valueFormatter={formatInteger}
        tickLine="none"
        gridAxis="x"
        maxBarWidth={24}
        tooltipAnimationDuration={0}
        xAxisProps={{ interval: 'preserveStartEnd', minTickGap: 16 }}
        // График скрыт от скринридера (рядом таблица), поэтому и фокус в него не нужен.
        accessibilityLayer={false}
        aria-hidden
      />
      {first && last && (
        <Text size="xs" c="dimmed" mt="xs">
          {formatDay(first.bucket_ts)} → {formatDay(last.bucket_ts)}, сутки по UTC
        </Text>
      )}
      <VisuallyHidden>
        <table>
          <caption>Вызовы и стоимость по дням</caption>
          <thead>
            <tr>
              <th scope="col">День</th>
              <th scope="col">Вызовы</th>
              <th scope="col">Стоимость</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.bucket_ts}>
                <th scope="row">{formatDay(p.bucket_ts)}</th>
                <td>{formatInteger(p.calls)}</td>
                <td>{formatPreciseMoney(p.cost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </VisuallyHidden>
    </>
  )
}
