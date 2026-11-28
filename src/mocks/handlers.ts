import { delay, http, HttpResponse } from 'msw'
import type {
  ApiErrorBody,
  ApiErrorDetail,
  CalculateRequest,
  CreatedFunction,
  CreatedPlan,
  CreateFunctionRequest,
  CreatePlanRequest,
  CreatePlanVersionRequest,
  FunctionDetail,
  Granularity,
  Invoice,
  InvoiceLineAudit,
  PlanRates,
  PlanVersion,
  UsagePoint,
} from '../shared/api/types'
import * as db from './data'

/*
 * Моки 16 эндпоинтов по API_CONTRACT.md бэкенда. Пути относительные, поэтому MSW
 * перехватывает их на любом origin. Данные живут в памяти до перезагрузки страницы.
 * Валидация повторяет правила контракта и DECISIONS.md настолько, чтобы формы
 * получали те же ошибки, что и от настоящего бэкенда.
 */

/** Задержка ответа, чтобы были видны состояния загрузки. */
const LATENCY = 300

/** Новая версия тарифа начинает действовать не раньше чем через 60 секунд. */
const MIN_VERSION_LEAD_MS = 60_000

const RATE_RE = /^(0|[1-9]\d{0,9})(\.\d{1,10})?$/
const FUNCTION_NAME_RE = /^[a-z0-9][a-z0-9-]{0,62}$/
const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/

function error(status: number, code: string, message: string, field: string | null = null) {
  return HttpResponse.json<ApiErrorBody>({ error: { code, message, field } }, { status })
}

function validation(details: ApiErrorDetail[]) {
  const [first] = details
  return HttpResponse.json<ApiErrorBody>(
    {
      error: {
        code: 'validation_error',
        message: first?.message ?? 'Ошибка валидации',
        field: first?.field ?? null,
        details,
      },
    },
    { status: 422 },
  )
}

function notFound(what: string) {
  return error(404, 'not_found', `${what} не найден`)
}

/** Время в формате ответов API: всегда миллисекунды и Z. */
function iso(ms: number) {
  return new Date(ms).toISOString()
}

/** Период запроса. Для агрегатов from округляется вниз до часа, to вверх. */
function readPeriod(url: URL, { required }: { required: boolean }) {
  const from = url.searchParams.get('from')
  const to = url.searchParams.get('to')
  const details: ApiErrorDetail[] = []
  if (required && !from) details.push({ field: 'from', message: 'from обязателен' })
  if (required && !to) details.push({ field: 'to', message: 'to обязателен' })
  const start = from ? Date.parse(from) : NaN
  const end = to ? Date.parse(to) : NaN
  if (from && Number.isNaN(start)) details.push({ field: 'from', message: 'from: неверная дата' })
  if (to && Number.isNaN(end)) details.push({ field: 'to', message: 'to: неверная дата' })
  if (!details.length && from && to && end <= start) {
    details.push({ field: 'to', message: 'to должен быть позже from' })
  }
  return { start, end, details }
}

const HOUR = 3_600_000

/** Детерминированный шум, чтобы график не прыгал при каждом опросе. */
function noise(seed: number) {
  const x = Math.sin(seed) * 10_000
  return x - Math.floor(x)
}

function timeseries(start: number, end: number, granularity: Granularity): UsagePoint[] {
  const step = granularity === 'hour' ? HOUR : 24 * HOUR
  const first = Math.floor(start / step) * step
  const points: UsagePoint[] = []
  for (let t = first; t < end; t += step) {
    // Будущее пустое, как у настоящего бэкенда.
    const calls =
      t > Date.now()
        ? 0
        : Math.round((granularity === 'hour' ? 1800 : 43_100) * (0.55 + noise(t / step)))
    const seconds = (calls * 74.8) / 1000
    points.push({
      bucket_ts: iso(t),
      calls,
      cold_calls: Math.round(calls * 0.032),
      duration_ms_sum: Math.round(calls * 74.8),
      gb_seconds: (seconds * 0.5).toFixed(3),
      vcpu_seconds: (seconds * 0.5).toFixed(3),
      cost: (calls * 0.0000017573).toFixed(4),
    })
  }
  return points
}

function validateRates(rates: Partial<PlanRates>, prefix = ''): ApiErrorDetail[] {
  const details: ApiErrorDetail[] = []
  const f = (name: string) => `${prefix}${name}`
  for (const key of [
    'price_per_call',
    'price_per_ms',
    'price_per_gb_second',
    'price_per_vcpu_second',
  ] as const) {
    const value = rates[key]
    if (typeof value !== 'string' || !RATE_RE.test(value)) {
      details.push({
        field: f(key),
        message: `${f(key)}: строка, не меньше 0, до 10 знаков после точки`,
      })
    }
  }
  if (!Number.isInteger(rates.rounding_ms) || rates.rounding_ms! < 1 || rates.rounding_ms! > 1000) {
    details.push({ field: f('rounding_ms'), message: `${f('rounding_ms')}: целое от 1 до 1000` })
  }
  if (
    !Number.isInteger(rates.min_duration_ms) ||
    rates.min_duration_ms! < 0 ||
    rates.min_duration_ms! > 60_000
  ) {
    details.push({
      field: f('min_duration_ms'),
      message: `${f('min_duration_ms')}: целое от 0 до 60000`,
    })
  }
  if (!['free', 'as_duration', 'separate_rate'].includes(rates.cold_start_policy ?? '')) {
    details.push({
      field: f('cold_start_policy'),
      message: `${f('cold_start_policy')}: free, as_duration или separate_rate`,
    })
  }
  const rate = rates.cold_start_rate_per_second ?? null
  if (rates.cold_start_policy === 'separate_rate' && (rate === null || !RATE_RE.test(rate))) {
    details.push({
      field: f('cold_start_rate_per_second'),
      message: 'Укажите ставку за секунду cold start',
    })
  }
  if (rates.cold_start_policy !== 'separate_rate' && rate !== null) {
    details.push({
      field: f('cold_start_rate_per_second'),
      message: 'Ставка за секунду cold start задаётся только при политике separate_rate',
    })
  }
  return details
}

function pickRates(body: PlanRates): PlanRates {
  return {
    price_per_call: body.price_per_call,
    price_per_ms: body.price_per_ms,
    price_per_gb_second: body.price_per_gb_second,
    price_per_vcpu_second: body.price_per_vcpu_second,
    rounding_ms: body.rounding_ms,
    min_duration_ms: body.min_duration_ms,
    cold_start_policy: body.cold_start_policy,
    cold_start_rate_per_second: body.cold_start_rate_per_second ?? null,
  }
}

function addVersion(
  planId: string,
  body: CreatePlanVersionRequest,
  validFrom: number,
  actor: string,
) {
  const versions = db.planVersions[planId] ?? (db.planVersions[planId] = [])
  const previous = versions[0]
  const version: PlanVersion = {
    ...pickRates(body),
    version: (previous?.version ?? 0) + 1,
    status: validFrom > Date.now() ? 'scheduled' : 'active',
    valid_from: iso(validFrom),
    created_at: iso(Date.now()),
    created_by: actor,
  }
  versions.unshift(version)
  db.auditLog.unshift({
    ts: version.created_at,
    actor,
    action: 'plan_version_created',
    plan: { id: planId, name: db.plans.find((p) => p.id === planId)?.name ?? '' },
    from_version: previous?.version ?? null,
    to_version: version.version,
  })
  return version
}

/** X-Actor: 1–64 символа, пусто — operator. */
function readActor(request: Request) {
  const actor = request.headers.get('X-Actor')?.trim()
  return actor ? actor.slice(0, 64) : 'operator'
}

/**
 * Курсорная пагинация как у бэкенда: limit 1–200 (по умолчанию 50), курсор
 * непрозрачный. Здесь это base64 от смещения; фронт его не разбирает.
 */
function paginate<T>(items: T[], params: URLSearchParams) {
  const limit = Number(params.get('limit') ?? 50)
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) {
    return validation([{ field: 'limit', message: 'limit: целое от 1 до 200' }])
  }
  const cursor = params.get('cursor')
  const offset = cursor ? Number(atob(cursor)) : 0
  if (!Number.isInteger(offset) || offset < 0) {
    return validation([{ field: 'cursor', message: 'Неверный курсор' }])
  }
  const page = items.slice(offset, offset + limit)
  const next = offset + limit < items.length ? btoa(String(offset + limit)) : null
  return HttpResponse.json({ items: page, next_cursor: next })
}

async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T
  } catch {
    return null
  }
}

/**
 * Упрощённая тарификация для калькулятора по разделу 4 контракта.
 * Считает во float: моку этого хватает, точную формулу на Decimal считает бэкенд.
 */
function calculate(body: CalculateRequest) {
  const r = body.rates
  const roundUp = (ms: number) => Math.ceil(ms / r.rounding_ms) * r.rounding_ms
  const execMs = Math.max(r.min_duration_ms, roundUp(body.duration_ms))
  const initMs = roundUp(body.init_ms ?? 0)
  const gb = body.memory_mb / 1024
  const ms = Number(r.price_per_ms)
  const gbs = Number(r.price_per_gb_second)
  const vcpus = Number(r.price_per_vcpu_second)

  const perCall = {
    calls: Number(r.price_per_call),
    duration: execMs * ms,
    memory: (execMs / 1000) * gb * gbs,
    cpu: (execMs / 1000) * body.vcpu * vcpus,
  }
  const coldPerCall =
    r.cold_start_policy === 'free'
      ? 0
      : r.cold_start_policy === 'as_duration'
        ? initMs * ms + (initMs / 1000) * (gb * gbs + body.vcpu * vcpus)
        : (initMs / 1000) * Number(r.cold_start_rate_per_second ?? 0)

  const parts = {
    calls: perCall.calls * body.calls,
    duration: perCall.duration * body.calls,
    memory: perCall.memory * body.calls,
    cpu: perCall.cpu * body.calls,
    cold_start: coldPerCall * (body.cold_calls ?? 0),
  }
  const rounded = Object.fromEntries(
    Object.entries(parts).map(([k, v]) => [k, v.toFixed(4)]),
  ) as Record<keyof typeof parts, string>
  const total = Object.values(rounded).reduce((sum, v) => sum + Number(v), 0)
  const warm = perCall.calls + perCall.duration + perCall.memory + perCall.cpu

  return { cost_total: total.toFixed(4), cost_per_call: warm.toFixed(10), cost_breakdown: rounded }
}

export const handlers = [
  // 1. Сводка за период
  http.get('/v1/usage/summary', async ({ request }) => {
    await delay(LATENCY)
    const url = new URL(request.url)
    const { start, end, details } = readPeriod(url, { required: true })
    if (details.length) return validation(details)
    const fnId = url.searchParams.get('function_id')
    if (fnId && !db.functions.some((f) => f.id === fnId)) return notFound('Функция')
    return HttpResponse.json({
      ...db.summary,
      period: { from: iso(Math.floor(start / HOUR) * HOUR), to: iso(Math.ceil(end / HOUR) * HOUR) },
      updated_at: iso(Date.now() - 2000),
    })
  }),

  // 2. Ряд по часам или дням
  http.get('/v1/usage/timeseries', async ({ request }) => {
    await delay(LATENCY)
    const url = new URL(request.url)
    const { start, end, details } = readPeriod(url, { required: true })
    const granularity = url.searchParams.get('granularity')
    if (granularity !== 'hour' && granularity !== 'day') {
      details.push({ field: 'granularity', message: 'granularity: hour или day' })
    }
    if (details.length) return validation(details)
    const points = timeseries(start, end, granularity as Granularity)
    if (points.length > 1000) {
      return validation([{ field: 'granularity', message: 'Больше 1000 точек: укрупните шаг' }])
    }
    return HttpResponse.json({ granularity, points })
  }),

  // 3. Топ функций по стоимости
  http.get('/v1/usage/top-functions', async ({ request }) => {
    await delay(LATENCY)
    const url = new URL(request.url)
    const { details } = readPeriod(url, { required: true })
    const limit = Number(url.searchParams.get('limit') ?? 10)
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
      details.push({ field: 'limit', message: 'limit: целое от 1 до 50' })
    }
    if (details.length) return validation(details)
    return HttpResponse.json({ items: db.topFunctions.slice(0, limit) })
  }),

  // 4. Список функций
  http.get('/v1/functions', async () => {
    await delay(LATENCY)
    return HttpResponse.json({ items: db.functions, next_cursor: null })
  }),

  // 5. Регистрация функции
  http.post('/v1/functions', async ({ request }) => {
    await delay(LATENCY)
    const body = await readJson<CreateFunctionRequest>(request)
    if (!body) return error(400, 'bad_request', 'Тело запроса не разбирается как JSON')
    const details: ApiErrorDetail[] = []
    if (!FUNCTION_NAME_RE.test(body.name ?? '')) {
      details.push({
        field: 'name',
        message: 'name: 1–63 символа, строчные латинские буквы, цифры и дефис',
      })
    }
    const plan = db.plans.find((p) => p.id === body.plan_id)
    if (!plan) details.push({ field: 'plan_id', message: 'plan_id: такого плана нет' })
    if (body.mode !== undefined && body.mode !== 'production') {
      details.push({ field: 'mode', message: 'mode: в MVP только production' })
    }
    if (details.length || !plan) return validation(details)
    if (db.functions.some((f) => f.name === body.name)) {
      return error(409, 'conflict', `Функция ${body.name} уже есть`, 'name')
    }

    const created: CreatedFunction = {
      id: crypto.randomUUID(),
      name: body.name,
      mode: 'production',
      plan: { id: plan.id, name: plan.name, version: plan.current_version?.version ?? null },
      api_key: `fb_live_${crypto.randomUUID().replaceAll('-', '')}`,
      created_at: iso(Date.now()),
    }
    const { api_key: _key, ...stored } = created
    db.functions.unshift(stored)
    db.createdAt[created.id] = Date.now()
    return HttpResponse.json(created, { status: 201 })
  }),

  // 6. Принятые события функции
  http.get('/v1/functions/:id/events', async ({ params, request }) => {
    await delay(LATENCY)
    if (!db.functions.some((f) => f.id === params.id)) return notFound('Функция')
    const url = new URL(request.url)
    const id = String(params.id)
    const born = db.createdAt[id]
    if (
      born !== undefined &&
      !db.functionEvents[id] &&
      Date.now() - born >= db.FIRST_EVENT_DELAY_MS
    ) {
      db.functionEvents[id] = [
        {
          invocation_id: 'test-1',
          start_ts: iso(born + 1000),
          duration_ms: 120,
          init_ms: 0,
          memory_mb: 256,
          vcpu: 0.25,
          cold_start: false,
          status: 'ok',
          plan_version: 3,
          cost: '0.0000013475',
        },
      ]
    }
    const first = db.functionEvents[id]?.[0]
    if (first && !db.journalEvents.some((e) => e.function_id === id)) {
      const fn = db.functions.find((f) => f.id === id)!
      db.journalEvents.unshift({
        received_at: iso(Date.parse(first.start_ts) + 200),
        invocation_id: first.invocation_id,
        function_id: id,
        function_name: fn.name,
        start_ts: first.start_ts,
        status: 'accepted',
        reason_code: null,
        reason: null,
      })
    }
    // Фильтр по start_ts, сортировка от новых к старым, курсор как у бэкенда.
    const { start, end, details } = readPeriod(url, { required: false })
    if (details.length) return validation(details)
    const items = (db.functionEvents[id] ?? []).filter((e) => {
      const at = Date.parse(e.start_ts)
      return (Number.isNaN(start) || at >= start) && (Number.isNaN(end) || at < end)
    })
    return paginate(items, url.searchParams)
  }),

  // 11. Карточка функции
  http.get('/v1/functions/:id', async ({ params, request }) => {
    await delay(LATENCY)
    const fn = db.functions.find((f) => f.id === params.id)
    if (!fn) return notFound('Функция')
    const { start, end, details } = readPeriod(new URL(request.url), { required: true })
    if (!details.length && end - start > 31 * 24 * HOUR) {
      details.push({ field: 'to', message: 'Период не длиннее 31 дня' })
    }
    if (details.length) return validation(details)

    const top = db.topFunctions.find((t) => t.function_id === fn.id)
    const calls = top?.calls ?? 0
    const coldCalls = Math.round((calls * (top?.cold_start_pct ?? 0)) / 100)
    const detail: FunctionDetail = {
      ...fn,
      stats: {
        calls,
        duration_ms_sum: calls * 80,
        duration_ms: calls ? { p50: 58, p95: 140, p99: 410 } : { p50: null, p95: null, p99: null },
        cold_start: {
          calls: coldCalls,
          calls_pct: calls ? (top?.cold_start_pct ?? 0) : null,
          init_ms_avg: coldCalls ? 320 : null,
          cost: (coldCalls * 0.000005856).toFixed(4),
          cost_pct: calls ? 6.9 : null,
        },
        cost_total: top?.cost ?? '0.0000',
      },
    }
    return HttpResponse.json(detail)
  }),

  // 7. Список тарифов, по имени
  http.get('/v1/plans', async () => {
    await delay(LATENCY)
    const items = [...db.plans].sort((a, b) => a.name.localeCompare(b.name))
    return HttpResponse.json({ items })
  }),

  // 12. Калькулятор. Объявлен раньше /v1/plans/:id/..., чтобы "calculate" не приняли за id.
  http.post('/v1/plans/calculate', async ({ request }) => {
    await delay(LATENCY)
    const body = await readJson<CalculateRequest>(request)
    if (!body) return error(400, 'bad_request', 'Тело запроса не разбирается как JSON')
    const details = validateRates(body.rates ?? {}, 'rates.')
    if (!Number.isInteger(body.calls) || body.calls < 1) {
      details.push({ field: 'calls', message: 'calls: целое от 1' })
    }
    if (!Number.isInteger(body.duration_ms) || body.duration_ms < 0 || body.duration_ms > 900_000) {
      details.push({ field: 'duration_ms', message: 'duration_ms: целое от 0 до 900000' })
    }
    if (!Number.isInteger(body.memory_mb) || body.memory_mb <= 0) {
      details.push({ field: 'memory_mb', message: 'memory_mb: целое больше 0' })
    }
    if (typeof body.vcpu !== 'number' || body.vcpu <= 0) {
      details.push({ field: 'vcpu', message: 'vcpu: число больше 0' })
    }
    if ((body.cold_calls ?? 0) > body.calls) {
      details.push({ field: 'cold_calls', message: 'cold_calls не больше calls' })
    }
    if (details.length) return validation(details)
    return HttpResponse.json(calculate(body))
  }),

  // 8. Новый тариф с первой версией
  http.post('/v1/plans', async ({ request }) => {
    await delay(LATENCY)
    const body = await readJson<CreatePlanRequest>(request)
    if (!body) return error(400, 'bad_request', 'Тело запроса не разбирается как JSON')
    const details = validateRates(body)
    const name = body.name?.trim() ?? ''
    if (!name || name.length > 64)
      details.unshift({ field: 'name', message: 'name: от 1 до 64 символов' })
    const validFrom = body.valid_from ? Date.parse(body.valid_from) : Date.now()
    if (Number.isNaN(validFrom))
      details.push({ field: 'valid_from', message: 'valid_from: неверная дата' })
    if (details.length) return validation(details)
    if (db.plans.some((p) => p.name === name)) {
      return error(409, 'conflict', `План ${name} уже есть`, 'name')
    }

    const id = crypto.randomUUID()
    db.plans.push({
      id,
      name,
      current_version: null,
      scheduled_version: null,
      created_at: iso(Date.now()),
    })
    const version = addVersion(id, body, validFrom, readActor(request))
    const ref = { version: version.version, valid_from: version.valid_from }
    const plan = db.plans.find((p) => p.id === id)!
    if (version.status === 'active') plan.current_version = ref
    else plan.scheduled_version = ref
    const created: CreatedPlan = { id, name, version }
    return HttpResponse.json(created, { status: 201 })
  }),

  // 9. Версии тарифа
  http.get('/v1/plans/:id/versions', async ({ params }) => {
    await delay(LATENCY)
    const versions = db.planVersions[String(params.id)]
    if (!versions) return notFound('Тариф')
    return HttpResponse.json({ items: versions })
  }),

  // 10. Новая версия тарифа
  http.post('/v1/plans/:id/versions', async ({ params, request }) => {
    await delay(LATENCY)
    const planId = String(params.id)
    const plan = db.plans.find((p) => p.id === planId)
    const versions = db.planVersions[planId]
    if (!plan || !versions) return notFound('Тариф')
    const body = await readJson<CreatePlanVersionRequest>(request)
    if (!body) return error(400, 'bad_request', 'Тело запроса не разбирается как JSON')

    const details = validateRates(body)
    const earliest = Date.now() + MIN_VERSION_LEAD_MS
    const validFrom = body.valid_from ? Date.parse(body.valid_from) : earliest
    const latest = Math.max(...versions.map((v) => Date.parse(v.valid_from)))
    if (Number.isNaN(validFrom)) {
      details.push({ field: 'valid_from', message: 'valid_from: неверная дата' })
    } else if (validFrom < earliest) {
      details.push({
        field: 'valid_from',
        message: 'valid_from должен быть не раньше чем через 60 секунд',
      })
    } else if (validFrom <= latest) {
      details.push({
        field: 'valid_from',
        message: 'valid_from должен быть позже всех версий плана',
      })
    }
    if (details.length) return validation(details)

    const version = addVersion(planId, body, validFrom, readActor(request))
    plan.scheduled_version = { version: version.version, valid_from: version.valid_from }
    return HttpResponse.json(version, { status: 201 })
  }),

  // 13. Счёт за месяц
  http.get('/v1/invoices/:period', async ({ params }) => {
    await delay(LATENCY)
    const now = new Date()
    const current = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`
    const period = params.period === 'current' ? current : String(params.period)
    if (!PERIOD_RE.test(period)) {
      return validation([{ field: 'period', message: 'period: YYYY-MM или current' }])
    }
    if (period > current) return validation([{ field: 'period', message: 'Месяц ещё не наступил' }])

    // В моке данные есть только с октября 2026, когда начала действовать v3.
    const hasEvents = period >= '2026-10'
    const invoice: Invoice = {
      id: period,
      period,
      status: period === current ? 'open' : 'closed',
      currency: 'RUB',
      lines: hasEvents ? db.invoiceLines : [],
      total: hasEvents ? db.invoiceTotal : '0.0000',
      updated_at: hasEvents ? iso(Date.now() - 2000) : null,
    }
    return HttpResponse.json(invoice)
  }),

  // 14. Аудит строки счёта. Считается по сырым событиям, поэтому медленнее.
  http.get('/v1/invoices/:period/lines/:lineId/audit', async ({ params }) => {
    await delay(LATENCY * 4)
    const line = db.invoiceLines.find((l) => l.id === params.lineId)
    if (!line) return notFound('Строка счёта')
    const version = db.planVersions[line.plan.id]?.find((v) => v.version === line.plan_version)
    const audit: InvoiceLineAudit = {
      line_id: line.id,
      type: line.type,
      formula: db.lineFormulas[line.type],
      plan: { ...line.plan, version: line.plan_version },
      rate: line.rate,
      params: {
        rounding_ms: version?.rounding_ms ?? 1,
        min_duration_ms: version?.min_duration_ms ?? 1,
        cold_start_policy: version?.cold_start_policy ?? 'as_duration',
      },
      events_count: line.type === 'cold_start' ? 41200 : 1284500,
      duplicates_dropped: 3112,
      events_hash: '7d2e41c09f3b5a6688d0c1e2f3a4b5c6d7e8f90112233445566778899aabbcc',
      intermediate: db.lineIntermediate[line.type],
      amount: line.amount,
    }
    return HttpResponse.json(audit)
  }),

  // 15. Журнал приёма событий
  http.get('/v1/events', async ({ request }) => {
    await delay(LATENCY)
    const q = new URL(request.url).searchParams
    const { start, end, details } = readPeriod(new URL(request.url), { required: false })
    if (details.length) return validation(details)
    const status = q.get('status')
    if (status && !['accepted', 'duplicate', 'rejected'].includes(status)) {
      return validation([{ field: 'status', message: 'status: accepted, duplicate или rejected' }])
    }
    const items = db.journalEvents.filter((e) => {
      const at = Date.parse(e.received_at)
      return (
        (!q.get('function_id') || e.function_id === q.get('function_id')) &&
        (!status || e.status === status) &&
        (!q.get('invocation_id') || e.invocation_id === q.get('invocation_id')) &&
        (Number.isNaN(start) || at >= start) &&
        (Number.isNaN(end) || at < end)
      )
    })
    return paginate(items, q)
  }),

  // 16. Журнал изменений тарифов
  http.get('/v1/audit-log', async ({ request }) => {
    await delay(LATENCY)
    const url = new URL(request.url)
    const { start, end, details } = readPeriod(url, { required: false })
    if (details.length) return validation(details)
    const items = db.auditLog.filter((a) => {
      const at = Date.parse(a.ts)
      return (Number.isNaN(start) || at >= start) && (Number.isNaN(end) || at < end)
    })
    return paginate(items, url.searchParams)
  }),
]
