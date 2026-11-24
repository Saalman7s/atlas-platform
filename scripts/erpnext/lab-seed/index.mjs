#!/usr/bin/env node
// scripts/erpnext/lab-seed/index.mjs
//
// SMO-M68 — builds the full erp-lab demo dataset plan deterministically from
// --seed, then either prints a --dry-run report (counts + balance checks,
// no network) or applies it section by section against a real site.
//
// Usage:
//   node scripts/erpnext/lab-seed/index.mjs --site <baseUrl> [--host <h>] \
//     --dry-run [--seed <n>] [--until <YYYY-MM-DD>] [--only <section,...>] \
//     [--env-file <path>]
//
// Prod guard: only a --site/--host containing "erp-lab" is accepted — unlike
// provision.mjs there is no override flag here at all; erp.aatilis.ir and
// erp-dev both exit 2 unconditionally (card: "بی هیچ فلگ عبور").

import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { ErpClient, applyEnvFile } from '../provision.mjs';

// lab-seed's own default differs from provision.mjs's (apps/smart-org/.env.local)
// — always pass a concrete path to applyEnvFile so its internal default never
// applies here.
export function defaultEnvFile() {
  return join(homedir(), '.config', 'erp-lab', 'erp-lab.env');
}
import { buildPlan, countsOf, SECTION_ORDER } from './plan.mjs';
import { DEFAULT_UNTIL } from './jalali.mjs';
import { journalEntryIsBalanced, invoiceTaxIsConsistent } from './sections/04-accounting.mjs';

export const LAB_HOST_MARKER = 'erp-lab';

export function isLabTarget(site, host) {
  const text = `${site ?? ''} ${host ?? ''}`;
  return text.includes(LAB_HOST_MARKER);
}

export function checkProdGuard(site, host) {
  if (!isLabTarget(site, host)) {
    throw Object.assign(
      new Error(
        `هدف «${site ?? host ?? '؟'}» erp-lab نیست؛ lab-seed فقط روی سایت‌هایی اجرا می‌شود که در آدرس/Host خود "erp-lab" دارند (بی هیچ فلگ عبور).`,
      ),
      { code: 'PROD_GUARD' },
    );
  }
}

function parseArgs(argv) {
  const out = { site: undefined, host: undefined, dryRun: false, seed: 1, until: DEFAULT_UNTIL, only: undefined, envFile: undefined };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    switch (arg) {
      case '--site': out.site = argv[++i]; break;
      case '--host': out.host = argv[++i]; break;
      case '--dry-run': out.dryRun = true; break;
      case '--seed': out.seed = Number(argv[++i]); break;
      case '--until': out.until = argv[++i]; break;
      case '--only': out.only = argv[++i]; break;
      case '--env-file': out.envFile = argv[++i]; break;
      default: throw new Error(`آرگومان ناشناخته: ${arg}`);
    }
  }
  return out;
}

// Offline balance report used by --dry-run and by selftest.mjs's check (c).
export function balanceReport(plan) {
  const lines = [];
  let ok = true;
  if (plan.accounting) {
    const unbalanced = plan.accounting.journalEntries.filter((je) => !journalEntryIsBalanced(je));
    if (unbalanced.length > 0) {
      ok = false;
      lines.push(`JE نامتوازن: ${unbalanced.map((j) => j.key).join(', ')}`);
    } else {
      lines.push(`تراز Journal Entry: ${plan.accounting.journalEntries.length} سند، همه موازنه`);
    }
    const badInvoices = [...plan.accounting.salesInvoices, ...plan.accounting.purchaseInvoices, ...plan.accounting.creditNotes]
      .filter((inv) => !invoiceTaxIsConsistent(inv));
    if (badInvoices.length > 0) {
      ok = false;
      lines.push(`فاکتور با مالیات نادرست: ${badInvoices.map((i) => i.key).join(', ')}`);
    } else {
      const total = plan.accounting.salesInvoices.length + plan.accounting.purchaseInvoices.length + plan.accounting.creditNotes.length;
      lines.push(`تراز مالیات فاکتورها: ${total} سند، همه درست`);
    }
  }
  return { ok, lines };
}

export async function runDryRun({ seed, until, only }) {
  const { plan, sections } = buildPlan({ seed, until, only });
  const lines = [];
  for (const name of sections) lines.push(`${name}: در حافظه ساخته شد`);
  const counts = countsOf(plan, sections);
  for (const [k, v] of Object.entries(counts)) lines.push(`${k}: ${v}`);
  const balance = balanceReport(plan);
  lines.push(...balance.lines);
  return { lines, ok: balance.ok, plan, counts };
}

export async function runApply({ site, host, seed, until, only, dryRun, apiKey, apiSecret }) {
  checkProdGuard(site, host);
  const { plan, sections } = buildPlan({ seed, until, only });
  const client = new ErpClient({ baseUrl: site, host, apiKey, apiSecret });
  const lines = [];
  let changes = 0;
  for (const name of sections) {
    const mod = (await import(`./sections/${sectionFileOf(name)}`));
    const result = await mod.apply({ seed, until }, plan, client, dryRun, []);
    lines.push(`--- ${name} ---`);
    lines.push(...result.lines);
    changes += result.changes;
  }
  lines.push(`${changes} changes`);
  return { lines, changes };
}

function sectionFileOf(name) {
  return {
    setup: '00-setup.mjs', coa: '01-coa.mjs', tax: '02-tax.mjs', masters: '03-masters.mjs',
    accounting: '04-accounting.mjs', crm: '05-crm.mjs', misc: '06-misc.mjs',
  }[name];
}

async function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
    return;
  }
  applyEnvFile(args.envFile ?? defaultEnvFile());
  const site = args.site ?? process.env.ERP_LAB_URL;
  const host = args.host;

  try {
    // Even in --dry-run (which never touches the network) a target that
    // names erp.aatilis.ir/erp-dev is refused — the guard is about which
    // site this is for, not whether a request is about to be sent.
    if (site || host) checkProdGuard(site, host);
    if (args.dryRun) {
      const { lines, ok } = await runDryRun(args);
      console.log(lines.join('\n'));
      if (!ok) process.exitCode = 1;
      return;
    }
    if (!site) {
      console.error('--site (یا env ERP_LAB_URL) لازم است.');
      process.exitCode = 1;
      return;
    }
    checkProdGuard(site, host);
    const { lines } = await runApply({
      site, host, seed: args.seed, until: args.until, only: args.only, dryRun: false,
      apiKey: process.env.ERP_LAB_API_KEY, apiSecret: process.env.ERP_LAB_API_SECRET,
    });
    console.log(lines.join('\n'));
  } catch (err) {
    if (err.code === 'PROD_GUARD') {
      console.error(err.message);
      process.exitCode = 2;
      return;
    }
    console.error(err.message || String(err));
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  main();
}

export { SECTION_ORDER };
