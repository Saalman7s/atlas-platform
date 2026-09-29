#!/usr/bin/env node
// Ratchet guard for the i18next migration (ROADMAP A6).
//
// Without this, the migration is a treadmill: every conversion pass gets
// cancelled out by new features adding hardcoded strings just as fast. This
// script fails CI only on NEW violations relative to a checked-in baseline,
// so in-flight work isn't blocked while the backlog still exists, but
// nothing new is allowed to add to it.
//
// Two violation kinds, tracked separately in i18n-guard-baseline.json:
//
//   - hardcodedPersian: a file under app/ contains user-facing Persian text
//     but never calls useTranslation(). The fix is to move the string into
//     i18n/messages/fa.json and read it via t().
//
//   - moduleScopeT: a file does `import { t } from 'i18next'` at module
//     scope. That binds the *static* i18next instance, so calling
//     i18n.changeLanguage() doesn't make the component re-render — the old
//     language just stays on screen until something else re-renders it.
//     The fix is useTranslation() inside the component/hook body (see
//     commit f9063b5, which did this for app/(protected)/posts/components).
//
// Suppressing a single line (console messages, some aria-labels, etc.):
//   append `// i18n-guard-ignore` to the line.
// Suppressing a whole file (fixtures, generated code — should be rare):
//   put `// i18n-guard-ignore-file` in the first 5 lines.
//
// Usage:
//   node scripts/i18n-guard.mjs             check against the baseline
//   node scripts/i18n-guard.mjs --write-baseline
//                                            overwrite the baseline with
//                                            whatever the scan finds right
//                                            now (use after converting
//                                            files, to shrink it)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const APP_DIR = path.join(ROOT, 'app');
const BASELINE_PATH = path.join(__dirname, 'i18n-guard-baseline.json');

const PERSIAN_RE = /[؀-ۿ]/;
const MODULE_SCOPE_T_RE = /import\s*\{\s*t\s*(,\s*[\w$]+\s*)*\}\s*from\s*['"]i18next['"]/;
const USE_TRANSLATION_RE = /useTranslation\s*\(/;
const CONSOLE_CALL_RE = /console\.(log|warn|error|info|debug)\s*\(/;

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, out);
    } else if (entry.isFile() && /\.(tsx?|jsx?)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function relFromRoot(p) {
  return path.relative(ROOT, p).split(path.sep).join('/');
}

// Good enough for scanning, not a real parser: blanks out comment bodies
// (keeping line breaks) so Persian text inside comments/JSDoc doesn't
// trigger the hardcoded-string check. A missed edge case here only means a
// real violation shows up in a later scan, not a false CI failure.
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function isSuppressedLine(line) {
  return /i18n-guard-ignore(?!-file)\b/.test(line) || CONSOLE_CALL_RE.test(line);
}

function checkFile(file) {
  const src = fs.readFileSync(file, 'utf8');
  const head = src.split('\n', 5).join('\n');
  if (/i18n-guard-ignore-file/.test(head)) {
    return { hardcoded: false, moduleScopeT: false };
  }

  const moduleScopeT = MODULE_SCOPE_T_RE.test(src);

  let hardcoded = false;
  if (!USE_TRANSLATION_RE.test(src)) {
    for (const line of stripComments(src).split('\n')) {
      if (PERSIAN_RE.test(line) && !isSuppressedLine(line)) {
        hardcoded = true;
        break;
      }
    }
  }
  return { hardcoded, moduleScopeT };
}

function scan() {
  const currentHardcoded = new Set();
  const currentModuleScopeT = new Set();
  for (const file of walk(APP_DIR)) {
    const rel = relFromRoot(file);
    const { hardcoded, moduleScopeT } = checkFile(file);
    if (hardcoded) currentHardcoded.add(rel);
    if (moduleScopeT) currentModuleScopeT.add(rel);
  }
  return { currentHardcoded, currentModuleScopeT };
}

function main() {
  const { currentHardcoded, currentModuleScopeT } = scan();

  if (process.argv.includes('--write-baseline')) {
    const out = {
      _comment:
        'Accepted i18n-guard exceptions as of the last write. Remove an entry once its file is converted — the guard does not require this, but a shrinking baseline is the point of the exercise. Regenerate with: node scripts/i18n-guard.mjs --write-baseline',
      hardcodedPersian: [...currentHardcoded].sort(),
      moduleScopeT: [...currentModuleScopeT].sort(),
    };
    fs.writeFileSync(BASELINE_PATH, JSON.stringify(out, null, 2) + '\n');
    console.log(
      `Wrote baseline: ${out.hardcodedPersian.length} hardcodedPersian, ${out.moduleScopeT.length} moduleScopeT.`
    );
    return;
  }

  const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));
  const baseHardcoded = new Set(baseline.hardcodedPersian || []);
  const baseModuleScopeT = new Set(baseline.moduleScopeT || []);

  const newHardcoded = [...currentHardcoded].filter((f) => !baseHardcoded.has(f)).sort();
  const newModuleScopeT = [...currentModuleScopeT].filter((f) => !baseModuleScopeT.has(f)).sort();
  const fixedHardcoded = [...baseHardcoded].filter((f) => !currentHardcoded.has(f)).sort();
  const fixedModuleScopeT = [...baseModuleScopeT].filter((f) => !currentModuleScopeT.has(f)).sort();

  let failed = false;

  if (newHardcoded.length) {
    failed = true;
    console.error(
      `\n✗ i18n guard: ${newHardcoded.length} new file(s) with hardcoded Persian text and no useTranslation():`
    );
    for (const f of newHardcoded) console.error(`    ${f}`);
    console.error(
      '  Move the strings into i18n/messages/fa.json and read them via useTranslation()/t(), or if this is a deliberate exception (e.g. console-only, generated code), add // i18n-guard-ignore(-file) or list it in scripts/i18n-guard-baseline.json with a reason.'
    );
  }

  if (newModuleScopeT.length) {
    failed = true;
    console.error(
      `\n✗ i18n guard: ${newModuleScopeT.length} new file(s) importing t from 'i18next' at module scope:`
    );
    for (const f of newModuleScopeT) console.error(`    ${f}`);
    console.error(
      "  That binds a static instance — components using it don't re-render on i18n.changeLanguage(). Use useTranslation() inside the component/hook instead (see commit f9063b5 for the established pattern)."
    );
  }

  if (fixedHardcoded.length || fixedModuleScopeT.length) {
    console.log(
      `\ni18n guard: ${fixedHardcoded.length + fixedModuleScopeT.length} baseline entries no longer violate. Shrink the baseline with: node scripts/i18n-guard.mjs --write-baseline`
    );
    for (const f of fixedHardcoded) console.log(`    (hardcodedPersian, fixed) ${f}`);
    for (const f of fixedModuleScopeT) console.log(`    (moduleScopeT, fixed) ${f}`);
  }

  console.log(
    `\ni18n guard summary: hardcodedPersian ${currentHardcoded.size} (baseline ${baseHardcoded.size}), moduleScopeT ${currentModuleScopeT.size} (baseline ${baseModuleScopeT.size})`
  );

  if (failed) process.exit(1);
}

main();
