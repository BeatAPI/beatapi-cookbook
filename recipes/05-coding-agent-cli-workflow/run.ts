import { randomUUID } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { assertReady, context, https } from '../../shared/client.ts'
import { usd } from '../../shared/pricing.ts'

const ctx = context('05', ['https://example.com'])
const input = { urls: [https(ctx.args[0])], format: 'text', max_chars: 2000 }
const ref = 'data:web.read'
const bin = fileURLToPath(new URL('../../node_modules/beatapi/dist/bin.js', import.meta.url))
function cli(name: string, args: string[], mock: unknown) {
  // CLI output files are exclusive. Discard duplicate stdout to keep agent context small.
  const path = name + '-' + randomUUID() + '.json'
  if (ctx.dry) ctx.save(path, mock)
  else {
    const env: NodeJS.ProcessEnv = { ...process.env, BEATAPI_BASE_URL: 'https://api.beatapi.io' }
    if (name !== 'result') delete env.BEATAPI_API_KEY
    try {
      execFileSync(process.execPath, [bin, 'capabilities', ...args, '--output', ctx.file(path)], {
        env,
        stdio: 'ignore',
        timeout: 90000,
      })
    } catch {
      throw Error('CLI ' + name + ' failed. Check npm ci, network and account usage before retrying.')
    }
  }
  return { path, body: ctx.load(path) }
}

const search = cli('search', ['search', '--query', 'web read', '--limit', '5'], {
  data: [{ reference: ref }],
})
if (!search.body.data.some((row: { reference: string }) => row.reference === ref))
  throw Error('Web Read unavailable')
const inspect = cli('inspect', ['inspect', ref], {
  reference: ref,
  readiness: 'ready',
  execution: { executable: true },
  pricing: { price_usd: '0.002' },
})
assertReady(inspect.body, ref)
ctx.save('input.json', input)
if (ctx.estimate({ onePage: usd(inspect.body.pricing.price_usd) })) {
  const result = cli(
    'result',
    ['run', ref, '--file', ctx.file('input.json'), '--view', 'preview', '--max-items', '1'],
    { items: [{ title: 'Example Domain', content: 'Synthetic page.' }] },
  )
  const preview =
    result.body.items ?? result.body.data?.items ?? result.body.results ?? result.body.data?.results
  if (!preview?.length) throw Error('No page. Check ' + result.path)
  ctx.save('handoff.json', {
    search: search.path,
    inspect: inspect.path,
    result: result.path,
    untrustedExcerpt: JSON.stringify(preview[0]).slice(0, 400),
  })
}
