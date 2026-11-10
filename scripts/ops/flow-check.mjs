#!/usr/bin/env node
// flow-check.mjs — one shared browser verify per wave, with a sha gate.
//
// Why (measured, SMO): seven separate browser-verify runs cost 2.84M of 8.31M
// verify-phase tokens; cards got re-verified in separate panels and one manager
// verify ran against a panel that did NOT yet contain the wave's commits ("not
// measured" — it proved nothing). This tool turns that into: write the flow
// once as data, prove the server is on the right commits with a cheap git
// check, then run every flow for the wave in ONE Bash call.
//
// Usage, flow schema and examples: scripts/ops/flow-check.md
//
//   node scripts/ops/flow-check.mjs --gate-only --port 3010 --expect <sha>[,<sha>...]
//   node scripts/ops/flow-check.mjs --port 3010 --expect <sha> --flows fixtures.json
//   node scripts/ops/flow-check.mjs --flows fixtures.json --base-url http://localhost:8099
//
// Exit codes: 0 = all ok · 1 = a flow failed · 2 = bad invocation · 3 = gate failed.
//
// Worker rule (impl-worker-contract / BROWSER_TESTING.md §5ب): this tool runs
// ONCE per wave, driven by impl-verify. Workers do not run it against an app
// dev server — the acceptance test for *this* card uses only a throwaway
// static server, never an app.

import { createRequire } from 'node:module';
import { readFileSync, existsSync, mkdirSync, readlinkSync, readdirSync } from 'node:fs';
import { dirname, join, resolve as resolvePath, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolvePath(__dirname, '..', '..');
const SCREENSHOT_CAP = 2;
const STEP_TIMEOUT_MS = 15000;
const MAX_LINE = 80;

function usage(code) {
  const text = readFileSync(fileURLToPath(import.meta.url), 'utf8');
  const header = text.split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n');
  process.stdout.write(header + '\n');
  process.exit(code);
}

function parseArgs(argv) {
  const out = { expect: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    switch (a) {
      case '--port':
        out.port = Number(argv[++i]);
        break;
      case '--expect':
        out.expect = String(argv[++i]).split(',').map((s) => s.trim()).filter(Boolean);
        break;
      case '--gate-only':
        out.gateOnly = true;
        break;
      case '--flows':
        out.flows = argv[++i];
        break;
      case '--base-url':
        out.baseUrl = argv[++i];
        break;
      case '-h':
      case '--help':
        out.help = true;
        break;
      default:
        throw new Error(`unknown argument: ${a}`);
    }
  }
  return out;
}

function truncate(line, max = MAX_LINE) {
  const s = String(line);
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

// ---------------------------------------------------------------------------
// sha gate
// ---------------------------------------------------------------------------

function findListenerPid(port) {
  let out;
  try {
    out = execFileSync('ss', ['-ltnpH', `sport = :${port}`], { encoding: 'utf8' });
  } catch (e) {
    throw new Error(`ss failed: ${e.message}`);
  }
  const line = out.trim().split('\n').find(Boolean);
  if (!line) throw new Error(`nothing listening on port ${port}`);
  const m = line.match(/pid=(\d+)/);
  if (!m) throw new Error(`could not parse pid from ss output: ${truncate(line, 120)}`);
  return Number(m[1]);
}

function psChildren(pid) {
  try {
    const out = execFileSync('ps', ['--ppid', String(pid), '-o', 'pid=', '--no-headers'], { encoding: 'utf8' });
    return out.trim().split('\n').map((s) => s.trim()).filter(Boolean).map(Number);
  } catch {
    return [];
  }
}

// ss sometimes hands back the pid of a wrapper (pnpm/npm/sh) rather than the
// node process actually holding the git working tree. Follow the child chain
// until a cwd with a `.git` entry turns up, or until children run out.
function resolveServerCwd(startPid) {
  let pid = startPid;
  const visited = new Set();
  let lastCwd = null;
  for (let i = 0; i < 12; i++) {
    if (visited.has(pid)) break;
    visited.add(pid);
    let cwd = null;
    try {
      cwd = readlinkSync(`/proc/${pid}/cwd`);
    } catch {
      /* process may already be gone or unreadable */
    }
    if (cwd) {
      lastCwd = cwd;
      if (existsSync(join(cwd, '.git'))) return { pid, cwd };
    }
    const children = psChildren(pid);
    if (children.length === 0) break;
    pid = children[0];
  }
  if (lastCwd) return { pid, cwd: lastCwd };
  throw new Error(`could not read /proc/<pid>/cwd for pid ${startPid} or any child`);
}

function gitHead(cwd) {
  return execFileSync('git', ['-C', cwd, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
}

function gitDirty(cwd) {
  const out = execFileSync('git', ['-C', cwd, 'status', '--porcelain'], { encoding: 'utf8' });
  return out.trim().length > 0;
}

function gitIsAncestor(cwd, sha) {
  try {
    execFileSync('git', ['-C', cwd, 'merge-base', '--is-ancestor', sha, 'HEAD'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function runGate({ port, expect }) {
  const listenerPid = findListenerPid(port);
  const { pid, cwd } = resolveServerCwd(listenerPid);
  const head = gitHead(cwd);
  const dirty = gitDirty(cwd);
  const missing = expect.filter((sha) => !gitIsAncestor(cwd, sha));
  return { pid, cwd, head, dirty, missing };
}

// ---------------------------------------------------------------------------
// flows (playwright)
// ---------------------------------------------------------------------------

// playwright is not a root dependency on purpose (card forbids adding one to
// any app package.json). It IS a devDependency of a couple of workspace
// packages and its browsers are already installed — resolve it from there
// instead of require()-ing it relative to this file.
const PLAYWRIGHT_HOSTS = ['packages/core/scraper/package.json', 'services/kalapix-worker/package.json'];

function loadPlaywright() {
  for (const rel of PLAYWRIGHT_HOSTS) {
    const pkgJsonPath = resolvePath(REPO_ROOT, rel);
    if (!existsSync(pkgJsonPath)) continue;
    try {
      const req = createRequire(pkgJsonPath);
      return req('playwright');
    } catch {
      /* try next host */
    }
  }
  throw new Error(
    `playwright not resolvable from ${PLAYWRIGHT_HOSTS.join(' or ')} — see card step 1 (do not add a dependency)`
  );
}

// The pnpm-pinned playwright version and whatever chromium happens to be
// cached under ~/.cache/ms-playwright drift apart easily (measured here: the
// workspace pins playwright-core 1.49.0, which wants revision 1148, but only
// revision 1243 was actually cached). Rather than fail outright, fall back to
// whatever chromium build IS on disk — same CDP protocol, close enough for
// headless smoke/flow checks — instead of forcing a network install.
function findFallbackChromiumExecutable() {
  const base = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), '.cache', 'ms-playwright');
  if (!existsSync(base)) return null;
  let entries;
  try {
    entries = readdirSync(base).filter((d) => d.startsWith('chromium-'));
  } catch {
    return null;
  }
  entries.sort((a, b) => (Number(b.split('-')[1]) || 0) - (Number(a.split('-')[1]) || 0));
  for (const dir of entries) {
    for (const rel of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
      const candidate = join(base, dir, rel);
      if (existsSync(candidate)) return candidate;
    }
  }
  return null;
}

async function launchChromium(chromium) {
  try {
    return await chromium.launch({ headless: true });
  } catch (e) {
    const fallback = findFallbackChromiumExecutable();
    if (!fallback) throw e;
    return chromium.launch({ headless: true, executablePath: fallback });
  }
}

function stepType(step) {
  const keys = Object.keys(step);
  if (keys.length !== 1) throw new Error(`step must have exactly one key, got: ${keys.join(',')}`);
  return keys[0];
}

function stepLabel(flowName, step) {
  const type = stepType(step);
  const val = step[type];
  const valStr = typeof val === 'string' ? val : JSON.stringify(val);
  return `${flowName}/${type} — ${valStr}`;
}

function resolveUrl(val, baseUrl) {
  if (/^https?:\/\//.test(val)) return val;
  if (!baseUrl) throw new Error(`goto "${val}" is relative but no --base-url was given`);
  return baseUrl.replace(/\/$/, '') + '/' + val.replace(/^\//, '');
}

async function runStep(page, step, ctx) {
  const type = stepType(step);
  const val = step[type];
  switch (type) {
    case 'goto':
      await page.goto(resolveUrl(val, ctx.baseUrl), { waitUntil: 'load', timeout: STEP_TIMEOUT_MS });
      return;
    case 'fill': {
      const [selector, value] = val;
      await page.fill(selector, value, { timeout: STEP_TIMEOUT_MS });
      return;
    }
    case 'click':
      // Playwright's own selector engines accept a bare CSS selector or a
      // "text=..." engine prefix in the same string, so selector|text is the
      // same code path.
      await page.click(val, { timeout: STEP_TIMEOUT_MS });
      return;
    case 'expectText':
      await page.waitForFunction(
        (text) => !!document.body && document.body.innerText.includes(text),
        val,
        { timeout: STEP_TIMEOUT_MS }
      );
      return;
    case 'expectUrl':
      await page.waitForURL(new RegExp(val), { timeout: STEP_TIMEOUT_MS });
      return;
    case 'expectNoConsoleErrors':
      if (ctx.consoleErrors.length > 0) {
        throw new Error(`console errors: ${ctx.consoleErrors.slice(0, 2).join(' | ')}`);
      }
      return;
    case 'screenshot': {
      ctx.takeScreenshot();
      const outPath = isAbsolute(val) ? val : resolvePath(ctx.fixturesDir, val);
      mkdirSync(dirname(outPath), { recursive: true });
      await page.screenshot({ path: outPath });
      ctx.screenshots.push(outPath);
      return;
    }
    case 'storageState': {
      if (val.save) {
        const outPath = isAbsolute(val.save) ? val.save : resolvePath(ctx.fixturesDir, val.save);
        mkdirSync(dirname(outPath), { recursive: true });
        await page.context().storageState({ path: outPath });
      } else if (val.load) {
        // applied at context-creation time (see runFlows) — just confirm it exists.
        const loadPath = isAbsolute(val.load) ? val.load : resolvePath(ctx.fixturesDir, val.load);
        if (!existsSync(loadPath)) throw new Error(`storageState file not found: ${loadPath}`);
      } else {
        throw new Error('storageState step needs "save" or "load"');
      }
      return;
    }
    case 'offline':
      // Simulates network offline/online via Playwright's context-level emulation.
      // Also updates `navigator.onLine` and fires the window `online`/`offline` events,
      // so app code that reads `navigator.onLine` or listens to those events reacts correctly.
      await page.context().setOffline(!!val);
      return;
    case 'waitForText': {
      // Like `expectText` but accepts a per-step timeout override.
      // Value is either a plain string (uses default STEP_TIMEOUT_MS) or
      // an object { "text": "...", "timeout": <ms> } for flows that need a longer wait
      // (e.g. a service-worker queue drain that fires a toast after a 3-second poll tick).
      const text = typeof val === 'string' ? val : val.text;
      const timeout = typeof val === 'object' && val.timeout ? val.timeout : STEP_TIMEOUT_MS;
      if (!text) throw new Error('waitForText: "text" is required');
      await page.waitForFunction(
        (t) => !!document.body && document.body.innerText.includes(t),
        text,
        { timeout }
      );
      return;
    }
    default:
      throw new Error(`unknown step type: ${type}`);
  }
}

async function runFlows(flowsFile, { baseUrl }) {
  const flowsPath = resolvePath(process.cwd(), flowsFile);
  const spec = JSON.parse(readFileSync(flowsPath, 'utf8'));
  const flowList = Array.isArray(spec) ? spec : spec.flows;
  if (!Array.isArray(flowList) || flowList.length === 0) {
    throw new Error(`${flowsFile} has no flows`);
  }
  const fixturesDir = dirname(flowsPath);
  const { chromium } = loadPlaywright();
  const browser = await launchChromium(chromium);
  const results = [];
  const screenshots = [];
  // Half-resolution screenshots: cheaper to store/view, same contract as the
  // computer-use tool's "always scale 0.5" rule in BROWSER_TESTING.md §2.4.
  const DEVICE_SCALE = 0.5;
  let screenshotCount = 0;
  const takeScreenshot = () => {
    if (screenshotCount >= SCREENSHOT_CAP) {
      throw new Error(`screenshot cap (${SCREENSHOT_CAP} per run) exceeded — refusing`);
    }
    screenshotCount++;
  };

  try {
    for (const flow of flowList) {
      const steps = flow.steps || [];
      let storageStatePath;
      const first = steps[0];
      if (first && stepType(first) === 'storageState' && first.storageState.load) {
        const p = first.storageState.load;
        storageStatePath = isAbsolute(p) ? p : resolvePath(fixturesDir, p);
      }
      const context = await browser.newContext({
        deviceScaleFactor: DEVICE_SCALE,
        ...(storageStatePath ? { storageState: storageStatePath } : {}),
      });
      context.setDefaultTimeout(STEP_TIMEOUT_MS);
      const page = await context.newPage();
      const consoleErrors = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => consoleErrors.push(String(err)));

      let ok = true;
      let failedStep = null;
      let error = null;
      const stepCtx = { baseUrl, fixturesDir, consoleErrors, takeScreenshot, screenshots };

      for (const step of steps) {
        const label = stepLabel(flow.name, step);
        try {
          await runStep(page, step, stepCtx);
          console.log(truncate(`✓ ${label}`));
        } catch (e) {
          ok = false;
          failedStep = stepType(step);
          error = (e && e.message) || String(e);
          console.log(truncate(`✗ ${label} — ${error}`));
          break;
        }
      }

      await context.close();
      results.push({ name: flow.name, ok, failed_step: failedStep, error });
    }
  } finally {
    await browser.close();
  }

  return { results, screenshots };
}

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------

async function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    process.exit(2);
  }

  if (args.help) usage(0);
  if (!args.port && !args.flows) {
    console.error('need --gate-only/--port+--expect, and/or --flows — see --help');
    process.exit(2);
  }

  let gate = null;
  if (args.port) {
    if (!args.expect.length) {
      console.error('--port requires --expect <sha>[,<sha>...]');
      process.exit(2);
    }
    try {
      gate = runGate(args);
    } catch (e) {
      console.log(truncate(`✗ gate — ${e.message}`));
      console.log(JSON.stringify({ gate: null, flows: [], screenshots: [] }));
      process.exit(3);
    }
    if (gate.missing.length > 0) {
      console.log(truncate(`✗ gate — missing ${gate.missing.join(',')} in ${gate.cwd}`));
      console.error("server is not on the wave's commits — restart it on main before verifying");
      console.log(JSON.stringify({ gate, flows: [], screenshots: [] }));
      process.exit(3);
    }
    console.log(truncate(`✓ gate — ${gate.cwd} @ ${gate.head.slice(0, 12)}${gate.dirty ? ' (dirty)' : ''}`));
  }

  if (args.gateOnly || !args.flows) {
    console.log(JSON.stringify({ gate, flows: [], screenshots: [] }));
    process.exit(0);
  }

  let flowRun;
  try {
    flowRun = await runFlows(args.flows, { baseUrl: args.baseUrl });
  } catch (e) {
    console.error(`flow run failed to start: ${e.message}`);
    console.log(JSON.stringify({ gate, flows: [], screenshots: [] }));
    process.exit(2);
  }

  const summary = {
    gate,
    flows: flowRun.results.map(({ name, ok, failed_step, error }) => ({ name, ok, failed_step, error })),
    screenshots: flowRun.screenshots,
  };
  console.log(JSON.stringify(summary));
  process.exit(flowRun.results.every((r) => r.ok) ? 0 : 1);
}

main();
