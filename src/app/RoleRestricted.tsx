import { Button, Group, Stack, Text } from '@mantine/core'
import { useLocation } from 'react-router'
import { NAV_ITEMS } from './nav'
import { ROLES, rolesFor, useRole } from '../shared/session/roles'
import { setSession } from '../shared/session/session'
import { PageHeader } from '../shared/ui/PageHeader'

const SECTIONS = NAV_ITEMS.map((i) => i.to)

/** Экран, который не нужен выбранной роли: объясняем и предлагаем сменить роль. */
export function RoleRestricted() {
  const { pathname } = useLocation()
  const role = useRole()
  const roles = rolesFor(pathname, SECTIONS)

  return (
    <Stack align="flex-start">
      <PageHeader title="Раздел для другой роли" />
      <Text>
        Роли «{role.label}» этот экран не нужен. Он есть у ролей:{' '}
        {roles.map((r) => ROLES[r].label).join(', ')}.
      </Text>
      <Group>
        {roles.map((r) => (
          <Button key={r} variant="default" onClick={() => setSession({ role: r })}>
            Перейти в роль «{ROLES[r].label}»
          </Button>
        ))}
      </Group>
    </Stack>
  )
}
