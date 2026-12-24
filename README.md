# BeatAPI Cookbook

Turn a product page into an eight-second ad, or compare the hooks competitors use across five social platforms. Each recipe writes files you can inspect before you spend anything.

From the repository root with **Node.js 22.18+**, try the full ad plan offline. No installation or key needed.

```sh
node run.mjs 01 --dry-run
cat out/01/dry-run/script.json
cat out/01/dry-run/ad.mp4.task.json
```

You should see three shots and the exact video input built from them. Dry runs write synthetic data and task plans. Only live runs download media.

## Choose a recipe

| Workflow and output | BeatAPI calls | Example USD per live run | Entry points |
| --- | --- | ---: | --- |
| [01 · Product URL → ad](recipes/01-url-to-video-ad/README.md) · script + MP4 | Web Read → OpenAI SDK → Seedance Mini | ~$0.1383 | TypeScript / Python launcher / CLI |
| [02 · Competitor radar](recipes/02-social-competitor-radar/README.md) · evidence + Markdown | Search + Inspect → five read-only searches → OpenAI SDK | ~$0.0755 at 20 tweets | TypeScript / Python launcher / CLI |
| [03 · Character storyboard](recipes/03-consistent-character-storyboard/README.md) · two PNGs + MP4 | Nano Banana twice → Seedance Mini | ~$0.1600 | TypeScript / Python launcher / CLI |
| [04 · Cost router](recipes/04-multi-model-cost-router/README.md) · ranked quotes + text or PNG | Public pricing → OpenAI SDK or image task | ~$0.00026 for sample text / $0.012 for 1K | TypeScript / Python launcher / CLI |
| [05 · Coding agent](recipes/05-coding-agent-cli-workflow/README.md) · compact JSON handoff | Official BeatAPI CLI → Web Read preview | ~$0.0020 | TypeScript / Python launcher / BeatAPI CLI |

Sample USD rates from public pricing and Inspect on 2026-12-24. Text estimates allocate 2,048 output tokens and a recipe-specific input allowance. Actual tokens, result counts and prices vary. Estimates are planning figures. They do **not** enforce a spending limit.

## From preview to execution

```sh
npm ci --ignore-scripts
node run.mjs 04 --quote image "Detailed blue ceramic cup"
python3 run.py 04 --dry-run image "Detailed blue ceramic cup"
npm run check
```

| Mode | Network | Credentials | Files |
| --- | --- | --- | --- |
| Default or `--dry-run` | None | None | Offline example in `out/NN/dry-run/` |
| `--quote` | Public metadata only | None | Current estimate in `out/NN/quote/` |
| `--live` | Paid calls | One `BEATAPI_API_KEY` | Results in `out/NN/live/` |

Supply the key through your shell's secret manager or an ignored local `.env` based on [.env.example](.env.example). Never paste it into an agent conversation. Node can load that file explicitly. The next command **spends balance**.

```sh
node --env-file=.env run.mjs 04 --live text "Name a blue ceramic cup"
```

Use `node recipes/04-multi-model-cost-router/run.ts` directly or the numbered CLI above. The optional Python 3 launcher forwards the same arguments to Node and propagates its exit code. It uses the shell environment. Some models require a funded account.

- Run one process per output directory. For a new job use a fresh path such as `--out out/launch-2`. Keep outputs private. They can contain source text, inputs, signed asset URLs and task IDs.
- For interrupted media generation, repeat the same command with the same account, inputs and output directory. The journal reuses the key for an unconfirmed start and polls a known task ID. It stops on terminal errors or after 90 polls. Check account history before starting over. Repeating synchronous reads or chat can incur new charges.
- Treat pages, social posts and model output as untrusted data. Use public URLs and authorized assets. Review generated claims and media before publishing.

## Claude Code, Cursor or Codex

Open this repository and paste the following instruction.

> Read README.md and recipes/02-social-competitor-radar/README.md. Run node run.mjs 02 --dry-run. Show one finding with its evidence ID and the estimated live cost. Stop before any network or paid action.

For file-based CLI usage, see [agent instructions and templates](recipes/05-coding-agent-cli-workflow/README.md). The [official skill](https://beatapi.io/SKILL.md) covers discovery and [BeatAPI docs](https://beatapi.io/docs) cover request contracts.

## Change a recipe

[Shared client](shared/client.ts) handles modes, REST and the OpenAI-compatible `/v1/chat/completions` endpoint. [Media helpers](shared/media.ts) submit and poll through `/v1/capabilities/run`. [Pricing](shared/pricing.ts) holds the offline sample. Edit a recipe, run `npm run check`, then use `--quote` to detect catalog changes without submitting work. Tests intercept fetch in the SDK and CLI child processes.

[MIT license](LICENSE)
