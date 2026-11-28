import { Button, Stack, Text } from '@mantine/core'
import { Link } from 'react-router'
import { PageHeader } from '../shared/ui/PageHeader'

export function NotFoundPage() {
  return (
    <Stack align="flex-start">
      <PageHeader title="Страница не найдена" />
      <Text>Такого адреса нет. Проверьте ссылку или вернитесь на дашборд.</Text>
      <Button component={Link} to="/">
        Перейти на дашборд
      </Button>
    </Stack>
  )
}
