import { Anchor, Button, Group, Loader, Paper, Stack, Tabs, Text, ThemeIcon } from '@mantine/core'
import { IconCircleCheck } from '@tabler/icons-react'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { apiOrigin } from '../../shared/api/client'
import { endpoints } from '../../shared/api/endpoints'
import type { CreatedFunction } from '../../shared/api/types'
import { formatMs, formatPreciseMoney } from '../../shared/lib/format'
import { CopyableCode } from '../../shared/ui/CopyableCode'
import { buildSnippet, type SnippetLang } from './snippets'

/** Как часто спрашиваем, дошло ли событие. События обрабатываются за секунды. */
const POLL_MS = 2000

const LANGS: { value: SnippetLang; label: string }[] = [
  { value: 'curl', label: 'curl' },
  { value: 'python', label: 'Python' },
  { value: 'node', label: 'Node.js' },
]

interface TestEventStepProps {
  fn: CreatedFunction
  onAnother: () => void
}

/**
 * Шаг 3. Пример отправки события и ожидание первого обработанного события:
 * GET /v1/functions/{id}/events?limit=1, непустой список — событие дошло.
 */
export function TestEventStep({ fn, onAnother }: TestEventStepProps) {
  const [lang, setLang] = useState<SnippetLang>('curl')
  // Время в примере фиксируем один раз, иначе код менялся бы на каждом рендере.
  const [startTs] = useState(() => new Date().toISOString())
  const origin = apiOrigin()

  const events = useQuery({
    queryKey: ['functions', fn.id, 'events', 'first'],
    queryFn: ({ signal }) => endpoints.functionEvents(fn.id, { limit: 1 }, signal),
    refetchInterval: (query) => (query.state.data?.items.length ? false : POLL_MS),
  })
  const first = events.data?.items[0]

  return (
    <Stack gap="md" maw={760}>
      <Text size="sm">
        Отправьте событие вызова так, как это будет делать платформа. Подойдёт любой из примеров.
      </Text>

      <Tabs value={lang} onChange={(value) => value && setLang(value as SnippetLang)}>
        <Tabs.List aria-label="Язык примера">
          {LANGS.map((l) => (
            <Tabs.Tab key={l.value} value={l.value}>
              {l.label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        {LANGS.map((l) => (
          <Tabs.Panel key={l.value} value={l.value} pt="sm">
            <CopyableCode
              block
              what="пример"
              code={buildSnippet(l.value, { apiOrigin: origin, apiKey: fn.api_key, startTs })}
            />
          </Tabs.Panel>
        ))}
      </Tabs>

      <Text size="sm" c="dimmed">
        Все поля события описаны в{' '}
        <Anchor href={`${origin}/docs`} target="_blank" rel="noreferrer">
          документации API (Swagger)
        </Anchor>
        .
      </Text>

      {/* <output> — регион статуса. Он есть всегда: скринридер объявит смену текста. */}
      <Paper withBorder p="md" component="output" display="block" aria-live="polite">
        {first ? (
          <Group gap="sm" wrap="nowrap" align="flex-start">
            <ThemeIcon color="green" variant="light" radius="xl" size="lg" aria-hidden>
              <IconCircleCheck size={20} stroke={1.75} />
            </ThemeIcon>
            <div>
              <Text fw={600}>Событие получено и посчитано</Text>
              <Text size="sm" c="dimmed" className="numeric">
                <span className="mono">{first.invocation_id}</span>, {formatMs(first.duration_ms)},
                стоимость {formatPreciseMoney(first.cost)}
              </Text>
            </div>
          </Group>
        ) : events.isError ? (
          <Text size="sm" c="red.9">
            Не удалось проверить события: {events.error.message}. Проверим ещё раз через пару
            секунд.
          </Text>
        ) : (
          <Group gap="sm" wrap="nowrap">
            <Loader size="sm" color="ink" aria-hidden />
            <Text size="sm">
              Ждём первое событие. Обычно оно появляется через несколько секунд.
            </Text>
          </Group>
        )}
      </Paper>

      <Group>
        <Button component={Link} to="/" variant={first ? 'filled' : 'default'}>
          Открыть дашборд
        </Button>
        <Button component={Link} to={`/functions/${fn.id}`} variant="default">
          Открыть функцию
        </Button>
        <Button variant="subtle" onClick={onAnother}>
          Подключить ещё одну
        </Button>
      </Group>
    </Stack>
  )
}
