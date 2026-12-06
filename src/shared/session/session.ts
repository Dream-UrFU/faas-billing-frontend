import { useSyncExternalStore } from 'react'

/**
 * Роли из user stories (раздел 1). Регистрации нет, эндпоинты интерфейса открыты,
 * поэтому роль выбирается в шапке. Она решает, какие разделы видны, и подписывает
 * изменения в журнале аудита через заголовок X-Actor. Это не защита доступа.
 */
export type Role = 'client' | 'operator' | 'integrator' | 'auditor'

export interface Session {
  role: Role
  /** Имя для журнала аудита (X-Actor). Пусто — имя роли по умолчанию. */
  name: string
}

/** Бэкенд принимает X-Actor до 64 символов. */
export const ACTOR_MAX_LENGTH = 64

/** Кем подписываются изменения, если имя не задано. У оператора совпадает с умолчанием бэкенда. */
export const DEFAULT_ACTOR: Record<Role, string> = {
  client: 'client',
  operator: 'operator',
  integrator: 'integrator',
  auditor: 'auditor',
}

const ROLES = Object.keys(DEFAULT_ACTOR) as Role[]
const STORAGE_KEY = 'faas-billing.session'
const INITIAL: Session = { role: 'operator', name: '' }

function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as string[]).includes(value)
}

function load(): Session {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (typeof raw !== 'object' || raw === null) return INITIAL
    const { role, name } = raw as Partial<Session>
    return {
      role: isRole(role) ? role : INITIAL.role,
      name: typeof name === 'string' ? name.slice(0, ACTOR_MAX_LENGTH) : '',
    }
  } catch {
    // Нет localStorage или там мусор: начинаем с оператора.
    return INITIAL
  }
}

let session = load()
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

export function getSession(): Session {
  return session
}

export function setSession(patch: Partial<Session>) {
  session = { ...session, ...patch }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Приватный режим без хранилища: роль живёт до перезагрузки.
  }
  emit()
}

/** Для тестов: вернуть роль по умолчанию. */
export function resetSession() {
  session = INITIAL
  emit()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useSession(): Session {
  return useSyncExternalStore(subscribe, getSession)
}

/** Значение X-Actor для запросов, которые что-то создают. */
export function currentActor(): string {
  return session.name.trim() || DEFAULT_ACTOR[session.role]
}
