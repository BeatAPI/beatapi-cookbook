import { randomUUID } from 'node:crypto'
import { existsSync, writeFileSync } from 'node:fs'
import { api, poll, type Context, type Task } from './client.ts'

export const video = { model: 'seedance-2-mini', resolution: '480p', duration: 8, aspect_ratio: '16:9' }
export const videoTier = 'seedance-2-mini-480p'

export async function render(
  ctx: Context,
  name: string,
  input: { model: string; prompt: string; [key: string]: unknown },
) {
  if (ctx.mode === 'quote') throw Error('Render requires --live')
  if (!input.prompt.trim() || input.prompt.length > 5000)
    throw Error('Expected a prompt of 1–5000 characters')
  const reference = 'model:' + input.model
  const journal = name + '.task.json'
  const submission = { reference, input }
  if (ctx.dry) {
    ctx.save(journal, { ...submission, idempotency_key: 'mock-' + name })
    return poll(
      { id: name, status: 'queued' },
      async (id) => ({
        id,
        status: 'succeeded',
        output: { url: 'https://example.invalid/' + name },
      }),
      async () => {},
    )
  }

  // Reserve a stable key before the first HTTP call, including ambiguous timeouts.
  if (!existsSync(ctx.file(journal))) {
    writeFileSync(
      ctx.file(journal),
      JSON.stringify({ ...submission, createdAt: Date.now(), idempotency_key: randomUUID() }),
      { flag: 'wx', mode: 0o600 },
    )
  }
  const saved = ctx.load(journal)
  if (
    saved.reference !== reference ||
    JSON.stringify(saved.input) !== JSON.stringify(input) ||
    !saved.idempotency_key
  )
    throw Error('Task input changed. Choose a fresh --out directory.')
  if (!saved.id && !(Date.now() - saved.createdAt < 23 * 3600000))
    throw Error('Unconfirmed start is too old. Reconcile account history before any new submission.')
  const status = async (task_id: string) =>
    (await api<{ data: Task }>('/v1/capabilities/run', { reference, operation: 'status', task_id })).data
  const start = saved.id
    ? await status(saved.id)
    : (
        await api<{ data: Task }>('/v1/capabilities/run', {
          ...submission,
          idempotency_key: saved.idempotency_key,
        })
      ).data
  if (!saved.id && start.id) ctx.save(journal, { ...saved, id: start.id })
  const url = await poll(start, status)
  if (!existsSync(ctx.file(name))) {
    // Separate unauthenticated request. Never forward the API key to an asset host.
    const response = await fetch(url, { signal: AbortSignal.timeout(120000), redirect: 'error' })
    if (!response.ok || !response.body) throw Error('Download failed for ' + name)
    const chunks: Buffer[] = []
    let size = 0
    for await (const chunk of response.body) {
      size += chunk.length
      if (size > 128 * 1024 * 1024) throw Error('Asset exceeds 128 MiB')
      chunks.push(Buffer.from(chunk))
    }
    if (!size) throw Error('Empty asset')
    ctx.save(name, Buffer.concat(chunks))
  }
  return url
}
