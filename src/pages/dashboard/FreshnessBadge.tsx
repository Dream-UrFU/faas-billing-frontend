import { Group, Text } from '@mantine/core'
import { useEffect, useState } from 'react'
import { formatAgo } from '../../shared/lib/format'
import classes from './FreshnessBadge.module.css'

interface FreshnessBadgeProps {
  /** Время обработки последнего события, null — событий ещё не было. */
  updatedAt: string | null
  /** Дашборд опрашивает API: показываем точку «live». */
  live: boolean
}

/**
 * «Обновлено 3 секунды назад · live». Не live-регион: объявлять это каждые
 * несколько секунд скринридеру было бы шумом, текст читается по запросу.
 */
export function FreshnessBadge({ updatedAt, live }: FreshnessBadgeProps) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!live) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [live])

  return (
    <Group gap={6} wrap="nowrap">
      {live && <span className={classes.dot} aria-hidden />}
      <Text size="sm" c="dimmed" className="numeric">
        {updatedAt
          ? `Последнее событие обработано ${formatAgo(updatedAt, now)}`
          : 'Событий ещё не было'}
        {live && ' · обновляется автоматически'}
      </Text>
    </Group>
  )
}
