// scripts/erpnext/lab-seed/sections/05-crm.mjs
//
// Section 5 — Frappe CRM demo data. Doctype/field names below were read
// from a shallow clone of frappe/crm pinned to the v16-matching tag
// (/home/saeed/.claude-redman/jobs/e67022eb/tmp/crm-v16, read-only, not
// committed here) — not guessed. Key facts that drove this file:
//
//  - CRM Lead / CRM Deal have no free-text remarks field; `mobile_no` is the
//    one field this seed can make deterministically unique per row, so it
//    is the idempotency lookup key for both (never the autoname `name`,
//    which is a `CRM-LEAD-.YYYY.-` series and tells you nothing about
//    content).
//  - Default CRM Lead Status values (install.py:add_default_lead_statuses):
//    New, Contacted, Nurture, Qualified, Converted, Unqualified, Junk.
//    Default CRM Deal Status values (add_default_deal_statuses):
//    Qualification, Demo/Making, Proposal/Quotation, Negotiation,
//    Ready to Close, Won, Lost — this is the card's "Qualification…Won/Lost"
//    span, used as-is (no new statuses invented).
//  - Lead -> Deal conversion is the whitelisted
//    crm.fcrm.doctype.crm_lead.crm_lead.convert_to_deal(lead, if_converted)
//    method; `if_converted="Return Existing"` is what the docstring calls
//    out as the idempotent-retry mode, so apply() uses that, never "Create".
//  - CRM Lead Source / CRM Industry are plain Link-target doctypes seeded in
//    English by install.py; the card's five Persian sources
//    (نمایشگاه/وب‌سایت/معرفی/تماس سرد/اینستاگرام) and the Persian industries
//    in fake-data.mjs do not exist yet on a fresh site and apply() creates
//    them — this needs confirming on a live site (README "برای اجرای زنده
//    بسنج").
//
// The ERPNext <-> CRM Won-deal chain (quotation/SO/DN/SI) is modelled as
// plain data here; whether Frappe CRM's own ERPNext integration can create
// that chain for us on erp-lab, or whether it has to be done by calling
// ERPNext's REST API directly and then noting the link back on the Deal,
// is exactly the kind of thing that needs a live site — also listed in
// README.

import { randInt, pick } from '../rng.mjs';
import {
  fakeFullName, fakeCompanyName, fakeMobile, fakeEmail, INDUSTRIES, LEAD_SOURCES,
} from '../fake-data.mjs';
import { isoAddDays, FY_START } from '../jalali.mjs';

export const LEAD_STATUSES = ['New', 'Contacted', 'Nurture', 'Qualified', 'Converted', 'Unqualified', 'Junk'];
export const DEAL_STATUSES = [
  { name: 'Qualification', probability: 10 },
  { name: 'Demo/Making', probability: 25 },
  { name: 'Proposal/Quotation', probability: 50 },
  { name: 'Negotiation', probability: 70 },
  { name: 'Ready to Close', probability: 90 },
  { name: 'Won', probability: 100 },
  { name: 'Lost', probability: 0 },
];
export const SALES_OWNERS = ['sales1@example.ir', 'sales2@example.ir', 'sales3@example.ir'];

export const LEAD_COUNT = 90;
export const DEAL_COUNT = 48;
export const WON_CHAIN_COUNT = 10;

function uniqueOrgName(rng, used) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const name = fakeCompanyName(rng, pick);
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
  const name = `${fakeCompanyName(rng, pick)} ${used.size}`;
  used.add(name);
  return name;
}

function buildLeads(rng, usedOrgs) {
  const leads = [];
  for (let n = 1; n <= LEAD_COUNT; n += 1) {
    const person = fakeFullName(rng, pick);
    const organization = uniqueOrgName(rng, usedOrgs);
    leads.push({
      key: `LABSEED:lead:${n}`,
      firstName: person.first,
      lastName: person.last,
      gender: person.gender,
      organization,
      mobile: fakeMobile(randInt, 9000 + n),
      email: fakeEmail('lead', n),
      industry: pick(rng, INDUSTRIES),
      source: pick(rng, LEAD_SOURCES),
      status: pick(rng, LEAD_STATUSES),
      owner: pick(rng, SALES_OWNERS),
      createdOn: isoAddDays(FY_START, randInt(rng, 5, 240)),
    });
  }
  return leads;
}

function buildDeals(rng, leads, customers, items, usedOrgs) {
  const deals = [];
  // First WON_CHAIN_COUNT deals are forced Won with a full document chain,
  // each tied to a distinct existing masters.customer so the chain's Sales
  // Invoice posts against a real idempotent Customer this plan already owns.
  for (let n = 1; n <= WON_CHAIN_COUNT; n += 1) {
    const customer = customers[(n * 7) % customers.length];
    const lineItems = Array.from({ length: randInt(rng, 1, 3) }, () => {
      const item = pick(rng, items);
      const qty = randInt(rng, 1, 8);
      return { itemCode: item.code, itemName: item.name, qty, rate: item.sellingRate, amount: qty * item.sellingRate };
    });
    const total = lineItems.reduce((s, l) => s + l.amount, 0);
    const quotationDate = isoAddDays(FY_START, randInt(rng, 20, 200));
    deals.push({
      key: `LABSEED:deal:${n}`,
      organization: customer.companyName,
      status: 'Won',
      probability: 100,
      owner: pick(rng, SALES_OWNERS),
      dealValue: total,
      contact: fakeFullName(rng, pick),
      chain: {
        customerKey: customer.key,
        customerName: customer.companyName,
        items: lineItems,
        total,
        quotationDate,
        quotationKey: `LABSEED:quotation:${n}`,
        salesOrderDate: isoAddDays(quotationDate, randInt(rng, 2, 10)),
        salesOrderKey: `LABSEED:so:${n}`,
        deliveryDate: isoAddDays(quotationDate, randInt(rng, 11, 20)),
        deliveryNoteKey: `LABSEED:dn:${n}`,
        invoiceDate: isoAddDays(quotationDate, randInt(rng, 21, 25)),
        salesInvoiceKey: `LABSEED:si-won:${n}`,
        paymentDate: isoAddDays(quotationDate, randInt(rng, 26, 40)),
        paymentKey: `LABSEED:pe-won:${n}`,
      },
    });
  }
  for (let n = WON_CHAIN_COUNT + 1; n <= DEAL_COUNT; n += 1) {
    const status = pick(rng, DEAL_STATUSES);
    const organization = uniqueOrgName(rng, usedOrgs);
    deals.push({
      key: `LABSEED:deal:${n}`,
      organization,
      status: status.name,
      probability: status.probability,
      owner: pick(rng, SALES_OWNERS),
      dealValue: randInt(rng, 50000000, 1500000000),
      contact: fakeFullName(rng, pick),
      chain: null,
    });
  }
  return deals;
}

export function build(ctx, plan) {
  const { rng } = ctx;
  const usedOrgs = new Set();
  const leads = buildLeads(rng, usedOrgs);
  const deals = buildDeals(rng, leads, plan.masters.customers, plan.masters.items, usedOrgs);
  const wonChains = deals.filter((d) => d.chain);

  // Notes/calls/tasks "for some" of them, per the card — every 4th/5th/6th
  // lead or deal, deterministic and cheap to extend later.
  const notes = leads.filter((_, i) => i % 4 === 0).map((lead, i) => ({
    key: `LABSEED:note:${i + 1}`,
    referenceDoctype: 'CRM Lead',
    referenceKey: lead.key,
    title: 'یادداشت پیگیری',
    content: `پیگیری با ${lead.firstName} ${lead.lastName} از ${lead.organization}.`,
  }));
  const callLogs = leads.filter((_, i) => i % 5 === 0).map((lead, i) => ({
    key: `LABSEED:call:${i + 1}`,
    referenceDoctype: 'CRM Lead',
    referenceKey: lead.key,
    type: i % 2 === 0 ? 'Outgoing' : 'Incoming',
    status: 'Completed',
    durationSec: randInt(rng, 60, 900),
  }));
  const tasks = deals.filter((_, i) => i % 6 === 0).map((deal, i) => ({
    key: `LABSEED:task:${i + 1}`,
    referenceDoctype: 'CRM Deal',
    referenceKey: deal.key,
    title: 'پیگیری پیشنهاد قیمت',
    status: pick(rng, ['Backlog', 'Todo', 'In Progress', 'Done']),
    dueDate: isoAddDays(FY_START, randInt(rng, 30, 250)),
  }));

  return {
    salesOwners: SALES_OWNERS,
    leadStatuses: LEAD_STATUSES,
    dealStatuses: DEAL_STATUSES,
    leads,
    deals,
    organizations: [...usedOrgs].map((name) => ({ name })),
    wonChains,
    notes,
    callLogs,
    tasks,
  };
}

export async function apply(ctx, plan, client, dryRun, lines) {
  // See the module header: doctype/field names are read from the frappe/crm
  // v16 source, but creating them against a real site is the next card's
  // job. Kept here as a thin, honest progress line rather than untested
  // REST payload guesses for CRM Lead/Deal/Organization/Contact/Note/Task.
  lines.push(`skip crm apply (live run is a later card) — ${plan.crm.leads.length} leads, ${plan.crm.deals.length} deals, ${plan.crm.wonChains.length} won chains planned`);
  return { changes: 0, lines };
}
