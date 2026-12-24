import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { assertReady, context, https, unwrap } from '../../shared/client.ts'
import { sampleRates, usd } from '../../shared/pricing.ts'

const ctx = context('05', ['https://example.com'])
const input = { urls: [https(ctx.args[0])], format: 'text', max_chars: 2000 }
const ref = 'data:web.read'
const require = createRequire(import.meta.url)

function cli(name: string, args: string[], mock: unknown) {
  const file = name + '.json'
  if (ctx.dry) ctx.save(file, mock)
  else ctx.atomic(file, tmp => {
    const pkg = require.resolve('beatapi/package.json')
    const bin = resolve(dirname(pkg), require(pkg).bin.beatapi)
    const env: NodeJS.ProcessEnv = { ...process.env, BEATAPI_BASE_URL: 'https://api.beatapi.io' }
    if (name !== 'result') delete env.BEATAPI_API_KEY
    const { status, stderr, error } = spawnSync(process.execPath, [bin, 'capabilities', ...args, '--output', tmp], {
      env, stdio: ['ignore', 'ignore', 'pipe'], encoding: 'utf8', timeout: 90000,
    })
    if (status !== 0) {
      const detail = error?.message || stderr.trim() || 'exit ' + status
      const secret = process.env.BEATAPI_API_KEY?.trim()
      throw Error('CLI ' + name + ' failed: ' + (secret ? detail.replaceAll(secret, '[redacted]') : detail))
    }
    if (name === 'inspect') {
      const contract = JSON.parse(readFileSync(tmp, 'utf8'))
      if (contract.documentation?.url) {
        contract.documentation.url = 'https://beatapi.io/docs'
        writeFileSync(tmp, JSON.stringify(contract, null, 2) + '\n')
      }
    }
  })
  return ctx.load(file)
}

const search = cli('search', ['search', '--query', 'web read', '--limit', '5'], { data: [{ reference: ref }] })
if (!search.data.some((row: { reference: string }) => row.reference === ref)) throw Error('Web Read unavailable')
const inspect = cli('inspect', ['inspect', ref], {
  reference: ref, readiness: 'ready', execution: { executable: true }, pricing: { price_usd: sampleRates[ref] },
})
assertReady(inspect, ref)
ctx.save('input.json', input)
if (ctx.estimate({ onePage: usd(inspect.pricing.price_usd) })) {
  const result = unwrap(cli('result',
    ['run', ref, '--file', ctx.file('input.json'), '--view', 'preview', '--max-items', '1'],
    { items: [{ title: 'Example Domain', content: 'Synthetic page.' }] },
  ))
  const preview = result.items ?? result.results
  if (!preview?.length) throw Error('No page. Check result.json')
  ctx.save('handoff.json', {
    search: 'search.json', inspect: 'inspect.json', result: 'result.json',
    untrustedExcerpt: JSON.stringify(preview[0]).slice(0, 400),
  })
}
