import { context, https } from '../../shared/client.ts'
import { render, video, videoTier } from '../../shared/media.ts'

const ctx = context('03', ['https://example.com/front.png', 'https://example.com/side.png'])
const images = ctx.args.map(https)
if (images[0] === images[1]) throw Error('Supply two different views of the same character')
const model = 'nano-banana'
const frame = await ctx.inspect('model:' + model, model + '-1k')
const execute = ctx.estimate({
  opening: frame,
  closing: frame,
  animation: await ctx.inspect('model:' + video.model, videoTier),
})
if (execute) {
  const style =
    'Match the reference character, facial markings, proportions and clothing exactly. Ink illustration, sunrise on a pier.'
  const settings = { model, resolution: '1K', aspect_ratio: '16:9', output_format: 'png' }
  const first = await render(ctx, 'open.png', {
    ...settings,
    images,
    prompt: style + ' Wide shot. They unfold a paper boat.',
  })
  const last = await render(ctx, 'close.png', {
    ...settings,
    images: [...images, first],
    prompt: style + ' Same location as image 3. They watch the boat drift away.',
  })
  await render(ctx, 'story.mp4', {
    ...video,
    images: [first, last],
    prompt:
      style + ' Silent continuous shot. They place the paper boat in the water. Track it drifting away.',
  })
}
