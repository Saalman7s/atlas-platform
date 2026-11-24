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
  const desired = plan.setup;
  let changes = 0;

  const { data: companies } = await client.getList('Company', {
    filters: [['name', '=', COMPANY_NAME]],
    fields: ['name'],
  });
  const hasCompany = Array.isArray(companies) && companies.length > 0;

  if (hasCompany) {
    lines.push(`ok Company ${COMPANY_NAME}`);
  } else if (dryRun) {
    lines.push(`run setup_wizard.setup_complete (${COMPANY_NAME}, FY ${desired.fiscalYear.name})`);
    changes += 1;
  } else {
    // setup_complete is one-shot per site: if a previous run (e.g. CORE
    // finishing the wizard first) already completed it with a different
    // company, retrying the wizard would fail. Detect that case and create
    // our company directly instead, make it the default, and drop whatever
    // default company the wizard left behind if it never posted anything.
    const { data: sysSettings } = await client.getDoc('System Settings', 'System Settings');
    const wizardAlreadyRun = Number(sysSettings?.setup_complete) === 1;

    if (!wizardAlreadyRun) {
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
    } else {
      await client.createDoc('Company', {
        company_name: desired.company.name,
        abbr: desired.company.abbr,
        default_currency: desired.company.currency,
        country: desired.company.country,
      });
      lines.push(`create Company ${COMPANY_NAME} (ویزارد قبلاً با شرکت دیگری اجرا شده بود)`);
      await client.updateDoc('Global Defaults', 'Global Defaults', { default_company: desired.company.name });
      lines.push(`update Global Defaults.default_company -> ${COMPANY_NAME}`);

      const { data: others } = await client.getList('Company', {
        filters: [['name', '!=', COMPANY_NAME]],
        fields: ['name'],
      });
      for (const other of others ?? []) {
        const { data: txCount } = await client.request('GET', '/api/method/frappe.client.get_count', {
          query: { doctype: 'GL Entry', filters: JSON.stringify([['company', '=', other.name]]) },
        });
        if (Number(txCount) === 0) {
          await client.request('DELETE', `/api/resource/Company/${encodeURIComponent(other.name)}`);
          lines.push(`delete Company ${other.name} (شرکت پیش‌فرض خالی، بی تراکنش)`);
        } else {
          lines.push(`keep Company ${other.name} (${txCount} تراکنش دارد)`);
        }
      }
    }
    changes += 1;
  }

  // The setup wizard names the Fiscal Year it creates from the dates we
  // give it (e.g. "2026-2027"), ignoring the name we want ("1405"), and
  // Frappe refuses frappe.client.rename_doc on Fiscal Year ("not allowed
  // to be renamed") — so find it by start date, delete it, and recreate
  // under the right name. Safe only while nothing links to it yet (true
  // right after the wizard runs); if a later run ever finds the wizard's
  // Fiscal Year already in use, the delete fails loudly rather than
  // silently leaving the wrong name.
  const { status: fyStatus } = await client.getDoc('Fiscal Year', desired.fiscalYear.name);
  if (fyStatus === 404) {
    if (dryRun) {
      lines.push(`ensure Fiscal Year ${desired.fiscalYear.name}`);
      changes += 1;
    } else {
      const { data: candidates } = await client.getList('Fiscal Year', {
        filters: [['year_start_date', '=', desired.fiscalYear.start]],
        fields: ['name'],
      });
      const existingFy = Array.isArray(candidates) && candidates.length > 0 ? candidates[0].name : undefined;
      if (existingFy) {
        await client.request('DELETE', `/api/resource/Fiscal%20Year/${encodeURIComponent(existingFy)}`);
        await client.createDoc('Fiscal Year', {
          year: desired.fiscalYear.name,
          year_start_date: desired.fiscalYear.start,
          year_end_date: desired.fiscalYear.end,
        });
        lines.push(`recreate Fiscal Year ${existingFy} -> ${desired.fiscalYear.name}`);
      } else {
        await client.createDoc('Fiscal Year', {
          year: desired.fiscalYear.name,
          year_start_date: desired.fiscalYear.start,
          year_end_date: desired.fiscalYear.end,
        });
        lines.push(`create Fiscal Year ${desired.fiscalYear.name}`);
      }
      changes += 1;
    }
  } else {
    lines.push(`ok Fiscal Year ${desired.fiscalYear.name}`);
  }

  const { status: curStatus, data: currency } = await client.getDoc('Currency', 'IRR');
  const want = desired.currencyIRR;
  const curChanged = curStatus === 404 || currency?.number_format !== want.number_format || Number(currency?.fraction_units) !== want.fraction_units;
  if (curChanged) {
    if (!dryRun) await client.updateDoc('Currency', 'IRR', want);
    lines.push('update Currency IRR');
    changes += 1;
  } else {
    lines.push('ok Currency IRR');
  }

  return { changes, lines };
}
