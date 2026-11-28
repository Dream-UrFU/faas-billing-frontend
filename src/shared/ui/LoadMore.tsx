import { Button, Center, Text } from '@mantine/core'

interface LoadMoreProps {
  hasMore: boolean
  loading: boolean
  shown: number
  onLoad: () => void
}

/** Размер страницы по умолчанию в контракте. Меньше — список уместился целиком, подпись не нужна. */
const DEFAULT_PAGE = 50

/** Догрузка следующей страницы курсорной пагинации. */
export function LoadMore({ hasMore, loading, shown, onLoad }: LoadMoreProps) {
  if (!hasMore && shown < DEFAULT_PAGE) return null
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
