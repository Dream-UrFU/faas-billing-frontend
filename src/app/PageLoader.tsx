import { Center, Loader } from '@mantine/core'

/** Пока грузится первый экран приложения. */
export function PageLoader() {
  return (
    <Center h="60vh">
      <Loader color="ink" aria-label="Загружаем экран" />
    </Center>
  )
}
