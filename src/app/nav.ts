export interface NavItem {
  to: string
  label: string
  /** Подсвечивать пункт только на точном совпадении пути. */
  end?: boolean
}

/** Разделы шапки из вайрфреймов W1–W6. */
export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Дашборд', end: true },
  { to: '/functions', label: 'Функции' },
  { to: '/plans', label: 'Тарифы' },
  { to: '/invoices', label: 'Счета' },
  { to: '/journal', label: 'Журнал' },
]
