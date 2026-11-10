# flow-check — one shared browser verify per wave

**Rule: one run per wave, by `impl-verify`. Workers never run this against an
app dev server.** Full reasoning: `docs/core/ops/BROWSER_TESTING.md` §5ب.
Workers still use the proof ladder (§1) per card; this tool is only for the
end-of-phase comprehensive click-flow.

## 1. sha gate — prove the server is on the wave's commits first

```bash
node scripts/ops/flow-check.mjs --gate-only --port 3010 --expect <sha1>[,<sha2>...]
```

Finds the process listening on `--port` (`ss -ltnpH`), follows child
processes until one has a `.git`-containing cwd, and checks every `--expect`
sha with `git merge-base --is-ancestor <sha> HEAD`. Prints
`{pid, cwd, head, dirty, missing}`. Exit 0 if every sha is an ancestor of
HEAD; **exit 3** with a `missing:[...]` list otherwise — restart the server
on the right commit before trusting any flow run against it.

`--gate-only` runs the gate alone. Omit it and add `--flows` to gate, then
run flows in the same process (gate failure skips flows, still exit 3).

## 2. flows — `--flows <file.json>`

```json
{
  "flows": [
    {
      "name": "login-with-stored-state",
      "steps": [
        { "storageState": { "load": "state/owner.json" } },
        { "goto": "http://localhost:3010/dashboard" },
        { "expectText": "Welcome back" },
        { "click": "text=Settings" },
        { "expectUrl": "/settings$" },
        { "expectNoConsoleErrors": true }
      ]
    }
  ]
}
```

Each step is a single-key object. Step types:

| step | value | notes |
|---|---|---|
| `goto` | url | relative urls need `--base-url` |
| `fill` | `[selector, value]` | |
| `click` | `selector` or `"text=..."` | Playwright selector engines handle both |
| `expectText` | substring | checked against `document.body.innerText` |
| `expectUrl` | regex string | matched with `page.waitForURL` |
| `expectNoConsoleErrors` | `true` | fails if any `console.error`/page error fired so far |
| `screenshot` | path (relative to the flows file) | **cap 2 per run**, `deviceScaleFactor: 0.5`, 3rd is refused |
| `storageState` | `{"save": path}` or `{"load": path}` | `load` as **step 1** of a flow applies at context creation (login once per wave, reuse); `save` works anywhere |
| `offline` | `true` or `false` | simulates network offline/online via `context.setOffline(bool)`; also updates `navigator.onLine` and fires the `online`/`offline` window events |
| `waitForText` | substring or `{"text": "...", "timeout": ms}` | like `expectText` but accepts a per-step timeout; use the object form when a step needs longer than the default 15 s (e.g. waiting for a service-worker queue drain) |

One browser launch for the whole run, one context per flow, 15s default
step timeout. `--base-url` prefixes any `goto` value that isn't already
`http(s)://`.

```bash
node scripts/ops/flow-check.mjs --port 3010 --expect <sha> --flows wave.json --base-url http://localhost:3010
```

## 3. output

One line per step: `✓|✗ flow/step — value[ — error]`, ≤80 chars. Then one
JSON line: `{gate, flows:[{name, ok, failed_step, error}], screenshots:[...]}`.
Exit 0 all ok · 1 a flow failed · 2 bad invocation · 3 gate failed.

## 4. playwright is not a root dependency

`playwright` is resolved at runtime from whichever workspace package already
depends on it (`packages/core/scraper`, `services/kalapix-worker`) — nothing
is added to any app's `package.json`. If neither resolves `playwright`, the
tool errors out; that is the manager's call to fix (add a devDependency, or
not), not this script's.

If the chromium **revision** pinned by the resolved `playwright-core` isn't
the one cached under `~/.cache/ms-playwright`, the tool falls back to the
newest `chromium-*` build that IS on disk rather than failing — close enough
for headless flow/smoke checks. Run `npx playwright install chromium` to get
an exact match if that fallback ever misbehaves.

## 5. fixtures

`fixtures/flow-check/site/` is a 2-page static fixture (`index.html` with a
form, `page2.html` with a deliberate `console.error`) used only to test this
tool itself — never point it at a real app. `fixtures/flow-check/passing.json`
and `failing-console-error.json` are the matching flow files.
