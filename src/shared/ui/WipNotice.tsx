import { Alert, List, Text } from '@mantine/core'
import { IconTools } from '@tabler/icons-react'

interface WipNoticeProps {
  /** Номер вайрфрейма, например "W3". */
  wireframe: string
  /** Что появится на экране. */
  items: string[]
}

/** Заглушка для экрана, который ещё не свёрстан. Удалить вместе с последним экраном. */
export function WipNotice({ wireframe, items }: WipNoticeProps) {
  return (
    <Alert
      variant="light"
      color="ink"
      icon={<IconTools size={20} stroke={1.75} aria-hidden />}
      title={`Экран в работе, макет ${wireframe}`}
    >
      <Text size="sm" mb="xs">
        Здесь будет:
      </Text>
      <List size="sm" spacing={4}>
        {items.map((item) => (
          <List.Item key={item}>{item}</List.Item>
        ))}
      </List>
    </Alert>
  )
}
