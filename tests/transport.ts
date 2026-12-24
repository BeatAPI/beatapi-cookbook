// Preloaded in recipe subprocesses (and the CLI subprocess). No network fallback.
import { appendFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { randomUUID } from 'node:crypto'
import { sampleRates } from '../shared/pricing.ts'

const wrapped = (data: unknown) => Response.json({ data })
const rates = Object.entries(sampleRates)
globalThis.fetch = async (target, options) => {
  const request = new Request(target, options)
  const url = new URL(request.url)
  const auth = request.headers.has('authorization')
  if (process.env.OFFLINE_ONLY) throw Error('Unexpected network request')
  if (url.origin === 'https://example.invalid') {
    assert.equal(auth, false)
    return new Response('mock media')
  }
  assert.equal(url.origin, 'https://api.beatapi.io')
  const path = url.pathname
  assert.equal(auth, ['/v1/capabilities/run', '/v1/chat/completions'].includes(path))
  assert.equal(request.method, path === '/v1/pricing' ? 'GET' : 'POST')
  assert.equal(request.headers.has('content-type'), request.method === 'POST')
  if (auth && process.env.BREAK_AUTH)
    return Response.json({ error: { message: 'Mock rejection ' + process.env.BEATAPI_API_KEY } }, { status: 403 })
  const body = request.body ? await request.json() : {}
  appendFileSync(process.env.LOG_FILE!, JSON.stringify({ path, body }) + '\n')
  const ref = body.reference
  switch (path) {
    case '/v1/pricing': {
      const specs = rates.map(([id, beatapiUsd]) => ({ id, beatapiUsd }))
      return wrapped({ currency: 'USD', groups: [{ specs }] })
    }
    case '/v1/capabilities/search': {
      assert.ok(body.query)
      const refs = Object.keys(sampleRates).filter((r) => r.startsWith('data:'))
      return wrapped({ data: refs.map((reference) => ({ reference })) })
    }
    case '/v1/capabilities/inspect':
      return wrapped({
        reference: ref,
        readiness: 'runnable',
        execution: { executable: true },
        pricing: {
          price_usd: sampleRates[ref],
          tiers: rates.map(([id, price_usd]) => ({ id, price_usd })),
        },
      })
    case '/v1/chat/completions': {
      assert.equal(body.messages[1].role, 'user')
      const system = body.messages[0].content
      const content = system.includes('three short')
        ? '["a","b","c"]'
        : system.includes('breakout')
          ? '[{"id":"P1","observation":"210 likes","hypothesis":"Gloves","experiment":"Test it"}]'
          : 'Harbor Blue'
      return Response.json({
        choices: [{ message: { role: 'assistant', content }, finish_reason: 'stop' }],
      })
    }
    case '/v1/capabilities/run': {
      if (body.operation === 'status') {
        assert.equal(body.input, undefined)
        const output = { url: 'https://example.invalid/file' }
        return wrapped({ id: body.task_id, status: 'succeeded', output })
      }
      assert.ok(body.input)
      if (ref.startsWith('data:')) {
        if (body.view === 'preview') {
          assert.ok([1, 4].includes(body.max_items))
          return Response.json({ items: [{ title: 'A handle', likes: 210 }] })
        }
        assert.equal(ref, 'data:web.read')
        return Response.json({ results: [{ content: 'A wide handle.' }] })
      }
      assert.equal(ref, 'model:' + body.input.model)
      assert.ok(body.idempotency_key)
      if (process.env.BREAK_START) return new Response('', { status: 503 })
      return wrapped({ id: randomUUID(), status: 'queued', poll_after_seconds: 1 })
    }
    default:
      throw Error('Unknown API route')
  }
}
