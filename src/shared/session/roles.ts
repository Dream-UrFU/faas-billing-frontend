import { useSession, type Role } from './session'

export interface RoleDef {
  label: string
  /** Кто это, из таблицы ролей в user stories. */
  who: string
  /** Разделы шапки (пути из NAV_ITEMS), которые нужны роли. */
  sections: string[]
  /** Создавать тарифы и версии (W3, C1–C2). */
  canEditPlans: boolean
  /** Подключать функции и получать ключ (W4, E1). */
  canConnect: boolean
}

/**
 * Разделы по вайрфреймам и историям:
 * клиент — W1, W2, W5 (B1, B4, D1, G1, G3), тариф только смотрит;
 * оператор — всё, в том числе редактор тарифа W3 и журнал W6;
 * интегратор — онбординг W4 и журнал приёма (E1–E3, A1, A4);
 * аудитор — счёт с аудитом строки W5 и журналы W6 (F2, F3), тарифы только смотрит.
 */
export const ROLES: Record<Role, RoleDef> = {
  operator: {
    label: 'Оператор',
    who: 'Настраивает тарифы и следит за биллингом',
    sections: ['/', '/functions', '/plans', '/invoices', '/journal'],
    canEditPlans: true,
    canConnect: true,
  },
  client: {
    label: 'Клиент',
    who: 'Смотрит потребление и счёт за свои функции',
    sections: ['/', '/functions', '/plans', '/invoices'],
    canEditPlans: false,
    canConnect: false,
  },
  integrator: {
    label: 'Интегратор',
    who: 'Подключает функции и отправляет события',
    sections: ['/functions', '/journal'],
    canEditPlans: false,
    canConnect: true,
  },
  auditor: {
    label: 'Аудитор',
    who: 'Проверяет счета и историю изменений тарифов',
    sections: ['/plans', '/invoices', '/journal'],
    canEditPlans: false,
    canConnect: false,
  },
}

export const ROLE_ORDER: Role[] = ['operator', 'client', 'integrator', 'auditor']

/** Раздел шапки, к которому относится адрес: "/functions/42" → "/functions". */
export function sectionOf(pathname: string): string {
  const first = pathname.split('/')[1]
  return first ? `/${first}` : '/'
}

/** Может ли роль открыть адрес. Неизвестные адреса (404) открыты всем. */
export function canOpen(role: Role, pathname: string, knownSections: string[]): boolean {
  const def = ROLES[role]
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/functions/new') return def.canConnect
  if (path === '/plans/new') return def.canEditPlans
  const section = sectionOf(path)
  if (!knownSections.includes(section)) return true
  return def.sections.includes(section)
}

/** Первый раздел роли: куда вести после смены роли. */
export function homeOf(role: Role): string {
  return ROLES[role].sections[0] ?? '/'
}

/** Роли, у которых есть адрес: для подсказки на закрытом экране. */
export function rolesFor(pathname: string, knownSections: string[]): Role[] {
  return ROLE_ORDER.filter((r) => canOpen(r, pathname, knownSections))
}

export function useRole(): RoleDef & { id: Role } {
  const { role } = useSession()
  return { id: role, ...ROLES[role] }
}
