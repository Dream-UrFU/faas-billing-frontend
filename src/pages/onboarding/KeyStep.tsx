import { Alert, Button, Checkbox, Group, Stack, Text } from '@mantine/core'
import { IconKey } from '@tabler/icons-react'
import { useState } from 'react'
import type { CreatedFunction } from '../../shared/api/types'
import { CopyableCode } from '../../shared/ui/CopyableCode'

interface KeyStepProps {
  fn: CreatedFunction
  saved: boolean
  onSavedChange: (saved: boolean) => void
  onNext: () => void
}

/**
 * Шаг 2. Ключ приходит один раз: бэкенд хранит только хэш. Поэтому дальше
 * пускаем после явной отметки «сохранил». Кнопку не блокируем, а объясняем
 * при нажатии, что не так.
 */
export function KeyStep({ fn, saved, onSavedChange, onNext }: KeyStepProps) {
  const [error, setError] = useState<string | null>(null)

  function next() {
    if (!saved) {
      setError('Отметьте, что сохранили ключ: показать его ещё раз не получится')
      return
    }
    onNext()
  }

  return (
    <Stack gap="md" maw={640}>
      <Text size="sm">
        Функция <b className="mono">{fn.name}</b> создана, тариф {fn.plan.name}
        {fn.plan.version !== null && ` v${fn.plan.version}`}. Платформа будет присылать события
        вызовов с этим ключом.
      </Text>

      <CopyableCode code={fn.api_key} what="ключ" />

      <Alert
        color="yellow"
        variant="light"
        icon={<IconKey size={20} stroke={1.75} aria-hidden />}
        title="Ключ показывается один раз"
      >
        Сохраните его в настройках платформы или в менеджере секретов. Если ключ потеряется, функцию
        придётся подключить заново.
      </Alert>

      <Checkbox
        label="Я сохранил ключ"
        checked={saved}
        onChange={(e) => {
          onSavedChange(e.currentTarget.checked)
          setError(null)
        }}
        error={error}
      />

      <Group>
        <Button onClick={next}>Дальше: отправить тестовое событие</Button>
      </Group>
    </Stack>
  )
}
