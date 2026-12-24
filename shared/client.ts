import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { setTimeout as sleep } from 'node:timers/promises'
import { rateTable, sampleRates, textCost, usd, type Catalog } from './pricing.ts'

const origin = 'https://api.beatapi.io'
type Endpoint =
  | '/v1/capabilities/search'
  | '/v1/capabilities/inspect'
  | '/v1/capabilities/run'
  | '/v1/pricing'
type Input = Record<string, unknown>
type Contract = {
  reference: string
  readiness: string
  execution: { executable: boolean; mode: string }
  pricing: { price_usd?: string; tiers?: { id: string; price_usd: string }[] }
}
export type Task = {
  id: string
  status: string
  poll_after_seconds?: number
  output?: { url?: string; media?: { url: string }[] }
}
export type Preview = {
  items?: unknown[]
  items_total?: number
  results?: { content: string }[]
  usage?: { price_usd: string }
  request_id?: string
}

export function https(value: string) {
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.username || url.password)
    throw Error('Expected HTTPS without credentials')
  return value
}

export function assertReady(contract: Contract, ref: string) {
  if (
    contract.reference !== ref ||
    !['ready', 'runnable'].includes(contract.readiness) ||
    !contract.execution.executable
  )
    throw Error('Unavailable capability: ' + ref)
}

export async function api<T>(path: Endpoint, body?: Input): Promise<T> {
  const headers = new Headers({ 'Content-Type': 'application/json' })
  if (path === '/v1/capabilities/run') headers.set('Authorization', 'Bearer ' + key())
  const response = await fetch(origin + path, {
    method: body ? 'POST' : 'GET',
    body: JSON.stringify(body),
    headers,
    redirect: 'error',
    signal: AbortSignal.timeout(90000),
  })
  if (!response.ok) throw Error(`${path} HTTP ${response.status}. Check the dashboard before retrying.`)
  return response.json()
}

function key() {
  const value = process.env.BEATAPI_API_KEY?.trim()
  if (!value) throw Error('Set BEATAPI_API_KEY before --live')
  return value
}

export async function poll(
  task: Task,
  status: (id: string) => Promise<Task>,
  wait: (ms: number) => Promise<void> = sleep,
  limit = 90,
) {
  const id = task.id
  if (!id) throw Error('Missing task ID')
  for (let i = 0; i <= limit; i++) {
    if (task.id !== id) throw Error('Task ID changed')
    if (task.status === 'succeeded') {
      const url = task.output?.url ?? task.output?.media?.[0]?.url
      if (!url) throw Error('Missing output URL for ' + id)
      return https(url)
    }
    if (!['queued', 'processing', 'pending', 'running'].includes(task.status))
      throw Error(`Task ${id} stopped: ${task.status}`)
    if (i === limit) break
    const seconds = task.poll_after_seconds ?? 8
    if (!(seconds > 0 && seconds <= 300)) throw Error('Unsafe polling interval')
    await wait(Math.max(1, seconds) * 1000)
    task = await status(id)
  }
  throw Error('Polling limit reached. Resume task ' + id + ' in the same output directory.')
}

export function context(id: string, defaults: string[]) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      'dry-run': { type: 'boolean' },
      quote: { type: 'boolean' },
      live: { type: 'boolean' },
      out: { type: 'string' },
    },
  })
  if ([values.live, values.quote, values['dry-run']].filter(Boolean).length > 1)
    throw Error('Choose one mode')
  const mode = values.live ? 'live' : values.quote ? 'quote' : 'dry-run'
  const dry = mode === 'dry-run'
  if (values.live) key()
  const args = dry && !positionals.length ? defaults : positionals
  if (args.length !== defaults.length || args.some((s) => !s.trim()))
    throw Error(`Expected ${defaults.length} input(s). See the recipe README.`)
  const dir = join(values.out || 'out', id, mode)
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const file = (name: string) => join(dir, name)
  function save(name: string, value: unknown) {
    const tmp = file(name + '.' + randomUUID())
    writeFileSync(
      tmp,
      typeof value === 'string' || Buffer.isBuffer(value)
        ? value
        : JSON.stringify(value, null, 2) + '\n',
      { mode: 0o600, flag: 'wx' },
    )
    renameSync(tmp, file(name))
  }
  function load(name: string) {
    return JSON.parse(readFileSync(file(name), 'utf8'))
  }
  if (values.live) {
    if (!existsSync(file('inputs.json')))
      writeFileSync(file('inputs.json'), JSON.stringify(args), { flag: 'wx', mode: 0o600 })
    if (JSON.stringify(load('inputs.json')) !== JSON.stringify(args))
      throw Error('Inputs changed. Use --out with a new directory.')
  }

  async function rates() {
    if (dry) return sampleRates
    const { data } = await api<{ data: Catalog }>('/v1/pricing')
    return rateTable(data)
  }
  async function inspect(reference: string, tier?: string) {
    if (dry) return usd(sampleRates[tier ?? reference])
    const { data } = await api<{ data: Contract }>('/v1/capabilities/inspect', { reference })
    assertReady(data, reference)
    return usd(tier ? data.pricing.tiers?.find((t) => t.id === tier)?.price_usd : data.pricing.price_usd)
  }
  async function discover(query: string, reference: string) {
    if (dry) return
    const { data } = await api<{ data: { data: { reference: string }[] } }>('/v1/capabilities/search', {
      query,
      limit: 5,
    })
    if (!data.data.some((c) => c.reference === reference))
      throw Error('Search did not return ' + reference)
  }
  function estimate(lines: Record<string, number>) {
    const estimatedUSD = Number(
      Object.values(lines)
        .reduce((a, b) => a + usd(b), 0)
        .toFixed(9),
    )
    const result = { mode, dir, estimatedUSD, lines }
    save('estimate.json', result)
    console.log(JSON.stringify(result))
    return mode !== 'quote'
  }
  async function read(reference: string, input: Input, mock: Preview, preview = false) {
    if (dry) return mock
    if (!values.live) throw Error('Read requires --live')
    const reply = await api<Preview & { data?: Preview }>('/v1/capabilities/run', {
      reference,
      input,
      ...(preview && { view: 'preview', max_items: 4 }),
    })
    return reply.items || reply.results ? reply : (reply.data ?? reply)
  }
  async function chat(instructions: string, content: string, mock: string, model = 'gpt-6-luna') {
    if (dry) return mock
    if (!values.live) throw Error('Chat requires --live')
    const { default: OpenAI } = await import('openai')
    const client = new OpenAI({ apiKey: key(), baseURL: origin + '/v1', maxRetries: 0, timeout: 90000 })
    const response = await client.chat.completions
      .create({
        model,
        messages: [
          { role: 'system', content: instructions },
          { role: 'user', content },
        ],
        max_completion_tokens: 2048,
      })
      .catch(() => {
        throw Error('Chat request failed. Check usage before retrying.')
      })
    const answer = response.choices[0]?.message.content
    if (!answer || response.choices[0].finish_reason === 'length')
      throw Error('Empty or truncated completion')
    save('tokens.json', response.usage ?? {})
    return answer.trim()
  }
  return { args, dir, file, save, load, dry, mode, rates, inspect, discover, estimate, read, chat }
}
export type Context = ReturnType<typeof context>
export { textCost }
