import { AppShell, Burger, Button, Group, Stack, Text, UnstyledButton } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { IconPlus } from '@tabler/icons-react'
import { useEffect, useRef } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router'
import { canOpen, homeOf, useRole } from '../../shared/session/roles'
import { Logo } from '../../shared/ui/Logo'
import { NAV_ITEMS } from '../nav'
import { RoleRestricted } from '../RoleRestricted'
import classes from './AppLayout.module.css'
import { RoleSwitcher } from './RoleSwitcher'

const SECTIONS = NAV_ITEMS.map((i) => i.to)

/**
 * Шапка с разделами из вайрфреймов W1–W6, на узких экранах — боковое меню.
 * Разделы и кнопка подключения зависят от роли из переключателя.
 */
export function AppLayout() {
  const [opened, { toggle, close }] = useDisclosure(false)
  const { pathname } = useLocation()
  const shownPath = useRef(pathname)
  const role = useRole()
  const allowed = canOpen(role.id, pathname, SECTIONS)

  // При переходе между экранами переводим фокус на заголовок нового экрана:
  // иначе скринридер молчит, а фокус остаётся на ссылке в шапке.
  // Смена только параметров (фильтры) фокус не трогает.
  useEffect(() => {
    if (shownPath.current === pathname) return
    shownPath.current = pathname
    document.querySelector<HTMLElement>('main h1')?.focus()
  }, [pathname])

  const links = NAV_ITEMS.filter((item) => role.sections.includes(item.to)).map((item) => (
    <UnstyledButton
      key={item.to}
      component={NavLink}
      to={item.to}
      end={item.end}
      className={classes.link}
      // Закрываем мобильное меню после перехода.
      onClick={close}
    >
      {item.label}
    </UnstyledButton>
  ))

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{ width: 260, breakpoint: 'sm', collapsed: { desktop: true, mobile: !opened } }}
      padding="lg"
    >
      <a href="#main" className={classes.skip}>
        Перейти к содержимому
      </a>
      <AppShell.Header>
        <Group h="100%" px="lg" justify="space-between" wrap="nowrap">
          <Group gap="lg" wrap="nowrap">
            <Burger
              opened={opened}
              onClick={toggle}
              hiddenFrom="sm"
              size="sm"
              aria-label={opened ? 'Закрыть меню' : 'Открыть меню'}
            />
            <Text component={Link} to="/" fw={700} size="lg" className={classes.brand}>
              <Logo />
              FaaS Billing
            </Text>
            <Group component="nav" aria-label="Разделы" gap={4} visibleFrom="sm" wrap="nowrap">
              {links}
            </Group>
          </Group>
          <Group gap="sm" wrap="nowrap">
            {role.canConnect && (
              <Button
                component={Link}
                to="/functions/new"
                variant="default"
                leftSection={<IconPlus size={16} stroke={1.75} aria-hidden />}
                visibleFrom="md"
              >
                Подключить функцию
              </Button>
            )}
            <RoleSwitcher />
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="md" hiddenFrom="sm">
        <Stack component="nav" aria-label="Разделы" gap={4}>
          {links}
          {role.canConnect && (
            <UnstyledButton
              component={NavLink}
              to="/functions/new"
              className={classes.link}
              onClick={close}
            >
              Подключить функцию
            </UnstyledButton>
          )}
        </Stack>
      </AppShell.Navbar>

      <AppShell.Main id="main" tabIndex={-1} className={classes.main}>
        <div className={classes.content}>
          {allowed ? (
            <Outlet />
          ) : pathname === '/' ? (
            <Navigate to={homeOf(role.id)} replace />
          ) : (
            <RoleRestricted />
          )}
        </div>
      </AppShell.Main>
    </AppShell>
  )
}
