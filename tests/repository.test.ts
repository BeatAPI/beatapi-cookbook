import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (['.git', 'node_modules', 'out', '__pycache__'].includes(entry.name)) return []
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sources(path)
    return entry.isFile() &&
      (entry.name === '.env.example' || /\.(md|py|mjs|ts|json|yml|sh)$/.test(entry.name))
      ? [path]
      : []
  })
}
const files = sources('.').map((path) => ({ path, body: readFileSync(path, 'utf8') }))

test('only supported API routes and canonical documentation URLs', () => {
  const allowed = new Set([
    '/v1/pricing',
    '/v1/capabilities/search',
    '/v1/capabilities/inspect',
    '/v1/capabilities/run',
    '/v1/chat/completions',
  ])
  const pages = new Set([
    '', '/', '/docs', '/SKILL.md', '/dashboard/apikeys',
    '/muse-video-2-api', '/seedance-2.6-api', '/nano-banana-3-api',
  ].map((slug) => 'https://beatapi.io' + slug))
  const seen = new Set()
  for (const { path, body } of files) {
    assert.doesNotMatch(body, /docs\.beatapi\.io/i, path)
    for (const [url] of body.matchAll(/https?:\/\/beatapi\.io[^\s<>"'`\])]*/gi))
      assert.ok(pages.has(url), path + ' ' + url)
    for (const [endpoint] of body.matchAll(/\/v\d+\/[\w./-]+/g)) {
      assert.ok(allowed.has(endpoint), path + ' ' + endpoint)
      if (!path.startsWith('tests')) seen.add(endpoint)
    }
  }
  assert.deepEqual(seen, allowed)
})
test('no embedded credentials and empty environment template', () => {
  const literal =
    /\b(?:sk-|beatapi[_-](?:live|test)[_-])[\w-]{12,}|Bearer\s+[\w.-]{12,}|(?:BEATAPI_API_KEY|apiKey)\s*[:=]\s*['"`]?[\w-]{16,}/i
  for (const { path, body } of files) assert.doesNotMatch(body, literal, path)
  assert.equal(readFileSync('.env.example', 'utf8').trim(), 'BEATAPI_API_KEY=')
})
test('five recipe entrypoints and linked guides', () => {
  const dirs = readdirSync('recipes')
  assert.equal(dirs.length, 5)
  for (const dir of dirs) {
    assert.ok(existsSync(join('recipes', dir, 'run.ts')))
    assert.match(readFileSync(join('recipes', dir, 'README.md'), 'utf8'), /--dry-run/)
    assert.ok(readFileSync('README.md', 'utf8').includes('recipes/' + dir))
  }
})
