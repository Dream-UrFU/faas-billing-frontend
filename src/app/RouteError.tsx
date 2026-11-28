import { Alert, Button, Container, Stack, Text } from '@mantine/core'
import { isRouteErrorResponse, useRouteError } from 'react-router'

/** Экран на случай, если страница упала при рендере. */
export function RouteError() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Неизвестная ошибка'

  return (
    <Container size="sm" py="xl">
      <Alert color="red" title="Экран сломался">
        <Stack gap="sm" align="flex-start">
          <Text size="sm">{message}</Text>
          <Button variant="default" size="xs" onClick={() => window.location.reload()}>
            Перезагрузить страницу
          </Button>
        </Stack>
      </Alert>
    </Container>
  )
}
