import { context } from '../../shared/client.ts'
import { render } from '../../shared/media.ts'
import { route } from './route.ts'

const ctx = context('04', ['text', 'Name a blue ceramic cup'])
const [kind, prompt] = ctx.args
const plan = route(kind, prompt, await ctx.rates())
const { model, usd } = plan.selected
ctx.save('route.json', plan)
if (ctx.estimate({ [model]: usd })) {
  if (kind === 'text') {
    const answer = await ctx.chat('Give a concise answer.', prompt, 'Harbor Blue', model)
    ctx.save('answer.txt', answer + '\n')
  } else {
    await render(ctx, 'image.png', {
      model,
      prompt,
      resolution: plan.assumptions.resolution,
      output_format: 'png',
    })
  }
}
