// scripts/erpnext/lab-seed/plan.mjs
//
// Orchestrates the seven sections into one deterministic, in-memory plan.
// Pure function of { seed, until }: same inputs -> byte-identical plan,
// because every section's build() only draws randomness from the single
// mulberry32 rng created here and sections run in a fixed order.

import { mulberry32 } from './rng.mjs';
import { DEFAULT_UNTIL } from './jalali.mjs';
import * as setup from './sections/00-setup.mjs';
import * as coa from './sections/01-coa.mjs';
import * as tax from './sections/02-tax.mjs';
import * as masters from './sections/03-masters.mjs';
import * as accounting from './sections/04-accounting.mjs';
import * as crm from './sections/05-crm.mjs';
import * as misc from './sections/06-misc.mjs';

export const SECTION_ORDER = ['setup', 'coa', 'tax', 'masters', 'accounting', 'crm', 'misc'];
export const SECTIONS = { setup, coa, tax, masters, accounting, crm, misc };

// Every section after the first depends, for cross-referencing (account
// names, item/customer rows, ...), on everything before it — build() always
// walks the full SECTION_ORDER prefix up to the furthest-requested section
// so `--only crm` never crashes on a missing plan.masters. `apply()` is
// still called only for the sections actually requested (see runApply in
// index.mjs) — a partial --only never writes sections it wasn't asked for,
// it just needs them in memory to refer to.
export function buildContext({ seed = 1, until = DEFAULT_UNTIL } = {}) {
  return { seed, rng: mulberry32(seed), until };
}

// `only` is a comma-separated subset of SECTION_ORDER, or undefined for all.
// Note: building a subset still consumes the rng sequentially up to the
// furthest-requested section, same as a full build would — so a full build
// and a `--only` build that reaches the same section produce the same plan
// for every section up to that point. The determinism check in
// selftest.mjs always builds the full plan.
export function buildPlan({ seed = 1, until = DEFAULT_UNTIL, only } = {}) {
  const ctx = buildContext({ seed, until });
  const wanted = only ? only.split(',').map((s) => s.trim()).filter(Boolean) : SECTION_ORDER;
  for (const name of wanted) {
    if (!SECTION_ORDER.includes(name)) {
      throw new Error(`بخش ناشناخته در --only: ${name}`);
    }
  }
  const furthest = Math.max(...wanted.map((name) => SECTION_ORDER.indexOf(name)));
  const plan = {};
  for (let i = 0; i <= furthest; i += 1) {
    const name = SECTION_ORDER[i];
    plan[name] = SECTIONS[name].build(ctx, plan);
  }
  return { ctx: { seed, until }, plan, sections: wanted };
}

// `sections` (defaults to everything in `plan`) restricts which section's
// counts are reported — so `--only crm` doesn't also print accounts/items
// counts that were only built in memory for crm to reference.
export function countsOf(plan, sections = Object.keys(plan)) {
  const counts = {};
  if (sections.includes('coa') && plan.coa) counts.accounts = plan.coa.groups.length + plan.coa.leaves.length;
  if (sections.includes('masters') && plan.masters) {
    counts.items = plan.masters.items.length;
    counts.customers = plan.masters.customers.length;
    counts.suppliers = plan.masters.suppliers.length;
  }
  if (sections.includes('accounting') && plan.accounting) {
    counts.journalEntries = plan.accounting.journalEntries.length;
    counts.salesInvoices = plan.accounting.salesInvoices.length;
    counts.purchaseInvoices = plan.accounting.purchaseInvoices.length;
    counts.creditNotes = plan.accounting.creditNotes.length;
    counts.paymentEntries = plan.accounting.paymentEntries.length;
  }
  if (sections.includes('crm') && plan.crm) {
    counts.leads = plan.crm.leads.length;
    counts.deals = plan.crm.deals.length;
    counts.wonChains = plan.crm.wonChains.length;
  }
  if (sections.includes('misc') && plan.misc) {
    counts.workOrders = plan.misc.workOrders.length;
    counts.projects = plan.misc.projects.length;
    counts.employees = plan.misc.employees.length;
  }
  return counts;
}
