import { textCost, usd } from '../../shared/pricing.ts'

export function route(kind: string, prompt: string, rates: Record<string, number>) {
  if (kind !== 'text' && kind !== 'image') throw Error('Choose text or image')
  if (prompt.length > 5000) throw Error('Prompt exceeds 5000 characters')
  const complex =
    prompt.length > 500 || /analy[sz]e|compare|multi.step|detailed|2k|分析|对比|复杂/i.test(prompt)
  const inputTokens = 100 + Math.ceil(Buffer.byteLength(prompt) / 3)
  const resolution = complex ? '2K' : '1K'
  const pool =
    kind === 'image'
      ? complex
        ? ['nano-banana-2', 'nano-banana-pro']
        : ['nano-banana', 'nano-banana-2']
      : complex
        ? ['gpt-5.6-terra', 'gpt-5.6-sol']
        : ['gpt-6-luna', 'gpt-5.6-luna']
  const candidates = pool
    .flatMap((model) => {
      const tier = model + '-' + resolution.toLowerCase()
      if (kind === 'image') return rates[tier] == null ? [] : [{ model, usd: usd(rates[tier]) }]
      if (rates[model + '-input'] == null || rates[model + '-output'] == null) return []
      return [{ model, usd: textCost(rates, model, inputTokens, 2048) }]
    })
    .sort((a, b) => a.usd - b.usd)
  if (!candidates.length) throw Error('No priced candidate in this tier')
  return {
    kind,
    complex,
    candidates,
    selected: candidates[0],
    assumptions: kind === 'image' ? { resolution } : { inputTokens, outputTokens: 2048 },
  }
}
