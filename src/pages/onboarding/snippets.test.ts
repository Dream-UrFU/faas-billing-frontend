import { describe, expect, it } from 'vitest'
import { buildSnippet } from './snippets'

const input = {
  apiOrigin: 'https://billing.example.com/',
  apiKey: 'fb_live_abc',
  startTs: '2026-10-28T13:30:01.540Z',
}

describe('buildSnippet', () => {
  it('curl по примеру контракта', () => {
    expect(buildSnippet('curl', input)).toBe(
      [
        'curl -X POST https://billing.example.com/v1/events \\',
        '  -H "Authorization: Bearer fb_live_abc" \\',
        '  -H "Content-Type: application/json" \\',
        `  -d '{"events":[{"invocation_id":"test-1","start_ts":"2026-10-28T13:30:01.540Z","duration_ms":120,"memory_mb":256,"vcpu":0.25}]}'`,
      ].join('\n'),
    )
  })

  it('во всех языках ключ и адрес подставлены, тело одно и то же', () => {
    for (const lang of ['curl', 'python', 'node'] as const) {
      const code = buildSnippet(lang, input)
      expect(code).toContain('https://billing.example.com/v1/events')
      expect(code).toContain('Bearer fb_live_abc')
      expect(code).toMatch(/"invocation_id": ?"test-1"/)
      expect(code).toContain('2026-10-28T13:30:01.540Z')
    }
  })
})
