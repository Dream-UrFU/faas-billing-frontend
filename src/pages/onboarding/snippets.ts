/**
 * Примеры отправки тестового события в POST /v1/events (эндпоинт 0 контракта).
 * Функция определяется по ключу, поэтому function_id в теле нет.
 * Значения события взяты из примера контракта для экрана онбординга.
 */

export type SnippetLang = 'curl' | 'python' | 'node'

export interface SnippetInput {
  /** Адрес API без /v1, например https://billing.example.com. */
  apiOrigin: string
  apiKey: string
  /** Время начала вызова, ISO 8601 UTC. */
  startTs: string
}

function testEvent(startTs: string) {
  return {
    invocation_id: 'test-1',
    start_ts: startTs,
    duration_ms: 120,
    memory_mb: 256,
    vcpu: 0.25,
  }
}

export function buildSnippet(lang: SnippetLang, { apiOrigin, apiKey, startTs }: SnippetInput) {
  const url = `${apiOrigin.replace(/\/$/, '')}/v1/events`
  const body = { events: [testEvent(startTs)] }

  switch (lang) {
    case 'curl':
      return [
        `curl -X POST ${url} \\`,
        `  -H "Authorization: Bearer ${apiKey}" \\`,
        `  -H "Content-Type: application/json" \\`,
        `  -d '${JSON.stringify(body)}'`,
      ].join('\n')

    case 'python':
      return [
        'import requests',
        '',
        'response = requests.post(',
        `    "${url}",`,
        `    headers={"Authorization": "Bearer ${apiKey}"},`,
        // В теле нет true/false/null, поэтому JSON подходит как литерал Python.
        `    json=${JSON.stringify(body, null, 4).replace(/\n/g, '\n    ')},`,
        ')',
        'print(response.status_code, response.json())',
      ].join('\n')

    case 'node':
      return [
        `const response = await fetch("${url}", {`,
        '  method: "POST",',
        '  headers: {',
        `    Authorization: "Bearer ${apiKey}",`,
        '    "Content-Type": "application/json",',
        '  },',
        `  body: JSON.stringify(${JSON.stringify(body, null, 2).replace(/\n/g, '\n  ')}),`,
        '})',
        'console.log(response.status, await response.json())',
      ].join('\n')
  }
}
