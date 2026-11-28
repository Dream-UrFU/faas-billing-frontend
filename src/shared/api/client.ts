import type { ApiErrorBody, ApiErrorDetail } from './types'

/**
 * Базовый адрес API. По умолчанию пустой: запросы идут на тот же origin,
 * в разработке их перехватывает MSW или проксирует Vite (см. vite.config.ts).
 */
const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

/** Полный адрес API без /v1: для примеров запросов, которые пользователь запустит сам. */
export function apiOrigin(): string {
  return API_URL || window.location.origin
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  /** Поле первой ошибки, null — ошибка не про поле. */
  readonly field: string | null
  /** Все ошибки полей, есть только у validation_error. */
  readonly details: ApiErrorDetail[]

  constructor(status: number, body: ApiErrorBody['error']) {
    super(body.message)
    this.name = 'ApiError'
    this.status = status
    this.code = body.code
    this.field = body.field ?? null
    this.details = body.details ?? []
  }

  /** 503 unavailable: очередь или БД недоступны, запрос можно повторить. */
  get retryable(): boolean {
    return this.status >= 500
  }

  /**
   * Ошибки по полям для формы: { "rates.price_per_call": "…" }.
   * Если details нет, но есть field, берём первую ошибку.
   */
  fieldErrors(): Record<string, string> {
    const errors: Record<string, string> = {}
    const list = this.details.length
      ? this.details
      : this.field
        ? [{ field: this.field, message: this.message }]
        : []
    for (const { field, message } of list) {
      if (field && !(field in errors)) errors[field] = message
    }
    return errors
  }
}

type QueryValue = string | number | boolean | null | undefined
export type Query = Record<string, QueryValue>

function buildUrl(path: string, query?: Query): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  }
  const qs = params.toString()
  return `${API_URL}${path}${qs ? `?${qs}` : ''}`
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    typeof (value as ApiErrorBody).error?.message === 'string'
  )
}

function parseJson(text: string): unknown {
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    // Например, HTML-страница прокси вместо ответа API.
    return undefined
  }
}

interface RequestOptions {
  query?: Query
  body?: unknown
  signal?: AbortSignal
  /** Заголовок X-Actor (до 64 символов): кто создал запись, попадает в журнал аудита. */
  actor?: string
}

async function request<T>(
  method: 'GET' | 'POST',
  path: string,
  { query, body, signal, actor }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (actor) headers['X-Actor'] = actor

  const response = await fetch(buildUrl(path, query), {
    method,
    signal,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const data = parseJson(await response.text())

  if (!response.ok) {
    throw new ApiError(
      response.status,
      isApiErrorBody(data)
        ? data.error
        : { code: 'http_error', message: `Сервер ответил ${response.status}`, field: null },
    )
  }
  if (data === undefined) {
    throw new ApiError(response.status, {
      code: 'bad_response',
      message: 'Сервер прислал ответ не в формате JSON',
      field: null,
    })
  }
  return data as T
}

export const api = {
  get: <T>(path: string, query?: Query, signal?: AbortSignal) =>
    request<T>('GET', path, { query, signal }),
  post: <T>(path: string, body: unknown, options: { signal?: AbortSignal; actor?: string } = {}) =>
    request<T>('POST', path, { body, ...options }),
}
