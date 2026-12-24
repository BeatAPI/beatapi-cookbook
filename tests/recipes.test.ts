import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { poll } from '../shared/client.ts'
import { route } from '../recipes/04-multi-model-cost-router/route.ts'
import { sampleRates } from '../shared/pricing.ts'

const out = mkdtempSync(join(tmpdir(), 'cookbook-'))
after(() => rmSync(out, { recursive: true, force: true }))
const log = join(out, 'requests')
const read = (path: string) => readFileSync(join(out, path), 'utf8')
const json = (path: string) => JSON.parse(read(path))
function run(args: string[], extra: NodeJS.ProcessEnv = {}, fail = false) {
  const key = randomUUID()
  const proc = spawnSync(process.execPath, ['run.mjs', ...args, '--out', out], {
    env: {
      ...process.env,
      BEATAPI_API_KEY: key,
      LOG_FILE: log,
      NODE_OPTIONS: '--import=' + new URL('./transport.ts', import.meta.url).href,
      ...extra,
    },
    encoding: 'utf8',
    timeout: 20000,
  })
  assert.ok(!proc.stdout.includes(key) && !proc.stderr.includes(key))
  assert.equal(proc.status === 0, !fail, proc.stderr)
  return fail ? proc.stderr : JSON.parse(proc.stdout)
}

const fixtures = [
  ['01', 'script.json', 0.138306],
  ['02', 'report.md', 0.075456],
  ['03', 'story.mp4.task.json', 0.16],
  ['04', 'answer.txt', 0.0002587],
  ['05', 'handoff.json', 0.002],
] as const
for (const [id, file, price] of fixtures) {
  test(id + ' offline with no credentials', () => {
    const result = run([id, '--dry-run'], { BEATAPI_API_KEY: '', OFFLINE_ONLY: '1' })
    assert.equal(result.estimatedUSD, price)
    assert.ok(read(id + '/dry-run/' + file))
    if (id === '01') assert.equal(json('01/dry-run/script.json').length, 3)
    if (id === '02') {
      const { samples, coverage } = json('02/dry-run/evidence.json')
      assert.equal(coverage.length, 5)
      assert.equal(new Set(samples.map((s: { excerpt: string }) => s.excerpt)).size, 5)
      assert.equal(new Set(read('02/dry-run/report.md').match(/^\*\*Test\*\* .+/gm)).size, 5)
    }
    if (id === '03') assert.equal(json('03/dry-run/close.png.task.json').input.images.length, 3)
    if (id === '05') assert.ok(json('05/dry-run/handoff.json').untrustedExcerpt.length <= 400)
  })
}
test('live is explicit and needs a key and inputs', () => {
  assert.equal(run(['04'], { OFFLINE_ONLY: '1' }).mode, 'dry-run')
  assert.match(run(['01', '--live'], { BEATAPI_API_KEY: '' }, true), /BEATAPI_API_KEY/)
  assert.match(run(['01', '--live', '--dry-run'], {}, true), /Choose one/)
  assert.match(run(['03', '--live'], {}, true), /Expected 2/)
})
test('route uses comparable units, ignores unavailable tiers and reacts to price changes', () => {
  assert.equal(route('text', 'compare these', sampleRates).selected.model, 'gpt-5.6-terra')
  assert.equal(route('image', 'cup', sampleRates).selected.model, 'nano-banana')
  assert.equal(route('image', 'detailed cup', sampleRates).selected.model, 'nano-banana-2')
  assert.equal(
    route('text', 'short', { ...sampleRates, 'gpt-6-luna-output': 5 }).selected.model,
    'gpt-5.6-luna',
  )
  assert.throws(() => route('image', 'cup', {}), /No priced/)
  assert.throws(() => route('image', 'cup', { 'nano-banana-1k': NaN }), /price/)
})
test('poll respects server delay, task identity, failures, bounds and HTTPS', async () => {
  const queued = { id: 'job', status: 'queued', poll_after_seconds: 11 }
  const wait = async (ms: number) => {
    assert.equal(ms, 11000)
  }
  const check = (change: Partial<typeof queued> & { output?: { url: string } }) =>
    poll(queued, async () => ({ ...queued, ...change }), wait, 2)
  await assert.rejects(check({}), /limit/)
  await assert.rejects(check({ id: 'other' }), /changed/)
  await assert.rejects(check({ status: 'failed' }), /failed/)
  await assert.rejects(check({ status: 'succeeded', output: { url: 'http://example.com' } }), /HTTPS/)
})
test('quote uses public endpoints only', () => {
  for (const args of [
    ['01', 'https://example.com'],
    ['02', 'cup'],
    ['03', 'https://example.com/a', 'https://example.com/b'],
    ['04', 'image', 'cup'],
    ['05', 'https://example.com'],
  ])
    assert.equal(run([...args, '--quote'], { BEATAPI_API_KEY: '' }).mode, 'quote')
  assert.doesNotMatch(read('requests'), /capabilities\/run|chat\/completions/)
})
test('mock live SDK, data previews, download and official CLI', () => {
  run(['01', '--live', 'https://example.com'])
  assert.equal(read('01/live/ad.mp4'), 'mock media')
  run(['02', '--live', 'cup'])
  assert.match(read('02/live/report.md'), /X · P1/)
  run(['04', '--live', 'text', 'compare mugs'])
  assert.equal(read('04/live/answer.txt').trim(), 'Harbor Blue')
  run(['05', '--live', 'https://example.com'])
  assert.match(json('05/live/handoff.json').untrustedExcerpt, /A handle/)
})
test('CLI reruns replace stable files and failures preserve results without leaking credentials', () => {
  const args = ['05', '--live', 'https://example.com']
  run(args)
  const result = read('05/live/result.json')
  assert.match(run(args, { BREAK_AUTH: '1' }, true), /Mock rejection/)
  assert.equal(read('05/live/result.json'), result)
  assert.deepEqual(readdirSync(join(out, '05/live')).sort(),
    ['estimate.json', 'handoff.json', 'input.json', 'inputs.json', 'inspect.json', 'result.json', 'search.json'])
  const guide = readFileSync('recipes/05-coding-agent-cli-workflow/README.md', 'utf8')
  assert.deepEqual(json('05/dry-run/handoff.json'), JSON.parse(guide.split('```json')[1].split('```')[0]))
})
test('chat errors expose only HTTP status', () => {
  const error = run(['04', '--live', 'text', 'compare mugs'], { BREAK_AUTH: '1' }, true)
  assert.match(error, /HTTP 403/)
  assert.doesNotMatch(error, /Mock rejection/)
})
test('ambiguous starts reuse one key, completed jobs resume by status only', () => {
  const args = ['03', '--live', 'https://example.com/a', 'https://example.com/b']
  assert.match(run(args, { BREAK_START: '1' }, true), /503/)
  const saved = json('03/live/open.png.task.json')
  assert.ok(!saved.id)
  run(args)
  const frames = ['open.png', 'close.png', 'story.mp4'].map((name) =>
    json('03/live/' + name + '.task.json'),
  )
  assert.equal(new Set(frames.map((f) => f.idempotency_key)).size, 3)
  assert.equal(frames[0].idempotency_key, saved.idempotency_key)
  assert.equal(frames[2].input.images.length, 2)
  assert.ok(existsSync(join(out, '03/live/story.mp4')))
  const offset = read('requests').length
  run(args)
  const calls = read('requests').slice(offset)
  assert.doesNotMatch(calls, /idempotency_key/)
  assert.equal(calls.match(/"operation":"status"/g)?.length, 3)
  assert.match(run([...args.slice(0, -1), 'https://example.com/c'], {}, true), /Inputs changed/)
})
