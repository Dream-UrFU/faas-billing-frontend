import { Alert, Button, Stack, Text } from '@mantine/core'
import { IconAlertTriangle } from '@tabler/icons-react'

interface QueryErrorProps {
  title: string
  error: Error
  onRetry: () => void
}

/** Ошибка загрузки блока: что сломалось, текст сервера и повтор. */
export function QueryError({ title, error, onRetry }: QueryErrorProps) {
  return (
    <Alert
      color="red"
      variant="light"
      title={title}
      icon={<IconAlertTriangle size={20} stroke={1.75} aria-hidden />}
    >
      <Stack gap="xs" align="flex-start">
        <Text size="sm">{error.message}</Text>
        <Button size="xs" variant="default" onClick={onRetry}>
          Повторить
        </Button>
      </Stack>
    </Alert>
  )
}
