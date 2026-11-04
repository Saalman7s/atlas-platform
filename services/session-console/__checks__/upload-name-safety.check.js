#!/usr/bin/env node
'use strict';

// __checks__/upload-name-safety.check.js — SMO-M29/4b
//
// Proves `sanitizeFilename` and `jalaaliDateStr` from lib/uploads.js behave
// correctly for path-traversal, control-character, empty, hidden-file, and
// duplicate-extension inputs.
//
//   node services/session-console/__checks__/upload-name-safety.check.js

const path = require('node:path');
const { sanitizeFilename, jalaaliDateStr } = require('../lib/uploads');

let passed = 0;
let failed = 0;

function check(label, condition, detail) {
  if (condition) {
    console.log(`PASS — ${label}`);
    passed++;
  } else {
    console.error(`FAIL — ${label}${detail !== undefined ? ` (${String(detail)})` : ''}`);
    failed++;
  }
}

// ── sanitizeFilename ──────────────────────────────────────────────────────

// Path traversal: only the basename must survive.
{
  const result = sanitizeFilename('../../../etc/passwd');
  check('path traversal → basename only', result === 'passwd', result);
}

{
  const result = sanitizeFilename('../../secret.txt');
  check('path traversal with extension → basename only', result === 'secret.txt', result);
}

// Control characters (C0 range 0x00–0x1F and DEL 0x7F) must be stripped.
{
  const withCtrl = 'file\x00\x01\x1Fname.txt';
  const result = sanitizeFilename(withCtrl);
  check('control chars stripped', !/[\x00-\x1F\x7F]/.test(result), result);
  check('control chars → extension preserved', result === 'filename.txt', result);
}

{
  const withDel = 'del\x7Ftest.pdf';
  const result = sanitizeFilename(withDel);
  check('DEL (0x7F) stripped', result === 'deltest.pdf', result);
}

// Empty / whitespace-only → fallback to "file".
{
  const result = sanitizeFilename('');
  check('empty string → "file"', result === 'file', result);
}

{
  const result = sanitizeFilename('   ');
  check('spaces only → "file"', result === 'file', result);
}

{
  const result = sanitizeFilename(null);
  check('null → "file"', result === 'file', result);
}

{
  const result = sanitizeFilename(undefined);
  check('undefined → "file"', result === 'file', result);
}

// Hidden files (leading dot).  The card spec says "strip leading dots" to
// avoid hidden files.
{
  const result = sanitizeFilename('.hidden');
  check('hidden file (leading dot) → no leading dot', !result.startsWith('.'), result);
  // The name should not be empty after stripping.
  check('hidden file → non-empty result', result.length > 0, result);
}

{
  const result = sanitizeFilename('.gitignore');
  check('.gitignore → leading dot stripped', !result.startsWith('.'), result);
  check('.gitignore → content preserved', result === 'gitignore', result);
}

{
  const result = sanitizeFilename('..double-dot');
  check('double leading dot → no leading dot', !result.startsWith('.'), result);
}

// Leading spaces must also be stripped.
{
  const result = sanitizeFilename('  spaces-lead.txt');
  check('leading spaces stripped', result === 'spaces-lead.txt', result);
}

// Trailing spaces and dots (Windows path normalisation issue).
{
  const result = sanitizeFilename('trailing-dot.');
  check('trailing dot stripped', !result.endsWith('.'), result);
  check('trailing dot → non-empty', result.length > 0, result);
}

{
  const result = sanitizeFilename('trailing-space ');
  check('trailing space stripped', !result.endsWith(' '), result);
}

// Normal filenames must pass through unchanged.
{
  const result = sanitizeFilename('normal-file.pdf');
  check('normal name passes through', result === 'normal-file.pdf', result);
}

{
  const result = sanitizeFilename('فایل-فارسی.docx');
  check('Persian filename passes through', result === 'فایل-فارسی.docx', result);
}

// Duplicate extension: a file like "archive.tar.gz" must keep both parts.
// `sanitizeFilename` does NOT strip duplicate extensions — it only does the
// security sanitisation.  `resolveUploadPath` handles collision suffixes.
// This test confirms that "archive.tar.gz" is preserved as-is.
{
  const result = sanitizeFilename('archive.tar.gz');
  check('duplicate extension preserved as-is', result === 'archive.tar.gz', result);
}

{
  const result = sanitizeFilename('backup.2026.tar');
  check('name with dots preserved as-is', result === 'backup.2026.tar', result);
}

// ── jalaaliDateStr ────────────────────────────────────────────────────────

// Must return a string matching YYYY-MM-DD with ASCII (Latin) digits only
// and dash separators.

{
  const result = jalaaliDateStr();
  check('jalaaliDateStr returns a string', typeof result === 'string', result);

  // Must be exactly 10 characters: YYYY-MM-DD
  check('jalaaliDateStr length is 10', result.length === 10, result);

  // Must match YYYY-MM-DD with ASCII digits (no Persian/Arabic-Indic digits).
  const asciiDatePattern = /^\d{4}-\d{2}-\d{2}$/;
  check('jalaaliDateStr matches YYYY-MM-DD pattern', asciiDatePattern.test(result), result);

  // Must NOT contain Persian/Arabic-Indic digits (U+06F0–U+06F9) or slash.
  check('jalaaliDateStr contains no Persian digits', !/[۰-۹]/.test(result), result);
  check('jalaaliDateStr uses dash not slash', !result.includes('/'), result);

  // Year must be in a plausible Jalaali range (1400–1500 covers 2021–2122 CE).
  const year = parseInt(result.slice(0, 4), 10);
  check('jalaaliDateStr year is a plausible Jalaali year', year >= 1400 && year < 1500, year);

  // Month must be 01–12.
  const month = parseInt(result.slice(5, 7), 10);
  check('jalaaliDateStr month is 01–12', month >= 1 && month <= 12, month);

  // Day must be 01–31.
  const day = parseInt(result.slice(8, 10), 10);
  check('jalaaliDateStr day is 01–31', day >= 1 && day <= 31, day);
}

// ── summary ──────────────────────────────────────────────────────────────
console.log(`\n${passed + failed} checks: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
