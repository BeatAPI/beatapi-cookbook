# 04 · Route a job by current price

Run from the root after [setup](../../README.md). Every quote and live run begins with public `GET https://api.beatapi.io/v1/pricing`. Offline mode uses a small [snapshot](../../shared/pricing.ts).

```sh
node run.mjs 04 --dry-run text "Name a blue ceramic cup"
python3 run.py 04 --quote image "Detailed blue ceramic cup"
# Paid. Export BEATAPI_API_KEY first.
node run.mjs 04 --live text "Compare two packaging options for a ceramic cup"
node run.mjs 04 --live image "Detailed blue ceramic cup" --out out/cup
```

The [routing policy](route.ts) classifies prompts over 500 characters or containing signals such as “compare”, “detailed” or “分析” as complex. This heuristic chooses a pool. Customize it using your own quality evaluations.

| Task | Simple candidates | Complex candidates |
| --- | --- | --- |
| Text | GPT-6 Luna, GPT-5.6 Luna | GPT-5.6 Terra, GPT-5.6 Sol |
| Image | Nano Banana, Nano Banana 2 at 1K | Nano Banana 2, Nano Banana Pro at 2K |

Rank text by `(estimated input tokens × input USD/M + 2048 × output USD/M) / 1000000`. Input allowance is 100 plus one token per three UTF-8 bytes, rounded up. Images use the matching per-image tier. Missing prices drop a candidate. No priced candidates means no request.

For the sample text, `out/04/dry-run/route.json` selects `{"model":"gpt-6-luna","usd":0.0002587}`. Check both candidates, the assumptions and `estimate.json` before choosing live mode. A live job writes `answer.txt` and `tokens.json` or downloads `image.png`. No automatic paid fallback runs if a model fails.
