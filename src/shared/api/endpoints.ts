import { currentActor } from '../session/session'
import { api } from './client'
import type {
  AuditLogEntry,
  CalculateRequest,
  CalculateResponse,
  CreatedFunction,
  CreatedPlan,
  CreateFunctionRequest,
  CreatePlanRequest,
  CreatePlanVersionRequest,
  EventStatus,
  FaasFunction,
  FunctionDetail,
  FunctionEvent,
  Granularity,
  Id,
  Invoice,
  InvoiceLineAudit,
  IsoDateTime,
  JournalEvent,
  Page,
  PeriodParams,
  Plan,
  PlanVersion,
  TopFunction,
  UsageSummary,
  UsageTimeseries,
} from './types'

/**
 * Курсорная пагинация: limit по умолчанию 50, максимум 200.
 * Курсор живёт вместе с набором фильтров: при смене фильтра его надо сбросить.
 */
export interface PageParams {
  limit?: number
  cursor?: string | null
}

/** Необязательный период для списков. */
export interface OptionalPeriod {
  from?: IsoDateTime
  to?: IsoDateTime
}

/** Кто выполняет запрос (заголовок X-Actor). По умолчанию — имя из переключателя ролей в шапке. */
export interface Mutation {
  actor?: string
}

/** Месяц "2026-10" или текущий месяц по UTC. */
export type InvoicePeriod = string | 'current'

const id = encodeURIComponent

/**
 * Эндпоинты контракта, номера совпадают с разделом 5 API_CONTRACT.md.
 * POST /v1/events (№ 0) фронт не вызывает: его шлёт платформа.
 */
export const endpoints = {
  // W1 дашборд. Можно опрашивать раз в 3–5 секунд.
  usageSummary: (p: PeriodParams, signal?: AbortSignal) =>
    api.get<UsageSummary>('/v1/usage/summary', { ...p }, signal), // 1
  usageTimeseries: (p: PeriodParams & { granularity: Granularity }, signal?: AbortSignal) =>
    api.get<UsageTimeseries>('/v1/usage/timeseries', { ...p }, signal), // 2
  /** limit по умолчанию 10, максимум 50. function_id не принимается. */
  topFunctions: (p: Omit<PeriodParams, 'function_id'> & { limit?: number }, signal?: AbortSignal) =>
    api.get<{ items: TopFunction[] }>('/v1/usage/top-functions', { ...p }, signal), // 3

  // Функции W2, W4
  functions: (p: PageParams = {}, signal?: AbortSignal) =>
    api.get<Page<FaasFunction>>('/v1/functions', { ...p }, signal), // 4
  createFunction: (body: CreateFunctionRequest, { actor = currentActor() }: Mutation = {}) =>
    api.post<CreatedFunction>('/v1/functions', body, { actor }), // 5
  /** Для статуса «событие получено» в W4: limit=1, непустой items — событие обработано. */
  functionEvents: (fnId: Id, p: PageParams & OptionalPeriod = {}, signal?: AbortSignal) =>
    api.get<Page<FunctionEvent>>(`/v1/functions/${id(fnId)}/events`, { ...p }, signal), // 6
  /** Период обязателен и не длиннее 31 дня. Читает сырые события: не чаще раза в 30 секунд. */
  functionDetail: (fnId: Id, p: Omit<PeriodParams, 'function_id'>, signal?: AbortSignal) =>
    api.get<FunctionDetail>(`/v1/functions/${id(fnId)}`, { ...p }, signal), // 11

  // Тарифы W3
  plans: (signal?: AbortSignal) => api.get<{ items: Plan[] }>('/v1/plans', undefined, signal), // 7
  createPlan: (body: CreatePlanRequest, { actor = currentActor() }: Mutation = {}) =>
    api.post<CreatedPlan>('/v1/plans', body, { actor }), // 8
  planVersions: (planId: Id, signal?: AbortSignal) =>
    api.get<{ items: PlanVersion[] }>(`/v1/plans/${id(planId)}/versions`, undefined, signal), // 9
  createPlanVersion: (
    planId: Id,
    body: CreatePlanVersionRequest,
    { actor = currentActor() }: Mutation = {},
  ) => api.post<PlanVersion>(`/v1/plans/${id(planId)}/versions`, body, { actor }), // 10
  calculate: (body: CalculateRequest, signal?: AbortSignal) =>
    api.post<CalculateResponse>('/v1/plans/calculate', body, { signal }), // 12

  // Счёт W5
  invoice: (period: InvoicePeriod, signal?: AbortSignal) =>
    api.get<Invoice>(`/v1/invoices/${id(period)}`, undefined, signal), // 13
  /** Считается по сырым событиям, на большом месяце может занять несколько секунд. */
  invoiceLineAudit: (period: InvoicePeriod, lineId: string, signal?: AbortSignal) =>
    api.get<InvoiceLineAudit>(
      `/v1/invoices/${id(period)}/lines/${id(lineId)}/audit`,
      undefined,
      signal,
    ), // 14

  // Журнал W6
  events: (
    p: PageParams &
      OptionalPeriod & { function_id?: Id; status?: EventStatus; invocation_id?: string } = {},
    signal?: AbortSignal,
  ) => api.get<Page<JournalEvent>>('/v1/events', { ...p }, signal), // 15
  auditLog: (p: PageParams & OptionalPeriod = {}, signal?: AbortSignal) =>
    api.get<Page<AuditLogEntry>>('/v1/audit-log', { ...p }, signal), // 16
}
