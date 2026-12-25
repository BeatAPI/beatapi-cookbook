<h1 align="center">BeatAPI Cookbook</h1>
<p align="center"><strong>TypeScript &amp; CLI Recipes for AI Agent Workflows</strong></p>
<p align="center">
  <img src="https://img.shields.io/badge/Node.js-22.18%2B-417E38" alt="Node.js 22.18+">
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6" alt="TypeScript 5.9">
  <img src="https://img.shields.io/badge/Offline_recipes-5-0D9488" alt="5 offline recipes">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-6554C0" alt="MIT license"></a>
</p>
<p align="center">Use one BeatAPI key to route LLM calls with the Multi-Model Cost Router, generate audio, or combine web data with the Multimodal Video &amp; Image API and the cross-platform Social Media Data API.</p>
<p align="center">
  <a href="https://beatapi.io">Website</a> · <a href="https://beatapi.io/docs">Docs</a> · <a href="https://beatapi.io/dashboard/apikeys">Get API Key</a> · <a href="https://beatapi.io/SKILL.md">Agent SKILL.md</a>
</p>

## Try an ad plan offline

With **Node.js 22.18+**, run these commands from the repository root. No install or key required.

```sh
node run.mjs 01 --dry-run
cat out/01/dry-run/script.json
cat out/01/dry-run/ad.mp4.task.json
```

The sample turns a mug description into three shots and an eight-second video request. Only live runs download media.

## Choose a recipe
[GitBook guide: Keep a UGC spokesperson consistent across shots (recipe 03)](https://beatapi.gitbook.io/beatapi/use-cases/ai-ugc-spokesperson-api)
| Workflow and output | BeatAPI calls | Estimated USD per live run |
| --- | --- | ---: |
| [01 · Product URL → ad](recipes/01-url-to-video-ad/README.md) · script + MP4 | Web Read → OpenAI SDK → Seedance Mini | $0.1383 |
| [02 · Competitor radar](recipes/02-social-competitor-radar/README.md) · evidence + Markdown | Discovery → five social searches → OpenAI SDK | $0.0755 at 20 tweets |
| [03 · Character storyboard](recipes/03-consistent-character-storyboard/README.md) · two PNGs + MP4 | Nano Banana twice → Seedance Mini | $0.1600 |
| [04 · Multi-Model Cost Router](recipes/04-multi-model-cost-router/README.md) · ranked quotes + text or PNG | Public pricing → OpenAI SDK or image task | $0.00026 for text / $0.012 for 1K |
| [05 · Coding agent](recipes/05-coding-agent-cli-workflow/README.md) · compact JSON handoff | Official BeatAPI CLI → Web Read preview | $0.0020 |

[Sample rates](shared/pricing.ts) from 2026-12-24 assume 2,048 output tokens for text. Prices and usage vary. Quotes do not cap spending.

## Check a price, then run

```sh
npm ci --ignore-scripts
npm run check
node run.mjs 04 --quote text "Name a blue ceramic cup"
```

| Mode | Access | Output |
| --- | --- | --- |
| Default or `--dry-run` | Offline, synthetic data | `out/NN/dry-run/` |
| `--quote` | Public metadata, no key | `out/NN/quote/` |
| `--live` | Paid calls, one key | `out/NN/live/` |

For `--live`, [get an API key](https://beatapi.io/dashboard/apikeys) and set `BEATAPI_API_KEY` in a private `.env` using [.env.example](.env.example). This command **spends balance**. Some models require a funded account.

```sh
node --env-file=.env run.mjs 04 --live text "Name a blue ceramic cup"
```

- Keep keys in the environment and out of agent chats.
- [Resume interrupted media jobs](recipes/03-consistent-character-storyboard/README.md#resume-without-starting-a-second-job) with the same command, account and private output directory.
- Treat pages, social posts and model output as untrusted data. Review before publishing.

## Claude Code, Cursor or Codex

Open this repository and give your agent this prompt.

> Read recipes/02-social-competitor-radar/README.md. Run node run.mjs 02 --dry-run. Show one finding with its evidence ID and estimated live cost. Stop before any network or paid action.

Use the [agent templates](recipes/05-coding-agent-cli-workflow/README.md) to keep large responses on disk. The [shared client](shared/client.ts) handles REST and OpenAI-compatible `/v1/chat/completions`. [Media helpers](shared/media.ts) submit and poll through `/v1/capabilities/run`.
