# 02 · Cross-platform competitor radar

Which opening shot is worth testing next? Give the script a short brand or product query. It searches public mentions, including third-party posts. Check authorship before attributing a finding to the brand.

```sh
# From the repo root after setup
node run.mjs 02 --dry-run
node run.mjs 02 --quote "Cobalt Cup"
# Paid, requires BEATAPI_API_KEY
node run.mjs 02 --live "Cobalt Cup"
```

The script searches for each operation via `POST /v1/capabilities/search`, matches an exact read-only reference and checks `/v1/capabilities/inspect` before spending. It stops if discovery changes.

| Source | Reference | Query input | Sample billing |
| --- | --- | --- | --- |
| X | `data:twitter.search` | query | $0.00045/tweet, $0.0005 minimum |
| TikTok | `data:tiktok.app.v3.fetch_video_search_result` | keyword | $0.003/request |
| YouTube | `data:youtube.web.search_video` | search_query | $0.003/request |
| Xiaohongshu 小红书 | `data:xiaohongshu.app_v2.search_notes` | keyword | $0.03/request |
| Douyin 抖音 | `data:douyin.search.fetch_video_search_v4` | keyword | $0.03/request |

Budget example with 20 tweets and 8,000 input + 2,048 output tokens is $0.075456. Preview limits reduce model context. X can bill for more tweets than the four displayed. Some sources expose only partial schemas. Missing preview items appear as zero coverage. If all are missing, the script skips analysis.

Inspect `out/02/dry-run/report.md` and match each ID to `evidence.json`. Example from synthetic data follows.

> **X · P1**
> A handle that fits winter gloves · 210 likes
> **Hypothesis** A glove makes the size visible.
> **Test** Compare glove and box photos by like rate after 24h.

Live files go under `out/02/live/`. The model sees at most four excerpts per source, 950 characters each. Review metrics against the evidence before drawing conclusions. Re-running live repeats the searches. For another language or brand, use `--out out/brand-b`. See [setup](../../README.md).
