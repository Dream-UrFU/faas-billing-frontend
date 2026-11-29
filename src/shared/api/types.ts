/**
 * Типы API по контракту бэкенда: docs/API_CONTRACT.md в репозитории
 * Dream-UrFU/faas-billing (ветка backend-mvp). При расхождении с этим файлом
 * верен контракт, а при расхождении контракта со спецификацией — /openapi.json.
 *
 * Деньги и дробные количества приходят строкой с десятичной точкой,
 * чтобы не терять точность во float. Ставки и стоимость одного события —
 * до 10 знаков, суммы в агрегатах — 4 знака.
 *
 * Совместимость (раздел 12 контракта): бэкенд может добавлять поля и новые
 * значения `action` и `reason_code`. Фронт не должен на них падать.
 */

/** Десятичное число строкой, например "0.000021". */
export type Decimal = string

/** Момент времени в UTC, ISO 8601 с миллисекундами и Z. */
export type IsoDateTime = string

/** Непрозрачный идентификатор (UUID). Фронт его не разбирает и не строит сам. */
export type Id = string

export interface Page<T> {
  items: T[]
  next_cursor: string | null
}

export type ErrorCode =
  | 'bad_request'
  | 'unauthorized'
  | 'not_found'
  | 'conflict'
  | 'payload_too_large'
  | 'validation_error'
  | 'unavailable'
  | 'method_not_allowed'
  | 'internal_error'

export interface ApiErrorDetail {
  /** Путь через точку: `rates.price_per_call`, `events[3].duration_ms`. */
  field: string | null
  message: string
}

export interface ApiErrorBody {
  error: {
    /** Строка, а не ErrorCode: бэкенд может добавить новый код. */
    code: ErrorCode | (string & {})
    message: string
    field: string | null
    /** Только у validation_error: все ошибки сразу, чтобы подсветить несколько полей. */
    details?: ApiErrorDetail[] | null
  }
}

export interface PeriodParams {
  from: IsoDateTime
  to: IsoDateTime
  function_id?: Id
}

/* ---------- Стоимость ---------- */

/** Пять частей стоимости. Части в сумме дают итог. */
export interface CostBreakdown {
  calls: Decimal
  duration: Decimal
  memory: Decimal
  cpu: Decimal
  cold_start: Decimal
}

export type CostPart = keyof CostBreakdown

/* ---------- Дашборд (W1), эндпоинты 1–3 ---------- */

export interface UsageSummary {
  /** Фактический период: from округлён вниз до часа, to вверх. */
  period: { from: IsoDateTime; to: IsoDateTime }
  calls: number
  /** null, если в предыдущем периоде вызовов не было. */
  calls_change_pct: number | null
  cold_calls: number
  duration_ms_sum: number
  /** null, если вызовов нет. */
  duration_ms_avg: number | null
  gb_seconds: Decimal
  vcpu_seconds: Decimal
  cost_total: Decimal
  cost_breakdown: CostBreakdown
  /** Время обработки последнего события, null — событий ещё не было. */
  updated_at: IsoDateTime | null
}

export type Granularity = 'hour' | 'day'

export interface UsagePoint {
  bucket_ts: IsoDateTime
  calls: number
  cold_calls: number
  duration_ms_sum: number
  gb_seconds: Decimal
  vcpu_seconds: Decimal
  cost: Decimal
}

export interface UsageTimeseries {
  granularity: Granularity
  /** От старых к новым, пустые интервалы с нулями, не больше 1000 точек. */
  points: UsagePoint[]
}

export interface TopFunction {
  function_id: Id
  name: string
  calls: number
  /** null, если вызовов нет. */
  cold_start_pct: number | null
  cost: Decimal
}

/* ---------- Функции (W2, W4), эндпоинты 4–6 и 11 ---------- */

/** В MVP только production, sandbox отложен. */
export type FunctionMode = 'production'

export interface PlanRef {
  id: Id
  name: string
  /** Номер действующей версии. null, пока первая версия плана не начала действовать. */
  version: number | null
}

export interface FaasFunction {
  id: Id
  name: string
  mode: FunctionMode
  plan: PlanRef
  created_at: IsoDateTime
}

export interface CreateFunctionRequest {
  /** 1–63 символа: строчные латинские буквы, цифры, дефис; начинается с буквы или цифры. */
  name: string
  plan_id: Id
  mode?: FunctionMode
}

export interface CreatedFunction extends FaasFunction {
  /** Приходит целиком только в ответе на создание, повторно получить нельзя. */
  api_key: string
}

export interface FunctionDetail extends FaasFunction {
  stats: {
    calls: number
    duration_ms_sum: number
    /** Перцентили null, если событий за период нет. */
    duration_ms: { p50: number | null; p95: number | null; p99: number | null }
    cold_start: {
      calls: number
      calls_pct: number | null
      init_ms_avg: number | null
      cost: Decimal
      cost_pct: number | null
    }
    cost_total: Decimal
  }
}

export type InvocationStatus = 'ok' | 'error'

/** Принятое и тарифицированное событие функции. */
export interface FunctionEvent {
  invocation_id: string
  start_ts: IsoDateTime
  duration_ms: number
  init_ms: number
  memory_mb: number
  vcpu: number
  /** init_ms > 0. */
  cold_start: boolean
  status: InvocationStatus
  plan_version: number
  /** 10 знаков. */
  cost: Decimal
}

/* ---------- Тарифы (W3), эндпоинты 7–10 и 12 ---------- */

export type ColdStartPolicy = 'free' | 'as_duration' | 'separate_rate'

export interface PlanRates {
  price_per_call: Decimal
  price_per_ms: Decimal
  price_per_gb_second: Decimal
  price_per_vcpu_second: Decimal
  /** 1…1000, время округляется вверх до кратного. */
  rounding_ms: number
  /** 0…60000. */
  min_duration_ms: number
  cold_start_policy: ColdStartPolicy
  /** Обязательно при separate_rate, иначе null. */
  cold_start_rate_per_second: Decimal | null
}

export type PlanVersionStatus = 'scheduled' | 'active' | 'archived'

export interface PlanVersion extends PlanRates {
  version: number
  status: PlanVersionStatus
  valid_from: IsoDateTime
  created_at: IsoDateTime
  created_by: string
}

export interface PlanVersionRef {
  version: number
  valid_from: IsoDateTime
}

export interface Plan {
  id: Id
  name: string
  /** null, пока первая версия ещё не начала действовать. */
  current_version: PlanVersionRef | null
  /** Ближайшая версия с valid_from в будущем. */
  scheduled_version: PlanVersionRef | null
  created_at: IsoDateTime
}

export interface CreatePlanVersionRequest extends PlanRates {
  /**
   * Для новой версии: не раньше чем через 60 секунд и позже всех версий плана.
   * Не передано — сервер ставит «сейчас + 60 секунд».
   */
  valid_from?: IsoDateTime
}

export interface CreatePlanRequest extends CreatePlanVersionRequest {
  /** 1–64 символа, уникально. Для первой версии valid_from может быть любой, по умолчанию «сейчас». */
  name: string
}

export interface CreatedPlan {
  id: Id
  name: string
  version: PlanVersion
}

export interface CalculateRequest {
  rates: PlanRates
  /** 1…10^12. */
  calls: number
  duration_ms: number
  memory_mb: number
  vcpu: number
  /** Не больше calls, по умолчанию 0. */
  cold_calls?: number
  /** 0…60000, по умолчанию 0. */
  init_ms?: number
}

export interface CalculateResponse {
  cost_total: Decimal
  /** Стоимость одного тёплого вызова, 10 знаков. */
  cost_per_call: Decimal
  cost_breakdown: CostBreakdown
}

/* ---------- Счёт (W5), эндпоинты 13–14 ---------- */

export type InvoiceStatus = 'open' | 'closed'
export type InvoiceLineType = CostPart
export type InvoiceUnit = 'call' | 'ms' | 'gb_second' | 'vcpu_second' | 'cold_call' | 'init_second'

export interface InvoiceLine {
  /** Непрозрачная строка, стабильна между запросами. */
  id: string
  type: InvoiceLineType
  plan: { id: Id; name: string }
  plan_version: number
  quantity: Decimal
  unit: InvoiceUnit
  /** null у cold_start при политиках free и as_duration. */
  rate: Decimal | null
  amount: Decimal
}

export interface Invoice {
  /** Равен периоду: "2026-10". */
  id: string
  period: string
  /** open, пока месяц не закончился. Счёт считается на лету и может измениться из-за опоздавших событий. */
  status: InvoiceStatus
  currency: 'RUB'
  /** Пять строк на каждую версию тарифа, по которой в месяце были события. */
  lines: InvoiceLine[]
  total: Decimal
  updated_at: IsoDateTime | null
}

export interface InvoiceLineAudit {
  line_id: string
  type: InvoiceLineType
  formula: string
  plan: { id: Id; name: string; version: number }
  rate: Decimal | null
  params: Pick<PlanRates, 'rounding_ms' | 'min_duration_ms' | 'cold_start_policy'>
  events_count: number
  duplicates_dropped: number
  /** SHA-256 по набору событий строки. */
  events_hash: string
  /** Состав зависит от type. */
  intermediate: Record<string, number | Decimal>
  amount: Decimal
}

/* ---------- Журнал (W6), эндпоинты 15–16 ---------- */

export type EventStatus = 'accepted' | 'duplicate' | 'rejected'

export type ReasonCode =
  'duplicate' | 'conflict' | 'invalid_field' | 'too_old' | 'in_future' | 'no_plan_version'

export interface JournalEvent {
  received_at: IsoDateTime
  /** null, если не удалось прочитать из события. */
  invocation_id: string | null
  function_id: Id
  function_name: string
  start_ts: IsoDateTime | null
  status: EventStatus
  /** Строка, а не ReasonCode: бэкенд может добавить новый код. */
  reason_code: ReasonCode | (string & {}) | null
  reason: string | null
}

export interface AuditLogEntry {
  ts: IsoDateTime
  actor: string
  /** В MVP только plan_version_created; неизвестные значения пропускаем. */
  action: 'plan_version_created' | (string & {})
  plan: { id: Id; name: string }
  /** null у первой версии плана. */
  from_version: number | null
  to_version: number
}
