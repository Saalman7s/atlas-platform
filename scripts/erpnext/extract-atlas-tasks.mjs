#!/usr/bin/env node
// scripts/erpnext/extract-atlas-tasks.mjs
//
// Mechanical extraction of OPEN items from each Atlas app's ROADMAP.md and the
// "open" sections of its docs/<app>/tasks/*/HANDOFF.md files, into one JSON
// array consumed by import-atlas-tasks.mjs (SMO-M60 card 18).
//
// Deterministic, not an LLM call: the fields that matter for idempotent
// import (`app` + `subject`) must be byte-stable across re-runs, and the repo
// has 12 apps with wildly different ROADMAP conventions (tables with inline
// status emoji, bullet lists, bare prose) — a model asked to summarise each
// one would phrase the same bullet differently from one run to the next,
// which breaks the Task-matching key in import-atlas-tasks.mjs and would
// silently duplicate every item on the next extraction. See README for the
// Ollama trial that confirmed the mechanical step works (it does) and why
// this script does not call it for the full run anyway.
//
// Usage: node scripts/erpnext/extract-atlas-tasks.mjs [--out <path>]
//   Writes docs/core/ops/tasks/atlas-tasks.json by default. Prints per-app
//   counts to stderr.

import { readFileSync, existsSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const REPO_ROOT = resolve(__dirname, '../..');
const APPS_TSV = join(REPO_ROOT, 'docs/core/ops/ledger/apps.tsv');
const DEFAULT_OUT = join(REPO_ROOT, 'docs/core/ops/tasks/atlas-tasks.json');

// ---- apps.tsv -------------------------------------------------------------

export function loadApps(tsvPath = APPS_TSV) {
  const text = readFileSync(tsvPath, 'utf8');
  const apps = [];
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trimEnd();
    if (!line || line.startsWith('#')) continue;
    const parts = line.split('\t');
    if (parts.length < 2) continue;
    const [slug, code, label, kind] = parts;
    apps.push({ slug, code, label: label ?? '', kind: (kind ?? 'app').trim() || 'app' });
  }
  return apps;
}

// ---- markdown block parsing ------------------------------------------------

// A "block" is one heading line (##..######, never the file's single top H1
// here — callers split H1 separately for HANDOFF) plus the body text up to
// (not including) the next heading of any level.
// A line directly above a heading saying "kept for history" / "for the
// record" marks everything under that heading as superseded, even when the
// heading text itself carries no done marker — e.g. bazaar phase-17's
// HANDOFF.md pastes BZR-M17's entire old handoff below a line that says
// exactly this, and that pasted copy's own "## Do this first" would
// otherwise read as live, current work.
const HISTORY_MARKER_RE = /kept for history|for the record|برای تاریخ نگه داشته|به‌عنوان تاریخچه/i;

function parseBlocks(text, startLineOffset = 0) {
  const lines = text.split('\n');
  const blocks = [];
  let current = null;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const m = /^(#{1,6})\s+(.*)$/.exec(line);
    if (m) {
      if (current) blocks.push(current);
      const precededByHistoryMarker = i > 0 && HISTORY_MARKER_RE.test(lines[i - 1]);
      current = {
        level: m[1].length,
        heading: m[2].trim(),
        bodyLines: [],
        line: startLineOffset + i + 1,
        forcedDone: precededByHistoryMarker,
      };
    } else if (current) {
      current.bodyLines.push(line);
    } else {
      // text before the first heading — attach to a synthetic preamble block
      if (!blocks.preamble) blocks.preamble = { bodyLines: [], line: startLineOffset + 1 };
      blocks.preamble.bodyLines.push(line);
    }
  }
  if (current) blocks.push(current);
  return blocks;
}

const DONE_HEADING_RE =
  /تکمیل‌شده|تکمیل شد|تاریخچه|رفع[\s‌]*(شد|کامل)|انجام شد|بسته شد|پورت شد|CLOSED|history|changelog|مستندات تاریخی|sync شد|وضعیت استقرار|دیگر مسدودکننده نیست|آرشیو شد|بایگانی شد|اصول حاکم/i;
const OPEN_MARK_RE = /🚧|⬜|🔲|⏸|🔄|🟡|🔴/;
// A heading that reads like a dated session-log entry ("نشست ۱۴۰۵/۰۶/۰۳ …" or
// a parenthetical Gregorian date) is almost always a historical record of
// work already done, unless it still carries an explicit open marker or says
// outright that something remains (measured against docs/kalapix/ROADMAP.md,
// 773 lines of exactly this pattern — card 18, SMO-M60).
// Requires an actual date after «نشست» (not just the bare word — HANDOFF
// titles often say «نشست «BRB-M2»» meaning "session BRB-M2", which is not a
// dated log entry and must stay eligible for extraction).
const SESSION_LOG_RE = /نشست\s+[۰-۹]{4}\/[۰-۹]{1,2}\/[۰-۹]{1,2}|2026-\d{2}-\d{2}/;
const KEEP_OPEN_WORDS_RE = /باقی‌مانده|باز\b|مسدود|پذیرش زنده|هنوز/;

function isDoneHeading(heading) {
  if (DONE_HEADING_RE.test(heading)) return true;
  if (heading.includes('✅') && !OPEN_MARK_RE.test(heading)) return true;
  if (SESSION_LOG_RE.test(heading) && !OPEN_MARK_RE.test(heading) && !KEEP_OPEN_WORDS_RE.test(heading)) {
    return true;
  }
  return false;
}

const MAX_BULLET_ITEMS_PER_BLOCK = 10;
const SESSION_CODE_RE = /\b([A-Z]{2,5}-M\d+[A-Za-z0-9]*)\b/;

function findSessionCode(...texts) {
  for (const t of texts) {
    if (!t) continue;
    const m = SESSION_CODE_RE.exec(t);
    if (m) return m[1];
  }
  return undefined;
}

function stripMarkdown(s) {
  return s
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .trim();
}

function subjectFromText(raw, maxLen = 140) {
  let s = stripMarkdown(raw).replace(/\s+/g, ' ').trim();
  const dash = s.search(/\s[—–]\s|:\s/);
  if (dash > 8 && dash < maxLen) s = s.slice(0, dash);
  if (s.length > maxLen) s = `${s.slice(0, maxLen - 1).trim()}…`;
  return s;
}

function statusFromText(raw) {
  return /🔄|در جریان|در حال انجام|🟡|in progress/i.test(raw) ? 'Working' : 'Open';
}

// Markdown tables: contiguous runs of lines starting with '|'. First row of a
// run is the header, the next (dashes/colons only) is the separator, the rest
// are data rows.
function extractTableRows(bodyLines, baseLine) {
  const rows = [];
  let i = 0;
  while (i < bodyLines.length) {
    if (bodyLines[i].trim().startsWith('|')) {
      const start = i;
      while (i < bodyLines.length && bodyLines[i].trim().startsWith('|')) i += 1;
      const run = bodyLines.slice(start, i);
      // run[0] = header, run[1] = separator (if it looks like one)
      const dataStart = /^\|?[\s:|-]+\|?$/.test(run[1] ?? '') ? 2 : 1;
      for (let r = dataStart; r < run.length; r += 1) {
        rows.push({ text: run[r], line: baseLine + start + r });
      }
    } else {
      i += 1;
    }
  }
  return rows;
}

function cellsOf(rowText) {
  return rowText
    .split('|')
    .map((c) => c.trim())
    .filter((c) => c.length > 0);
}

// Top-level bullets/numbered items only (no leading indentation) — nested
// sub-bullets stay folded into the parent item's description, not separate
// items, to avoid exploding one roadmap line into a dozen ERP tasks.
function extractBullets(bodyLines, baseLine) {
  const items = [];
  for (let i = 0; i < bodyLines.length; i += 1) {
    const line = bodyLines[i];
    const m = /^(?:[-*]|\d+\.)\s+(.*)$/.exec(line);
    if (!m) continue;
    const rest = [];
    let j = i + 1;
    while (j < bodyLines.length && /^\s+\S/.test(bodyLines[j])) {
      rest.push(bodyLines[j]);
      j += 1;
    }
    items.push({ text: m[1], extra: rest.join('\n'), line: baseLine + i });
  }
  return items;
}

function itemsFromBlock(block, { filePathRel, headingChain }) {
  const heading = block.heading ?? '';
  if (heading && isDoneHeading(heading)) return [];
  const baseLine = block.line + 1; // first body line
  const items = [];

  const tableRows = extractTableRows(block.bodyLines, baseLine);
  if (tableRows.length > 0) {
    for (const row of tableRows) {
      if (row.text.includes('✅') && !OPEN_MARK_RE.test(row.text)) continue;
      const cells = cellsOf(row.text);
      if (cells.length === 0) continue;
      // Prefer the first cell that isn't a bare phase number / short code.
      const titleCell = cells.find((c) => stripMarkdown(c).length > 3 && !/^[\d۰-۹]+$/.test(c)) ?? cells[0];
      items.push({
        subject: subjectFromText(titleCell),
        description: `${stripMarkdown(row.text)}\n\nSource: ${filePathRel}:${row.line}`,
        status: statusFromText(row.text),
        session_code: findSessionCode(row.text, heading, headingChain),
        line: row.line,
      });
    }
    return items;
  }

  const bullets = extractBullets(block.bodyLines, baseLine).filter((b) => {
    if (b.text.trimStart().startsWith('~~')) return false;
    if (b.text.includes('✅') && !OPEN_MARK_RE.test(b.text)) return false;
    return true;
  });
  if (bullets.length > 0) {
    // Narrative phase bodies (kalapix's 773-line ROADMAP.md: 8-19 bullets of
    // implementation prose per 🚧 phase) are not a checklist — collapse to one
    // item for the whole phase instead of one ERP Task per paragraph. A real
    // checklist (etebar's priority lists top out at 8) stays itemized.
    if (bullets.length > MAX_BULLET_ITEMS_PER_BLOCK) {
      const firstLines = bullets
        .slice(0, 3)
        .map((b) => `- ${stripMarkdown(b.text)}`)
        .join('\n');
      items.push({
        subject: subjectFromText(heading || bullets[0].text),
        description: `${stripMarkdown(heading)}\n\n(${bullets.length} مورد؛ سه مورد اول)\n${firstLines}\n\nSource: ${filePathRel}:${block.line}`,
        status: statusFromText(heading),
        session_code: findSessionCode(heading, headingChain),
        line: block.line,
      });
      return items;
    }
    for (const b of bullets) {
      const full = `${b.text}${b.extra ? `\n${b.extra}` : ''}`;
      items.push({
        subject: subjectFromText(b.text),
        description: `${stripMarkdown(full)}\n\nSource: ${filePathRel}:${b.line}`,
        status: statusFromText(full),
        session_code: findSessionCode(full, heading, headingChain),
        line: b.line,
      });
    }
    return items;
  }

  // Fallback: prose-only open section (no table, no bullets) — one item from
  // the heading itself plus its first non-empty paragraph.
  if (heading) {
    const para = block.bodyLines.find((l) => l.trim().length > 0) ?? '';
    if (para || heading) {
      items.push({
        subject: subjectFromText(heading),
        description: `${stripMarkdown(heading)}\n\n${stripMarkdown(para)}\n\nSource: ${filePathRel}:${block.line}`,
        status: statusFromText(`${heading} ${para}`),
        session_code: findSessionCode(heading, para),
        line: block.line,
      });
    }
  }
  return items;
}

// A "## رفع‌شده" or "## … نشست …" section whose own heading reads as done
// makes every nested "###"/"####" subheading done too, even if the child
// heading text alone has no done marker (e.g. kalapix's "### ایراد ۲ —
// پیش‌نمایش قبل از sync" under a parent titled "… — رفع‌شده"). Without this,
// a closed section's bug-fix subheadings were still read as open work.
function markInheritedDone(blocks) {
  const stack = []; // [{level, done}], ancestors only
  for (const block of blocks) {
    while (stack.length && stack[stack.length - 1].level >= block.level) stack.pop();
    const inheritedDone = stack.some((s) => s.done);
    const ownDone = (block.heading ? isDoneHeading(block.heading) : false) || Boolean(block.forcedDone);
    block.effectiveDone = inheritedDone || ownDone;
    stack.push({ level: block.level, done: block.effectiveDone });
  }
  return blocks;
}

// ---- ROADMAP.md -------------------------------------------------------------

function extractRoadmap(app, filePath) {
  const text = readFileSync(filePath, 'utf8');
  const filePathRel = relative(REPO_ROOT, filePath);
  const blocks = markInheritedDone(parseBlocks(text));
  const items = [];
  for (const block of blocks) {
    if (block.level === 1) continue; // the file's own H1 title, not a task section
    if (block.effectiveDone) continue;
    for (const it of itemsFromBlock(block, { filePathRel, headingChain: block.heading })) {
      items.push({ app: app.slug, ...it, source: `${filePathRel}:${it.line}` });
    }
  }
  return items;
}

// ---- HANDOFF.md -------------------------------------------------------------

const OPEN_HEADING_RE =
  /^باز\b|باز، به ترتیب|باز به ترتیب|کار باز|پرسش‌های? باز|سؤال‌های? باز|سوال‌های? باز|^Do this first|^Open questions?\b|^What is left/i;
const CLOSED_HINT_RE = /all closed|همه حل شد|همه بسته|پاسخ‌یافتند|پاسخ داده شد|answered|withdrawn/i;

function findHandoffFiles(app) {
  const tasksDir = join(REPO_ROOT, 'docs', app.slug, 'tasks');
  if (!existsSync(tasksDir)) return [];
  const out = [];
  for (const entry of readdirSync(tasksDir)) {
    const handoff = join(tasksDir, entry, 'HANDOFF.md');
    if (existsSync(handoff) && statSync(handoff).isFile()) out.push(handoff);
  }
  return out;
}

// No H1-segment slicing: HANDOFF.md files disagree on whether the newest
// entry is prepended (bazaar phase-17/21/24, etebar landing) or appended
// (smart-org chat.md's SMO-M19..M45 log) — there is no reliable textual-order
// signal. Instead rely on `markInheritedDone` (CLOSED/history markers on a
// heading, or the line above it, cascade to everything nested under it) plus
// the OPEN_HEADING_RE filter below; a stale "## Do this first" from a
// superseded handoff is caught only when it or an ancestor says so (see
// HISTORY_MARKER_RE) — a known gap, called out in the card report.
function extractHandoff(app, filePath) {
  const text = readFileSync(filePath, 'utf8');
  const filePathRel = relative(REPO_ROOT, filePath);
  const blocks = markInheritedDone(parseBlocks(text));
  const items = [];
  for (const block of blocks) {
    if (block.effectiveDone) continue;
    if (!block.heading || !OPEN_HEADING_RE.test(block.heading)) continue;
    if (CLOSED_HINT_RE.test(block.heading)) continue;
    for (const it of itemsFromBlock(block, { filePathRel, headingChain: block.heading })) {
      items.push({ app: app.slug, ...it, source: `${filePathRel}:${it.line}` });
    }
  }
  return items;
}

// ---- dedupe + main -----------------------------------------------------------

function dedupeKey(item) {
  return `${item.app}\u0000${item.subject.slice(0, 50).toLowerCase()}`;
}

export function extractAll({ reportFn = () => {} } = {}) {
  const apps = loadApps();
  const all = [];
  const seen = new Set();
  for (const app of apps) {
    if (app.kind === 'role') continue;
    const appDir = join(REPO_ROOT, 'docs', app.slug);
    if (!existsSync(appDir)) continue;
    let appItems = [];
    const roadmap = join(appDir, 'ROADMAP.md');
    if (existsSync(roadmap)) appItems = appItems.concat(extractRoadmap(app, roadmap));
    for (const hf of findHandoffFiles(app)) {
      appItems = appItems.concat(extractHandoff(app, hf));
    }
    let kept = 0;
    for (const item of appItems) {
      const key = dedupeKey(item);
      if (seen.has(key)) continue;
      seen.add(key);
      kept += 1;
      const { line, ...rest } = item;
      all.push(rest);
    }
    reportFn(app.slug, kept, appItems.length - kept);
  }
  return all;
}

async function main() {
  const args = process.argv.slice(2);
  const outIdx = args.indexOf('--out');
  const outPath = outIdx !== -1 ? resolve(args[outIdx + 1]) : DEFAULT_OUT;

  const items = extractAll({
    reportFn: (slug, kept, dropped) => {
      console.error(`${slug}: ${kept} items${dropped ? ` (${dropped} duplicate dropped)` : ''}`);
    },
  });

  writeFileSync(outPath, `${JSON.stringify(items, null, 2)}\n`, 'utf8');
  console.error(`\n${items.length} items total -> ${relative(REPO_ROOT, outPath)}`);
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  main();
}
