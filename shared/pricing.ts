// Small offline sample from public Inspect and Pricing, 2026-12-24 (USD).
export const sampleRates: Record<string, number> = {
  'data:web.read': 0.002,
  'data:twitter.search': 0.00045,
  'data:tiktok.app.v3.fetch_video_search_result': 0.003,
  'data:youtube.web.search_video': 0.003,
  'data:xiaohongshu.app_v2.search_notes': 0.03,
  'data:douyin.search.fetch_video_search_v4': 0.03,
  'seedance-2-mini-480p': 0.136,
  'nano-banana-1k': 0.012,
  'nano-banana-2-1k': 0.015,
  'nano-banana-2-2k': 0.015,
  'nano-banana-pro-2k': 0.024,
  'gpt-6-luna-input': 0.025,
  'gpt-6-luna-output': 0.125,
  'gpt-5.6-luna-input': 0.05,
  'gpt-5.6-luna-output': 0.3,
  'gpt-5.6-terra-input': 0.625,
  'gpt-5.6-terra-output': 3.75,
  'gpt-5.6-sol-input': 1.25,
  'gpt-5.6-sol-output': 7.5,
}

export function usd(value: unknown): number {
  if (
    (typeof value !== 'string' && typeof value !== 'number') ||
    !String(value).trim() ||
    !Number.isFinite(Number(value)) ||
    Number(value) < 0
  )
    throw Error('Missing or invalid USD price')
  return Number(value)
}

export function textCost(rates: Record<string, number>, model: string, input: number, output: number) {
  return (input * usd(rates[model + '-input']) + output * usd(rates[model + '-output'])) / 1e6
}

export type Catalog = {
  currency: string
  checkedAt: string
  groups: { specs: { id: string; beatapiUsd: number }[] }[]
}

export function rateTable(catalog: Catalog) {
  if (catalog.currency !== 'USD') throw Error('Expected a USD catalog')
  return Object.fromEntries(catalog.groups.flatMap((g) => g.specs.map((s) => [s.id, s.beatapiUsd])))
}
