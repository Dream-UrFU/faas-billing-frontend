import { Button, Popover, Radio, Stack, Text, TextInput } from '@mantine/core'
import { IconChevronDown, IconUserCircle } from '@tabler/icons-react'
import { useLocation, useNavigate } from 'react-router'
import { NAV_ITEMS } from '../nav'
import { canOpen, homeOf, ROLE_ORDER, ROLES } from '../../shared/session/roles'
import {
  ACTOR_MAX_LENGTH,
  DEFAULT_ACTOR,
  setSession,
  useSession,
  type Role,
} from '../../shared/session/session'

const SECTIONS = NAV_ITEMS.map((i) => i.to)

/** Роль из user stories и имя, которым подписываются изменения в журнале аудита. */
export function RoleSwitcher() {
  const { role, name } = useSession()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const changeRole = (next: Role) => {
    setSession({ role: next })
    // Текущий экран новой роли не нужен: ведём на её первый раздел.
    if (!canOpen(next, pathname, SECTIONS)) void navigate(homeOf(next))
  }

  return (
    // Шапка фиксированная, кнопка всегда на экране: прятать окно при «отрыве»
    // кнопки не нужно (а в jsdom без размеров это прятало его по гонке).
    <Popover position="bottom-end" width={300} hideDetached={false}>
      <Popover.Target>
        <Button
          variant="subtle"
          color="gray"
          leftSection={<IconUserCircle size={18} stroke={1.75} aria-hidden />}
          rightSection={<IconChevronDown size={14} stroke={1.75} aria-hidden />}
          aria-label={`Роль: ${ROLES[role].label}. Сменить роль`}
        >
          {ROLES[role].label}
        </Button>
      </Popover.Target>
      <Popover.Dropdown>
        <Stack gap="md">
          <Radio.Group label="Роль" value={role} onChange={(v) => changeRole(v as Role)}>
            <Stack gap="sm" mt="xs">
              {ROLE_ORDER.map((r) => (
                <Radio key={r} value={r} label={ROLES[r].label} description={ROLES[r].who} />
              ))}
            </Stack>
          </Radio.Group>
          <TextInput
            label="Имя в журнале аудита"
            description="Им подписываются новые тарифы и функции"
            placeholder={DEFAULT_ACTOR[role]}
            value={name}
            maxLength={ACTOR_MAX_LENGTH}
            onChange={(e) => setSession({ name: e.currentTarget.value })}
          />
          <Text size="xs" c="dimmed">
            Регистрации нет: роль меняет только набор разделов, доступ к API не ограничивает.
          </Text>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  )
}
