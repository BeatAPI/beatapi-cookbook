# 03 · Two character views → storyboard → video

Start with two different public HTTPS images you have permission to use, such as front and side views of one illustrated character. Keep the URLs valid throughout the run. Follow [setup](../../README.md), then run from the root.

```sh
node run.mjs 03 --dry-run
node run.mjs 03 --quote https://example.com/front.png https://example.com/side.png
# Paid. Export BEATAPI_API_KEY, FRONT_URL and SIDE_URL first.
node run.mjs 03 --live "$FRONT_URL" "$SIDE_URL"
```

| Stage | Image inputs | Live file | Sample USD |
| --- | --- | --- | ---: |
| Establish the character on a pier | Both source views | open.png | 0.012 |
| Show the boat drifting away | Both sources + hosted opening frame | close.png | 0.012 |
| Animate the transition | Opening and closing frames in order | story.mp4 | 0.136 |

The first two jobs request Nano Banana 1K PNGs. The third sends the two frames as `images` to Seedance Mini for eight seconds at 480p. Change the shared style and action prompts in [run.ts](run.ts) for another scene. Inspect markings and clothing at both endpoints. References guide consistency without guaranteeing it.

If you want to try [Nano Banana 3](https://beatapi.io/nano-banana-3-api) for the two frames, inspect its reference image limits and 1K price before changing the model.

The offline `out/03/dry-run/story.mp4.task.json` shows `images` ordered as `open.png`, then `close.png`. Live files land in `out/03/live/` alongside one journal per task.

## Resume without starting a second job

Run one process per private output directory. Keep the same account and directory when resuming. Repeating synchronous reads or chat can incur new charges. Each stage records a different `idempotency_key` before submission. If a response is lost, repeat the exact command promptly. Unconfirmed submissions older than 23 hours stop for manual reconciliation. Once the journal contains an ID, the recipe sends only status requests for that job. It honors `poll_after_seconds`, stops at 90 polls and rejects failed tasks. Never discard the journal to recover from a timeout. Use a fresh `--out` only when you intend to pay for another run.
