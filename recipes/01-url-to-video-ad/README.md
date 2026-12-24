# 01 · Product URL → eight-second ad

Use one public HTTPS product page. Run from the repository root after [setup](../../README.md). The first command works offline.

```sh
node run.mjs 01 --dry-run
node run.mjs 01 --quote https://example.com/mug
# Paid. Set PRODUCT_URL to your actual product page and export BEATAPI_API_KEY.
node run.mjs 01 --live "$PRODUCT_URL"
```

1. Get public text prices and inspect `data:web.read` and the exact `seedance-2-mini-480p` tier. One page, 2,000 estimated input tokens, 2,048 output tokens and eight seconds of video total about $0.1383 at sample rates.
2. Read up to 5,000 characters. The OpenAI SDK asks for a hook, one demonstrated feature and a closing product shot. A missing page or invalid three-shot array stops the workflow before rendering.
3. Submit one 16:9 text-to-video task. Poll by ID and download the primary asset without sending credentials to the media host.

Look in `out/01/dry-run/script.json` for the fixture.

```json
["Reveal a cobalt mug", "Slide fingers through its wide handle", "Set it beside a notebook"]
```

The video prompt assigns 0–2, 2–6 and 6–8 seconds. Live output includes `out/01/live/ad.mp4`, `inputs.json`, `script.json`, `ad.mp4.task.json`, `tokens.json` and `estimate.json`. The script is reused on resume. This workflow uses page text, so check product appearance against approved photos. Use [03](../03-consistent-character-storyboard/README.md) for image references.

To adapt this ad for [Muse Video 2](https://beatapi.io/muse-video-2-api) or [Seedance 2.6](https://beatapi.io/seedance-2.6-api), inspect the new model and update both its input and price tier. The example above uses Seedance Mini.
