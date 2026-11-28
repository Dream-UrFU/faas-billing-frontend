import type {
  AuditLogEntry,
  FaasFunction,
  FunctionEvent,
  InvoiceLine,
  JournalEvent,
  Plan,
  PlanVersion,
  TopFunction,
  UsageSummary,
} from '../shared/api/types'

/*
 * Данные для моков взяты из примеров API_CONTRACT.md бэкенда: план Standard v3
 * (price_per_call 0.0000002, price_per_ms 0.000000001, price_per_gb_second 0.0000166,
 * price_per_vcpu_second 0.000018, as_duration), функции с 512 МБ и 0,5 vCPU.
 * Части стоимости сходятся с итогом: 0.2569 + 0.0961 + 0.7978 + 0.8651 + 0.2413 = 2.2572.
 *
 * Как и бэкенд по DECISIONS.md, сид создаёт Standard с версиями 1–3 и функции.
 */

export const PLAN_STANDARD = '0c9d7e11-6a2b-4c3d-8e4f-5a6b7c8d9e0f'
export const FN_RESIZE = '5b0e1a52-3c1d-4f5e-9a70-1d2c3b4a5f60'
export const FN_EMAIL = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d'
export const FN_AUTH = '3e2d1c0b-9a8f-4e7d-a6c5-b4a39281706f'

export const plans: Plan[] = [
  {
    id: PLAN_STANDARD,
    name: 'Standard',
    current_version: { version: 3, valid_from: '2026-10-01T00:00:00.000Z' },
    scheduled_version: null,
    created_at: '2026-02-25T08:30:00.000Z',
  },
]

/** Версии от новой к старой, как отдаёт эндпоинт 9. */
export const planVersions: Record<string, PlanVersion[]> = {
  [PLAN_STANDARD]: [
    {
      version: 3,
      status: 'active',
      valid_from: '2026-10-01T00:00:00.000Z',
      price_per_call: '0.0000002',
      price_per_ms: '0.000000001',
      price_per_gb_second: '0.0000166',
      price_per_vcpu_second: '0.000018',
      rounding_ms: 1,
      min_duration_ms: 1,
      cold_start_policy: 'as_duration',
      cold_start_rate_per_second: null,
      created_at: '2026-09-30T09:12:00.000Z',
      created_by: 'ops-anna',
    },
    {
      version: 2,
      status: 'archived',
      valid_from: '2026-07-01T00:00:00.000Z',
      price_per_call: '0.0000002',
      price_per_ms: '0',
      price_per_gb_second: '0.000017',
      price_per_vcpu_second: '0.000018',
      rounding_ms: 100,
      min_duration_ms: 100,
      cold_start_policy: 'as_duration',
      cold_start_rate_per_second: null,
      created_at: '2026-06-20T11:00:00.000Z',
      created_by: 'seed',
    },
    {
      version: 1,
      status: 'archived',
      valid_from: '2026-03-01T00:00:00.000Z',
      price_per_call: '0.0000003',
      price_per_ms: '0',
      price_per_gb_second: '0.000017',
      price_per_vcpu_second: '0.00002',
      rounding_ms: 100,
      min_duration_ms: 100,
      cold_start_policy: 'free',
      cold_start_rate_per_second: null,
      created_at: '2026-02-25T08:30:00.000Z',
      created_by: 'seed',
    },
  ],
}

const standard = { id: PLAN_STANDARD, name: 'Standard', version: 3 }

/** От новых к старым по created_at, как отдаёт эндпоинт 4. */
export const functions: FaasFunction[] = [
  {
    id: FN_AUTH,
    name: 'auth-hook',
    mode: 'production',
    plan: standard,
    created_at: '2026-10-05T14:40:00.000Z',
  },
  {
    id: FN_EMAIL,
    name: 'send-email',
    mode: 'production',
    plan: standard,
    created_at: '2026-10-02T10:15:00.000Z',
  },
  {
    id: FN_RESIZE,
    name: 'resize-image',
    mode: 'production',
    plan: standard,
    created_at: '2026-10-01T09:00:00.000Z',
  },
]

export const summary: Omit<UsageSummary, 'period' | 'updated_at'> = {
  calls: 1284500,
  calls_change_pct: 12.0,
  cold_calls: 41200,
  duration_ms_sum: 96120400,
  duration_ms_avg: 74.8,
  gb_seconds: '48060.200',
  vcpu_seconds: '48060.200',
  cost_total: '2.2572',
  cost_breakdown: {
    calls: '0.2569',
    duration: '0.0961',
    memory: '0.7978',
    cpu: '0.8651',
    cold_start: '0.2413',
  },
}

export const topFunctions: TopFunction[] = [
  {
    function_id: FN_RESIZE,
    name: 'resize-image',
    calls: 640100,
    cold_start_pct: 2.1,
    cost: '1.1438',
  },
  { function_id: FN_AUTH, name: 'auth-hook', calls: 232400, cold_start_pct: 5.8, cost: '0.6058' },
  { function_id: FN_EMAIL, name: 'send-email', calls: 412000, cold_start_pct: 0.4, cost: '0.5076' },
]

/**
 * Новые функции: когда создана. Моки не видят настоящий curl, поэтому
 * имитируют платформу: через FIRST_EVENT_DELAY_MS после создания у функции
 * появляется первое событие, как после тестового запроса из онбординга.
 */
export const createdAt: Record<string, number> = {}
export const FIRST_EVENT_DELAY_MS = 6000

/** Стоимость одного события по v3: 10 знаков. */
export const functionEvents: Record<string, FunctionEvent[]> = {
  [FN_RESIZE]: [
    {
      invocation_id: 'b02c7e10',
      start_ts: '2026-10-28T13:30:01.540Z',
      duration_ms: 455,
      init_ms: 320,
      memory_mb: 512,
      vcpu: 0.5,
      cold_start: true,
      status: 'ok',
      plan_version: 3,
      cost: '0.0000143825',
    },
    {
      invocation_id: 'a91f3c05',
      start_ts: '2026-10-28T13:29:58.120Z',
      duration_ms: 62,
      init_ms: 0,
      memory_mb: 512,
      vcpu: 0.5,
      cold_start: false,
      status: 'ok',
      plan_version: 3,
      cost: '0.0000013346',
    },
  ],
}

/**
 * Свежие принятые события функции за последние ~30 часов: таблица «Последние
 * события» на W2 не пустая. Стоимость по формуле контракта и ставкам v3
 * (as_duration, округление 1 мс); во float, моку этого достаточно.
 */
function recentFunctionEvents(
  seed: number,
  memoryMb: number,
  vcpu: number,
  now: number,
): FunctionEvent[] {
  const base = Math.floor(now / 60_000) * 60_000
  const gb = memoryMb / 1024
  const events: FunctionEvent[] = []
  for (let i = 0; i < 90; i++) {
    const duration = 40 + ((i * 37 + seed * 11) % 180)
    const cold = (i + seed) % 15 === 0
    const init = cold ? 280 + ((i * 13) % 90) : 0
    const warm =
      0.0000002 +
      duration * 0.000000001 +
      (duration / 1000) * gb * 0.0000166 +
      (duration / 1000) * vcpu * 0.000018
    const coldCost = cold
      ? init * 0.000000001 + (init / 1000) * (gb * 0.0000166 + vcpu * 0.000018)
      : 0
    events.push({
      invocation_id: `${seed}-${(4096 + i).toString(16)}`,
      start_ts: new Date(base - i * 20 * 60_000 - seed * 7000).toISOString(),
      duration_ms: duration,
      init_ms: init,
      memory_mb: memoryMb,
      vcpu,
      cold_start: cold,
      status: (i + seed) % 31 === 0 ? 'error' : 'ok',
      plan_version: 3,
      cost: (warm + coldCost).toFixed(10),
    })
  }
  return events
}

const loadedAt = Date.now()
functionEvents[FN_RESIZE] = [
  ...recentFunctionEvents(1, 512, 0.5, loadedAt),
  ...functionEvents[FN_RESIZE]!,
]
functionEvents[FN_EMAIL] = recentFunctionEvents(2, 128, 0.25, loadedAt)
functionEvents[FN_AUTH] = recentFunctionEvents(3, 256, 0.25, loadedAt)

const lineTypes = [
  { type: 'calls', unit: 'call', quantity: '1284500', rate: '0.0000002', amount: '0.2569' },
  { type: 'duration', unit: 'ms', quantity: '96120400', rate: '0.000000001', amount: '0.0961' },
  { type: 'memory', unit: 'gb_second', quantity: '48060.200', rate: '0.0000166', amount: '0.7978' },
  { type: 'cpu', unit: 'vcpu_second', quantity: '48060.200', rate: '0.000018', amount: '0.8651' },
  { type: 'cold_start', unit: 'cold_call', quantity: '41200', rate: null, amount: '0.2413' },
] as const

export const invoiceLines: InvoiceLine[] = lineTypes.map((line) => ({
  ...line,
  id: `${PLAN_STANDARD}-v3-${line.type}`,
  plan: { id: PLAN_STANDARD, name: 'Standard' },
  plan_version: 3,
}))

export const invoiceTotal = '2.2572'

/** Формулы для блока «Аудит расчёта», по разделу 4 контракта. */
export const lineFormulas: Record<InvoiceLine['type'], string> = {
  calls: 'count(events) * price_per_call',
  duration: 'sum(max(min_duration_ms, round_up(duration_ms, rounding_ms))) * price_per_ms',
  memory:
    'sum(max(min_duration_ms, round_up(duration_ms, rounding_ms)) / 1000 * memory_mb / 1024) * price_per_gb_second',
  cpu: 'sum(max(min_duration_ms, round_up(duration_ms, rounding_ms)) / 1000 * vcpu) * price_per_vcpu_second',
  cold_start:
    'sum(round_up(init_ms, rounding_ms) * price_per_ms + round_up(init_ms, rounding_ms) / 1000 * (memory_mb / 1024 * price_per_gb_second + vcpu * price_per_vcpu_second))',
}

export const lineIntermediate: Record<InvoiceLine['type'], Record<string, number | string>> = {
  calls: { calls: 1284500 },
  duration: { billable_ms_sum: 96120400 },
  memory: { billable_ms_sum: 96120400, gb_seconds: '48060.200' },
  cpu: { billable_ms_sum: 96120400, vcpu_seconds: '48060.200' },
  cold_start: { cold_calls: 41200, init_billable_ms_sum: 13184000 },
}

/**
 * Свежая история приёма за последние двое суток, чтобы журнал с фильтром
 * «за 24 часа» был не пустым. Детерминированная: одинаковая при каждой загрузке
 * в пределах одной минуты. Каждое 9-е событие — повтор, каждое 23-е — отказ.
 */
function recentJournal(now: number): JournalEvent[] {
  const fns = [
    { id: FN_RESIZE, name: 'resize-image' },
    { id: FN_EMAIL, name: 'send-email' },
    { id: FN_AUTH, name: 'auth-hook' },
  ]
  const rejections = [
    { code: 'invalid_field', reason: 'duration_ms должен быть не меньше 0' },
    { code: 'too_old', reason: 'start_ts старше 30 дней' },
    { code: 'in_future', reason: 'start_ts позже чем через 5 минут' },
  ]
  const base = Math.floor(now / 60_000) * 60_000
  const events: JournalEvent[] = []
  for (let i = 0; i < 120; i++) {
    const fn = fns[i % fns.length]!
    const received = base - i * 23 * 60_000 - (i % 7) * 1000
    const invocation = `inv-${(1000 + i).toString(16)}`
    const start = new Date(received - 150).toISOString()
    if (i % 23 === 11) {
      const r = rejections[i % rejections.length]!
      events.push({
        received_at: new Date(received).toISOString(),
        invocation_id: invocation,
        function_id: fn.id,
        function_name: fn.name,
        start_ts: r.code === 'invalid_field' ? null : start,
        status: 'rejected',
        reason_code: r.code,
        reason: r.reason,
      })
      continue
    }
    events.push({
      received_at: new Date(received).toISOString(),
      invocation_id: invocation,
      function_id: fn.id,
      function_name: fn.name,
      start_ts: start,
      status: 'accepted',
      reason_code: null,
      reason: null,
    })
    if (i % 9 === 4) {
      // Повтор того же вызова через пару секунд: ретрай платформы.
      events.unshift({
        received_at: new Date(received + 2300).toISOString(),
        invocation_id: invocation,
        function_id: fn.id,
        function_name: fn.name,
        start_ts: start,
        status: 'duplicate',
        reason_code: i % 18 === 4 ? 'conflict' : 'duplicate',
        reason: i % 18 === 4 ? 'повтор invocation_id с другими данными' : 'повтор invocation_id',
      })
    }
  }
  return events
}

/** Журнал приёма, от новых к старым по received_at. */
export const journalEvents: JournalEvent[] = [
  {
    received_at: '2026-10-28T13:30:02.310Z',
    invocation_id: 'c7d04b22',
    function_id: FN_EMAIL,
    function_name: 'send-email',
    start_ts: null,
    status: 'rejected',
    reason_code: 'invalid_field',
    reason: 'duration_ms должен быть не меньше 0',
  },
  {
    received_at: '2026-10-28T13:30:01.900Z',
    invocation_id: 'a91f3c05',
    function_id: FN_RESIZE,
    function_name: 'resize-image',
    start_ts: '2026-10-28T13:29:58.120Z',
    status: 'duplicate',
    reason_code: 'duplicate',
    reason: 'повтор invocation_id',
  },
  {
    received_at: '2026-10-28T13:30:01.700Z',
    invocation_id: 'b02c7e10',
    function_id: FN_RESIZE,
    function_name: 'resize-image',
    start_ts: '2026-10-28T13:30:01.540Z',
    status: 'accepted',
    reason_code: null,
    reason: null,
  },
  {
    received_at: '2026-10-28T13:29:58.300Z',
    invocation_id: 'a91f3c05',
    function_id: FN_RESIZE,
    function_name: 'resize-image',
    start_ts: '2026-10-28T13:29:58.120Z',
    status: 'accepted',
    reason_code: null,
    reason: null,
  },
]

journalEvents.push(...recentJournal(loadedAt))
journalEvents.sort((a, b) => b.received_at.localeCompare(a.received_at))

export const auditLog: AuditLogEntry[] = [
  {
    ts: '2026-09-30T09:12:00.000Z',
    actor: 'ops-anna',
    action: 'plan_version_created',
    plan: { id: PLAN_STANDARD, name: 'Standard' },
    from_version: 2,
    to_version: 3,
  },
  {
    ts: '2026-06-20T11:00:00.000Z',
    actor: 'seed',
    action: 'plan_version_created',
    plan: { id: PLAN_STANDARD, name: 'Standard' },
    from_version: 1,
    to_version: 2,
  },
  {
    ts: '2026-02-25T08:30:00.000Z',
    actor: 'seed',
    action: 'plan_version_created',
    plan: { id: PLAN_STANDARD, name: 'Standard' },
    from_version: null,
    to_version: 1,
  },
]
