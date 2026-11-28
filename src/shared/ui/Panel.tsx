import { Group, Paper, Title } from '@mantine/core'
import { useId, type ReactNode } from 'react'

interface PanelProps {
  title: string
  /** Подпись или действие справа от заголовка. */
  aside?: ReactNode
  children: ReactNode
}

/** Блок страницы с заголовком второго уровня: по ним скринридер ходит по экрану. */
export function Panel({ title, aside, children }: PanelProps) {
  const titleId = useId()
  return (
    <Paper withBorder p="md" component="section" aria-labelledby={titleId}>
      <Group justify="space-between" align="baseline" mb="md" gap="sm">
        <Title order={2} size="h3" id={titleId}>
          {title}
        </Title>
        {aside}
      </Group>
      {children}
    </Paper>
  )
}
