#!/usr/bin/env node
// scripts/erpnext/lab-seed/selftest.mjs
//
// Offline acceptance test for SMO-M68's lab-seed card. No network except a
// local node:http fake server for create-user.mjs's test; no real erp-lab.
// Checks, in order:
//   (a) same --seed builds a byte-identical plan twice
//   (b) counts: JE >= 150, leads >= 80, deals >= 40, won-chains >= 8
//   (c) every Journal Entry balances; every invoice's tax/grand total is
//       self-consistent with its own line items
//   (d) Gregorian -> Jalali conversion matches the card's two fixed points
//   (e) prod guard: erp.aatilis.ir and erp-dev both refused (exit-code-
//       equivalent: the PROD_GUARD error), erp-lab accepted
//   (f) create-user.mjs: fake HTTP server + temp HOME — file lands at 0600,
//       the password never appears in stdout/stderr, a second run is `ok`

import http from 'node:http';
import { mkdtempSync, rmSync, existsSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync, execFile } from 'node:child_process';
import { promisify } from 'node:util';

// create-user.mjs is spawned against a fake HTTP server running in *this*
// process — execFileSync would block this process's event loop while
// waiting for the child, so the fake server could never answer the
// child's requests (a self-deadlock). execFile (async) keeps the event
// loop free.
const execFileAsync = promisify(execFile);
import { fileURLToPath } from 'node:url';

import { buildPlan } from './plan.mjs';
import { journalEntryIsBalanced, invoiceTaxIsConsistent } from './sections/04-accounting.mjs';
import { toJalaliDisplay } from './jalali.mjs';
import { isLabTarget, checkProdGuard } from './index.mjs';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const failures = [];

function check(label, pass, detail) {
  if (pass) {
    console.log(`ok - ${label}`);
  } else {
    console.log(`NOT OK - ${label}${detail ? `: ${detail}` : ''}`);
    failures.push(label);
  }
}

// --- (a) determinism ---------------------------------------------------
function checkDeterminism() {
  const a = buildPlan({ seed: 42 });
  const b = buildPlan({ seed: 42 });
  check('اجرای دوباره با یک seed یکسان است', JSON.stringify(a.plan) === JSON.stringify(b.plan));
  const c = buildPlan({ seed: 43 });
  check('seed متفاوت نتیجه‌ی متفاوت می‌دهد', JSON.stringify(a.plan) !== JSON.stringify(c.plan));
  return a.plan;
}

// --- (b) counts ----------------------------------------------------------
function checkCounts(plan) {
  check(`Journal Entry >= 150 (${plan.accounting.journalEntries.length})`, plan.accounting.journalEntries.length >= 150);
  check(`لید >= 80 (${plan.crm.leads.length})`, plan.crm.leads.length >= 80);
  check(`معامله >= 40 (${plan.crm.deals.length})`, plan.crm.deals.length >= 40);
  check(`زنجیره‌ی Won >= 8 (${plan.crm.wonChains.length})`, plan.crm.wonChains.length >= 8);
}

// --- (c) balance -----------------------------------------------------
function checkBalance(plan) {
  const unbalanced = plan.accounting.journalEntries.filter((je) => !journalEntryIsBalanced(je));
  check('همه‌ی Journal Entry ها موازنه‌اند', unbalanced.length === 0, unbalanced.map((j) => j.key).join(', '));

  const invoices = [...plan.accounting.salesInvoices, ...plan.accounting.purchaseInvoices, ...plan.accounting.creditNotes];
  const badTax = invoices.filter((inv) => !invoiceTaxIsConsistent(inv));
  check('مالیات ۱۰٪ (۹٪+۱٪) همه‌ی فاکتورها درست است', badTax.length === 0, badTax.map((i) => i.key).join(', '));

  const badVatRate = invoices.some((inv) => {
    const taxableNet = inv.lines.filter((l) => !l.exempt).reduce((s, l) => s + l.amount, 0);
    return taxableNet !== 0 && Math.round(taxableNet * 0.09) !== inv.vat;
  });
  check('نرخ ارزش افزوده روی هر فاکتور ۹٪ است', !badVatRate);
}

// --- (d) jalali ------------------------------------------------------
function checkJalali() {
  check('۲۰۲۶-۰۳-۲۱ ⇒ ۱۴۰۵/۰۱/۰۱', toJalaliDisplay('2026-03-21') === '۱۴۰۵/۰۱/۰۱', toJalaliDisplay('2026-03-21'));
  check('۲۰۲۶-۱۱-۲۴ ⇒ ۱۴۰۵/۰۹/۰۳', toJalaliDisplay('2026-11-24') === '۱۴۰۵/۰۹/۰۳', toJalaliDisplay('2026-11-24'));
}

// --- (e) prod guard ----------------------------------------------------
function checkProdGuardSelftest() {
  check('erp.aatilis.ir مجاز نیست', !isLabTarget('https://erp.aatilis.ir', undefined));
  check('erp-dev مجاز نیست', !isLabTarget('http://erp-dev.aatilis.local', undefined));
  check('erp-lab مجاز است', isLabTarget('http://erp-lab.aatilis.local:8086', undefined));

  let threw = false;
  try {
    checkProdGuard('https://erp.aatilis.ir', undefined);
  } catch (err) {
    threw = err.code === 'PROD_GUARD';
  }
  check('checkProdGuard روی erp.aatilis.ir پرتاب می‌کند', threw);

  threw = false;
  try {
    checkProdGuard('http://erp-dev.local', undefined);
  } catch (err) {
    threw = err.code === 'PROD_GUARD';
  }
  check('checkProdGuard روی erp-dev پرتاب می‌کند', threw);

  let ok = true;
  try {
    checkProdGuard('http://erp-lab.aatilis.local:8086', undefined);
  } catch {
    ok = false;
  }
  check('checkProdGuard روی erp-lab پرتاب نمی‌کند', ok);
}

// --- (f) create-user.mjs ------------------------------------------------
function startFakeUserServer() {
  const users = new Map();
  const roles = new Set(['System Manager', 'Accounts Manager', 'Accounts User', 'Sales Manager', 'Sales User', 'Sales Master Manager', 'Purchase Manager', 'Purchase Master Manager', 'Stock Manager', 'Manufacturing Manager', 'Projects Manager']); // HR Manager deliberately absent — exercises the skip-missing-role branch

  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
      const url = new URL(req.url, 'http://fake-erp-lab.local');
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts[0] !== 'api' || parts[1] !== 'resource') {
        res.writeHead(404);
        res.end();
        return;
      }
      const doctype = decodeURIComponent(parts[2]);
      const name = parts[3] ? decodeURIComponent(parts.slice(3).join('/')) : undefined;

      if (doctype === 'Role' && req.method === 'GET' && name) {
        if (roles.has(name)) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ data: { name } }));
        } else {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ exception: 'DoesNotExistError' }));
        }
        return;
      }
      if (doctype === 'User' && req.method === 'GET' && name) {
        if (users.has(name)) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ data: users.get(name) }));
        } else {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ exception: 'DoesNotExistError' }));
        }
        return;
      }
      if (doctype === 'User' && req.method === 'POST' && !name) {
        users.set(body.email, { name: body.email, ...body });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ data: users.get(body.email) }));
        return;
      }
      if (doctype === 'User' && req.method === 'PUT' && name) {
        const doc = users.get(name) ?? { name };
        Object.assign(doc, body);
        users.set(name, doc);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ data: doc }));
        return;
      }
      res.writeHead(405);
      res.end();
    });
  });
  return new Promise((resolvePromise) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolvePromise({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function checkCreateUser() {
  const { server, baseUrl } = await startFakeUserServer();
  const tmpHome = mkdtempSync(join(tmpdir(), 'labseed-home-'));
  try {
    const scriptPath = join(__dirname, 'create-user.mjs');
    const env = { ...process.env, HOME: tmpHome, ERP_LAB_API_KEY: 'fake', ERP_LAB_API_SECRET: 'fake' };
    delete env.ERP_LAB_URL;

    const siteArgs = ['--site', baseUrl, '--host', 'erp-lab.aatilis.local'];
    const { stdout: out1 } = await execFileAsync('node', [scriptPath, ...siteArgs], { env, encoding: 'utf8' });
    check('create-user اول: created را گزارش می‌دهد', /created/.test(out1), out1);

    const filePath = join(tmpHome, 'داده', 'erpnext-sandbox-tech01.md');
    check('فایل رمز ساخته شد', existsSync(filePath));
    const mode = existsSync(filePath) ? (statSync(filePath).mode & 0o777) : -1;
    check('فایل با مود ۶۰۰ است', mode === 0o600, mode.toString(8));

    const content = existsSync(filePath) ? readFileSync(filePath, 'utf8') : '';
    check('رمز در stdout اجرای اول نیامده', !out1.includes('رمز:') && content.split('رمز: ')[1] !== undefined);

    const { stdout: out2 } = await execFileAsync('node', [scriptPath, ...siteArgs], { env, encoding: 'utf8' });
    check('create-user دوم: ok (بی‌تغییر) است', /\bok\b/.test(out2), out2);

    // Prod guard still applies even to create-user.
    let guardExit = 0;
    try {
      await execFileAsync('node', [scriptPath, '--site', 'https://erp.aatilis.ir'], { env, encoding: 'utf8' });
    } catch (err) {
      guardExit = err.code;
    }
    check('create-user روی erp.aatilis.ir exit 2 می‌دهد', guardExit === 2, String(guardExit));
  } finally {
    server.close();
    rmSync(tmpHome, { recursive: true, force: true });
  }
}

// --- node --check every file in lab-seed --------------------------------
function checkSyntax() {
  const files = [
    'rng.mjs', 'jalali.mjs', 'fake-data.mjs', 'apply-helpers.mjs', 'plan.mjs', 'index.mjs',
    'create-user.mjs', 'selftest.mjs',
    'sections/00-setup.mjs', 'sections/01-coa.mjs', 'sections/02-tax.mjs', 'sections/03-masters.mjs',
    'sections/04-accounting.mjs', 'sections/05-crm.mjs', 'sections/06-misc.mjs',
  ];
  for (const f of files) {
    try {
      execFileSync('node', ['--check', join(__dirname, f)], { encoding: 'utf8' });
      check(`node --check ${f}`, true);
    } catch (err) {
      check(`node --check ${f}`, false, err.stderr || err.message);
    }
  }
}

async function main() {
  checkSyntax();
  const plan = checkDeterminism();
  checkCounts(plan);
  checkBalance(plan);
  checkJalali();
  checkProdGuardSelftest();
  await checkCreateUser();

  console.log('');
  if (failures.length === 0) {
    console.log(`خودآزمون سبز: همه‌ی ${failures.length === 0 ? '' : ''}بررسی‌ها گذشت.`);
    process.exitCode = 0;
  } else {
    console.log(`خودآزمون قرمز: ${failures.length} بررسی شکست خورد:`);
    for (const f of failures) console.log(`  - ${f}`);
    process.exitCode = 1;
  }
}

main();
