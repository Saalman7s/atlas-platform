// scripts/erpnext/lab-seed/sections/00-setup.mjs
//
// Section 0 — one-time site setup: finish ERPNext's setup wizard (country,
// currency, timezone, language, fake company, FY 1405) if it has not run
// yet, then fix up Currency/System Settings precision. Pure and idempotent:
// build() only describes the desired state; apply() checks what is already
// there before writing anything.

import { FY_START, FY_END } from '../jalali.mjs';

export const COMPANY_NAME = 'شرکت نمونه‌ی آتیلا تجارت پارس';
export const COMPANY_ABBR = 'ATP';

export function build() {
  return {
    company: { name: COMPANY_NAME, abbr: COMPANY_ABBR, country: 'Iran', currency: 'IRR' },
    fiscalYear: { name: '1405', start: FY_START, end: FY_END },
    systemSettings: {
      country: 'Iran',
      currency: 'IRR',
      time_zone: 'Asia/Tehran',
      language: 'fa',
      date_format: 'yyyy-mm-dd',
      float_precision: 0,
      currency_precision: 0,
    },
    currencyIRR: {
      fraction: 'ریال', // Rial has no official fractional sub-unit in daily use
      fraction_units: 0,
      number_format: '#,###',
      symbol: 'ریال',
      smallest_currency_fraction_value: 1,
    },
  };
}

export async function apply(ctx, plan, client, dryRun, lines) {
  const { data: companies } = await client.getList('Company', {
    filters: [['name', '=', COMPANY_NAME]],
    fields: ['name'],
  });
  const hasCompany = Array.isArray(companies) && companies.length > 0;
  if (hasCompany) {
    lines.push(`ok Company ${COMPANY_NAME}`);
  } else if (dryRun) {
    lines.push(`run setup_wizard.setup_complete (${COMPANY_NAME}, FY 1405)`);
  } else {
    const desired = plan.setup;
    await client.request('POST', '/api/method/frappe.desk.page.setup_wizard.setup_wizard.setup_complete', {
      body: {
        args: JSON.stringify({
          country: desired.company.country,
          currency: desired.company.currency,
          timezone: desired.systemSettings.time_zone,
          language: desired.systemSettings.language,
          company_name: desired.company.name,
          company_abbr: desired.company.abbr,
          fy_start_date: desired.fiscalYear.start,
          fy_end_date: desired.fiscalYear.end,
          chart_of_accounts: 'Standard',
        }),
      },
    });
    lines.push(`create Company ${COMPANY_NAME}`);
  }

  const { status: curStatus, data: currency } = await client.getDoc('Currency', 'IRR');
  const want = plan.setup.currencyIRR;
  const curChanged = curStatus === 404 || currency?.number_format !== want.number_format || Number(currency?.fraction_units) !== want.fraction_units;
  if (curChanged) {
    if (!dryRun) await client.updateDoc('Currency', 'IRR', want);
    lines.push('update Currency IRR');
  } else {
    lines.push('ok Currency IRR');
  }

  return { changes: hasCompany ? 0 : 1, lines };
}
