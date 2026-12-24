# 05 · Keep large results out of the agent conversation

Read one page with the official CLI. Pass a file path and a short excerpt to Claude Code, Cursor or Codex. Start from the repo root after [setup](../../README.md).

```sh
node run.mjs 05 --dry-run
node run.mjs 05 --quote https://example.com
# Paid. Export BEATAPI_API_KEY first.
node run.mjs 05 --live https://example.com
```

The live workflow uses the locally installed BeatAPI CLI 0.4.0 to search, inspect and read. The sample estimate is $0.002 for one page. To see the underlying calls in a POSIX shell, use a fresh directory. The final command spends balance independently of the workflow above.

```sh
work=$(mktemp -d)
npx --no-install beatapi capabilities search --query "web read" --limit 5 --output "$work/search.json" >/dev/null
npx --no-install beatapi capabilities inspect data:web.read --output "$work/inspect.json" >/dev/null
printf '%s\n' '{"urls":["https://example.com"],"format":"text","max_chars":2000}' > "$work/input.json"
# Paid. Review the schema and price before proceeding.
npx --no-install beatapi capabilities run data:web.read --file "$work/input.json" --view preview --max-items 1 --output "$work/result.json" >/dev/null
```

`--file` takes just the input object. `--output` requires a new file and the CLI also prints JSON to stdout. The recipe suppresses duplicate stdout and replaces each file only after that command succeeds. It uses the canonical docs link in `inspect.json` and limits the excerpt to 400 characters. The sample below matches `out/05/dry-run/handoff.json`.

```json
{"search":"search.json","inspect":"inspect.json","result":"result.json","untrustedExcerpt":"{\"title\":\"Example Domain\",\"content\":\"Synthetic page.\"}"}
```

Copy [AGENTS.md](AGENTS.md) into your project. For Claude Code, put [CLAUDE.md](CLAUDE.md) beside it to import the same instructions. In Cursor, attach the instructions and this README as context. Consult the [official skill](https://beatapi.io/SKILL.md) for the search → inspect → run sequence and the [API docs](https://beatapi.io/docs) for contracts.
