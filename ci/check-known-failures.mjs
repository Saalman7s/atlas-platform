#!/usr/bin/env node
// ci/check-known-failures.mjs — CORE-M95/M98 کارت ۰۵
//
// ci.yml دو اجرای turbo انجام می‌دهد (typecheck و test، هر دو با
// --continue=always و --summarize=true) و این اسکریپت نتیجه‌شان را با
// ci/known-failures.txt می‌سنجد: هر typecheck/تست قرمز که در آن فایل نیست
// یعنی رگرسیون تازه ⇒ exit غیرصفر (job قرمز). قرمزهای شناخته‌شده فقط گزارش
// می‌شوند، job را قرمز نمی‌کنند.
//
// ورودی‌ها:
//   --typecheck-summary=<path>   خروجی turbo run-summary ی اجرای typecheck
//   --test-summary=<path>        خروجی turbo run-summary ی اجرای test
//   --known-failures=<path>      پیش‌فرض ci/known-failures.txt
//
// هر پکیجی که task ی test اش قرمز شده باید در دایرکتوری‌اش یک
// .ci-test-report.json (خروجی vitest --reporter=json) گذاشته باشد — ci.yml
// دقیقاً همین را با `-- --reporter=json --outputFile=.ci-test-report.json`
// می‌سازد. نبودِ آن گزارش (مثلاً تست کرش کرده، نه فقط failed) هم رگرسیون
// حساب می‌شود — قرمز بی‌جزئیات را نمی‌شود known شمرد.

import { readFileSync, existsSync } from 'node:fs';
import { resolve, relative } from 'node:path';

function arg(name, def) {
  const prefix = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : def;
}

const repoRoot = process.cwd();
const knownPath = arg('known-failures', 'ci/known-failures.txt');
const typecheckSummaryPath = arg('typecheck-summary', '');
const testSummaryPath = arg('test-summary', '');

function loadKnown(path) {
  if (!existsSync(path)) return new Set();
  const set = new Set();
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    set.add(t);
  }
  return set;
}

function loadJson(path) {
  if (!path || !existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    console.error(`⚠ نتوانستم ${path} را به‌عنوان JSON بخوانم: ${e.message}`);
    return null;
  }
}

const known = loadKnown(knownPath);
const seenKnown = new Set();
const regressions = [];

function checkTypecheck() {
  const summary = loadJson(typecheckSummaryPath);
  if (!summary) return;
  for (const task of summary.tasks ?? []) {
    if (task.task !== 'typecheck') continue;
    const exitCode = task.execution?.exitCode ?? 0;
    if (exitCode === 0) continue;
    const key = `${task.package}#typecheck`;
    if (known.has(key)) seenKnown.add(key);
    else regressions.push({ key, detail: `exit ${exitCode} — ${task.logFile ?? 'لاگ نامشخص'}` });
  }
}

function checkTests() {
  const summary = loadJson(testSummaryPath);
  if (!summary) return;
  for (const task of summary.tasks ?? []) {
    if (task.task !== 'test') continue;
    const exitCode = task.execution?.exitCode ?? 0;
    if (exitCode === 0) continue;
    const pkg = task.package;
    const dir = task.directory ?? '';
    const reportPath = resolve(repoRoot, dir, '.ci-test-report.json');
    const report = loadJson(reportPath);
    if (!report) {
      regressions.push({
        key: `${pkg}#test`,
        detail: `exit ${exitCode} و گزارش vitest (${reportPath}) پیدا/خوانده نشد — تست کرش کرده، دانه‌به‌دانه قابل سنجش نیست`,
      });
      continue;
    }
    let anyFailed = false;
    for (const file of report.testResults ?? []) {
      const relFile = relative(repoRoot, file.name).split('\\').join('/');
      for (const a of file.assertionResults ?? []) {
        if (a.status !== 'failed') continue;
        anyFailed = true;
        const chain = [...(a.ancestorTitles ?? []), a.title].join(' > ');
        const key = `${pkg}#test :: ${relFile} > ${chain}`;
        if (known.has(key)) seenKnown.add(key);
        else regressions.push({ key, detail: 'تست تازه‌ی قرمز' });
      }
    }
    if (!anyFailed) {
      regressions.push({
        key: `${pkg}#test`,
        detail: `exit ${exitCode} ولی هیچ assertion ی failed ای در گزارش نبود — بررسی دستی لازم است`,
      });
    }
  }
}

checkTypecheck();
checkTests();

const unusedKnown = [...known].filter((k) => !seenKnown.has(k));

console.log(
  `known-failures: ${known.size} ردیف — ${seenKnown.size} هنوز قرمزند، ${unusedKnown.length} دیگر قرمز نیستند.`,
);
for (const k of unusedKnown) {
  console.log(`  سبز شده، حذفش را در نظر بگیر: ${k}`);
}

if (regressions.length) {
  console.error(`\n${regressions.length} شکست تازه (در known-failures.txt نیست):`);
  for (const r of regressions) console.error(`  ✗ ${r.key}\n      ${r.detail}`);
  process.exit(1);
}

console.log('هیچ رگرسیون تازه‌ای نبود.');
process.exit(0);
