import { AppShell, Burger, Button, Group, Stack, Text, UnstyledButton } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { IconPlus } from '@tabler/icons-react'
import { useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { NAV_ITEMS } from '../nav'
import classes from './AppLayout.module.css'

/** Шапка с разделами из вайрфреймов W1–W6, на узких экранах — боковое меню. */
export function AppLayout() {
  const [opened, { toggle, close }] = useDisclosure(false)
  const { pathname } = useLocation()
  const shownPath = useRef(pathname)

  // При переходе между экранами переводим фокус на заголовок нового экрана:
  // иначе скринридер молчит, а фокус остаётся на ссылке в шапке.
  // Смена только параметров (фильтры) фокус не трогает.
  useEffect(() => {
    if (shownPath.current === pathname) return
    shownPath.current = pathname
    document.querySelector<HTMLElement>('main h1')?.focus()
  }, [pathname])

  const links = NAV_ITEMS.map((item) => (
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
              FaaS Billing
            </Text>
            <Group component="nav" aria-label="Разделы" gap={4} visibleFrom="sm" wrap="nowrap">
              {links}
            </Group>
          </Group>
          <Button
            component={Link}
            to="/functions/new"
            variant="default"
            leftSection={<IconPlus size={16} stroke={1.75} aria-hidden />}
            visibleFrom="xs"
          >
            Подключить функцию
          </Button>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="md" hiddenFrom="sm">
        <Stack component="nav" aria-label="Разделы" gap={4}>
          {links}
          <UnstyledButton
            component={NavLink}
            to="/functions/new"
            className={classes.link}
            onClick={close}
          >
            Подключить функцию
          </UnstyledButton>
        </Stack>
      </AppShell.Navbar>

      <AppShell.Main id="main" tabIndex={-1} className={classes.main}>
        <div className={classes.content}>
          <Outlet />
        </div>
      </AppShell.Main>
    </AppShell>
  )
}
