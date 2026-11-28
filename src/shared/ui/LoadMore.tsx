import { Button, Center, Text } from '@mantine/core'

interface LoadMoreProps {
  hasMore: boolean
  loading: boolean
  shown: number
  onLoad: () => void
}

/** Догрузка следующей страницы курсорной пагинации. */
export function LoadMore({ hasMore, loading, shown, onLoad }: LoadMoreProps) {
  return (
    <Center mt="md">
      {hasMore ? (
        <Button variant="default" loading={loading} onClick={onLoad}>
          Показать ещё
        </Button>
      ) : (
        <Text size="sm" c="dimmed">
          Показаны все записи: {shown}
        </Text>
      )}
    </Center>
  )
}
