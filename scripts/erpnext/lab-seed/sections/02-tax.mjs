// scripts/erpnext/lab-seed/sections/02-tax.mjs
//
// Section 2 — VAT. Assumption written down per the card: Iran's current
// combined rate is modelled as two separate rows — 9% ارزش افزوده (VAT
// proper) and 1% عوارض (municipal duty) — posting to the two separate
// accounts section 1 created (vatOutput/vatInput for sales/purchase, duties
// shares the output side since the duty is collected the same way VAT is).
// One Item Tax Template marks the one exempt line (education service) back
// down to 0%, which is the standard ERPNext way to override a template's
// rate per item.

import { realAccountName } from './01-coa.mjs';

export const VAT_RATE = 9;
export const DUTY_RATE = 1;
export const TEMPLATE_TITLE = 'ارزش افزوده ۱۰٪';
export const EXEMPT_TEMPLATE_TITLE = 'معاف از ارزش افزوده (خدمات آموزشی)';

// `account` here stays a *role* key (not a Link value) — build() is offline
// and doesn't know the company abbr yet; apply() resolves role ->
// realAccountName right before sending each row, same split 01-coa.mjs uses.
export function build(ctx, plan) {
  const salesRows = [
    { account: 'vatOutput', rate: VAT_RATE, description: 'ارزش افزوده ۹٪' },
    { account: 'duties', rate: DUTY_RATE, description: 'عوارض ۱٪' },
  ];
  const purchaseRows = [
    { account: 'vatInput', rate: VAT_RATE, description: 'ارزش افزوده ۹٪ (خرید)' },
    { account: 'duties', rate: DUTY_RATE, description: 'عوارض ۱٪ (خرید)' },
  ];
  return {
    salesTemplate: { title: TEMPLATE_TITLE, rows: salesRows },
    purchaseTemplate: { title: TEMPLATE_TITLE, rows: purchaseRows },
    exemptItemTaxTemplate: { title: EXEMPT_TEMPLATE_TITLE, account: 'vatOutput', rate: 0 },
    totalRate: VAT_RATE + DUTY_RATE,
  };
}

async function ensureTemplate(client, doctype, template, companyName, abbr, byRole, dryRun, lines) {
  const { data: list } = await client.getList(doctype, {
    filters: [['title', '=', template.title], ['company', '=', companyName]],
    fields: ['name'],
  });
  if (Array.isArray(list) && list.length > 0) {
    lines.push(`ok ${doctype} ${template.title}`);
    return 0;
  }
  if (!dryRun) {
    await client.createDoc(doctype, {
      title: template.title,
      company: companyName,
      taxes: template.rows.map((r) => ({
        charge_type: 'On Net Total',
        account_head: realAccountName(byRole[r.account], abbr),
        description: r.description,
        rate: r.rate,
      })),
    });
  }
  lines.push(`create ${doctype} ${template.title}`);
  return 1;
}

export async function apply(ctx, plan, client, dryRun, lines) {
  const companyName = plan.setup.company.name;
  const abbr = plan.setup.company.abbr;
  const { byRole } = plan.coa;
  let changes = 0;
  changes += await ensureTemplate(client, 'Sales Taxes and Charges Template', plan.tax.salesTemplate, companyName, abbr, byRole, dryRun, lines);
  changes += await ensureTemplate(client, 'Purchase Taxes and Charges Template', plan.tax.purchaseTemplate, companyName, abbr, byRole, dryRun, lines);

  const exempt = plan.tax.exemptItemTaxTemplate;
  const { data: list } = await client.getList('Item Tax Template', {
    filters: [['title', '=', exempt.title], ['company', '=', companyName]],
    fields: ['name'],
  });
  if (Array.isArray(list) && list.length > 0) {
    lines.push(`ok Item Tax Template ${exempt.title}`);
  } else {
    if (!dryRun) {
      await client.createDoc('Item Tax Template', {
        title: exempt.title,
        company: companyName,
        taxes: [{ tax_type: realAccountName(byRole[exempt.account], abbr), tax_rate: exempt.rate }],
      });
    }
    lines.push(`create Item Tax Template ${exempt.title}`);
    changes += 1;
  }
  return { changes, lines };
}
