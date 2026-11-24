// scripts/erpnext/lab-seed/sections/01-coa.mjs
//
// Section 1 — Iranian chart of accounts. Decision (per the card, written
// down here because it has to be written somewhere): the five ERPNext
// standard roots (Application of Funds (Assets), Source of Funds
// (Liabilities), Equity, Income, Expenses) are left as the Standard CoA
// creates them — renaming roots breaks ERPNext's own root_type bookkeeping.
// Everything the card actually asked to be Persian — the eight group
// accounts and every leaf below them — is added fresh under those roots,
// and the leaves are wired up as the company's default accounts
// (default_cash_account, default_receivable_account, ...). The result a
// user sees in the UI is a Persian tree two levels down; only the five root
// labels stay English. If that is wrong for the lab, flip it in this file
// before the live card runs — it is the one subjective call in this module.

export const BANKS = [
  { key: 'bank-melat', name: 'بانک ملت', iban: 'IR000001000000000000001' },
  { key: 'bank-melli', name: 'بانک ملی ایران', iban: 'IR000002000000000000002' },
  { key: 'bank-pasargad', name: 'بانک پاسارگاد', iban: 'IR000003000000000000003' },
];

export const GROUPS = [
  { key: 'current-assets', name: 'دارایی‌های جاری', rootType: 'Asset', number: '11' },
  { key: 'non-current-assets', name: 'دارایی‌های غیرجاری', rootType: 'Asset', number: '12' },
  { key: 'current-liabilities', name: 'بدهی‌های جاری', rootType: 'Liability', number: '21' },
  { key: 'non-current-liabilities', name: 'بدهی‌های غیرجاری', rootType: 'Liability', number: '22' },
  { key: 'equity', name: 'حقوق مالکانه', rootType: 'Equity', number: '30' },
  { key: 'operating-income', name: 'درآمد عملیاتی', rootType: 'Income', number: '41' },
  { key: 'non-operating-income', name: 'درآمد غیرعملیاتی', rootType: 'Income', number: '42' },
  { key: 'cogs', name: 'بهای تمام‌شده', rootType: 'Expense', number: '51' },
  { key: 'admin-expenses', name: 'هزینه‌های اداری', rootType: 'Expense', number: '52' },
  { key: 'selling-expenses', name: 'هزینه‌های فروش', rootType: 'Expense', number: '53' },
  { key: 'financial-expenses', name: 'هزینه‌های مالی', rootType: 'Expense', number: '54' },
];

// `role` is the stable handle other sections (tax templates, accounting,
// item defaults) use to look an account up — never by Persian name/number.
export const LEAVES = [
  { key: 'cash', role: 'cash', name: 'صندوق', number: '1101', group: 'current-assets', accountType: 'Cash' },
  ...BANKS.map((b, i) => ({ key: b.key, role: b.key, name: b.name, number: `110${2 + i}`, group: 'current-assets', accountType: 'Bank' })),
  { key: 'trade-receivable', role: 'receivable', name: 'حساب‌های دریافتنی تجاری', number: '1110', group: 'current-assets', accountType: 'Receivable' },
  { key: 'notes-receivable', role: 'notesReceivable', name: 'اسناد دریافتنی (چک‌های دریافتی)', number: '1111', group: 'current-assets', accountType: 'Receivable' },
  { key: 'notes-in-clearing', role: 'notesInClearing', name: 'اسناد در جریان وصول', number: '1112', group: 'current-assets', accountType: 'Bank' },
  { key: 'inventory', role: 'inventory', name: 'موجودی کالا', number: '1120', group: 'current-assets', accountType: 'Stock' },
  { key: 'prepayments', role: 'prepayments', name: 'پیش‌پرداخت‌ها', number: '1130', group: 'current-assets', accountType: 'Chargeable' },
  { key: 'vat-input', role: 'vatInput', name: 'ارزش افزوده خرید', number: '1140', group: 'current-assets', accountType: 'Tax' },

  { key: 'trade-payable', role: 'payable', name: 'حساب‌های پرداختنی تجاری', number: '2110', group: 'current-liabilities', accountType: 'Payable' },
  { key: 'notes-payable', role: 'notesPayable', name: 'اسناد پرداختنی (چک‌های پرداختی)', number: '2111', group: 'current-liabilities', accountType: 'Payable' },
  { key: 'vat-output', role: 'vatOutput', name: 'ارزش افزوده فروش', number: '2120', group: 'current-liabilities', accountType: 'Tax' },
  { key: 'duties', role: 'duties', name: 'عوارض', number: '2121', group: 'current-liabilities', accountType: 'Tax' },
  { key: 'payroll-payable', role: 'payrollPayable', name: 'حقوق و دستمزد پرداختنی', number: '2130', group: 'current-liabilities', accountType: 'Payable' },
  { key: 'insurance-payable', role: 'insurancePayable', name: 'بیمه پرداختنی', number: '2131', group: 'current-liabilities', accountType: 'Payable' },

  { key: 'capital', role: 'capital', name: 'سرمایه', number: '3100', group: 'equity', accountType: 'Equity' },
  { key: 'retained-earnings', role: 'retainedEarnings', name: 'سود انباشته', number: '3200', group: 'equity', accountType: 'Equity' },

  { key: 'sales-goods', role: 'salesGoods', name: 'فروش کالا', number: '4110', group: 'operating-income', accountType: 'Income Account' },
  { key: 'sales-services', role: 'salesServices', name: 'فروش خدمات', number: '4120', group: 'operating-income', accountType: 'Income Account' },
  { key: 'sales-discounts', role: 'salesDiscounts', name: 'تخفیفات', number: '4190', group: 'operating-income', accountType: 'Income Account' },

  { key: 'cogs-goods', role: 'cogsGoods', name: 'بهای تمام‌شده‌ی کالای فروش‌رفته', number: '5100', group: 'cogs', accountType: 'Cost of Goods Sold' },

  { key: 'exp-salary', role: 'expSalary', name: 'هزینه‌ی حقوق', number: '5210', group: 'admin-expenses', accountType: 'Expense Account' },
  { key: 'exp-rent', role: 'expRent', name: 'هزینه‌ی اجاره', number: '5220', group: 'admin-expenses', accountType: 'Expense Account' },
  { key: 'exp-utilities', role: 'expUtilities', name: 'هزینه‌ی آب‌وبرق', number: '5230', group: 'admin-expenses', accountType: 'Expense Account' },
  { key: 'exp-depreciation', role: 'expDepreciation', name: 'هزینه‌ی استهلاک', number: '5240', group: 'admin-expenses', accountType: 'Depreciation' },

  { key: 'exp-freight', role: 'expFreight', name: 'هزینه‌ی حمل', number: '5310', group: 'selling-expenses', accountType: 'Expense Account' },
  { key: 'exp-advertising', role: 'expAdvertising', name: 'هزینه‌ی تبلیغات', number: '5320', group: 'selling-expenses', accountType: 'Expense Account' },

  { key: 'exp-bank-fee', role: 'expBankFee', name: 'کارمزد بانکی', number: '5410', group: 'financial-expenses', accountType: 'Expense Account' },
];

export function build() {
  const byRole = {};
  for (const leaf of LEAVES) byRole[leaf.role] = leaf;
  return { groups: GROUPS, leaves: LEAVES, banks: BANKS, byRole };
}

// account_name as ERPNext stores it once a company abbr is appended.
export function accountFullName(name, companyAbbr) {
  return `${name} - ${companyAbbr}`;
}

export async function apply(ctx, plan, client, dryRun, lines) {
  const abbr = plan.setup.company.abbr;
  const companyName = plan.setup.company.name;
  let changes = 0;

  const rootFor = {
    Asset: 'Application Of Funds (Assets)',
    Liability: 'Source Of Funds (Liabilities)',
    Equity: 'Equity',
    Income: 'Income',
    Expense: 'Expenses',
  };

  for (const group of plan.coa.groups) {
    const accountName = accountFullName(group.name, abbr);
    const { data: list } = await client.getList('Account', {
      filters: [['account_name', '=', group.name], ['company', '=', companyName]],
      fields: ['name'],
    });
    if (Array.isArray(list) && list.length > 0) {
      lines.push(`ok Account ${group.name}`);
      continue;
    }
    if (!dryRun) {
      await client.createDoc('Account', {
        account_name: group.name,
        account_number: group.number,
        company: companyName,
        is_group: 1,
        root_type: group.rootType,
        parent_account: accountFullName(rootFor[group.rootType], abbr),
      });
    }
    lines.push(`create Account ${group.name}`);
    changes += 1;
  }

  for (const leaf of plan.coa.leaves) {
    const group = plan.coa.groups.find((g) => g.key === leaf.group);
    const { data: list } = await client.getList('Account', {
      filters: [['account_name', '=', leaf.name], ['company', '=', companyName]],
      fields: ['name'],
    });
    if (Array.isArray(list) && list.length > 0) {
      lines.push(`ok Account ${leaf.name}`);
      continue;
    }
    if (!dryRun) {
      await client.createDoc('Account', {
        account_name: leaf.name,
        account_number: leaf.number,
        company: companyName,
        is_group: 0,
        root_type: group.rootType,
        account_type: leaf.accountType,
        parent_account: accountFullName(group.name, abbr),
      });
    }
    lines.push(`create Account ${leaf.name}`);
    changes += 1;
  }

  for (const bank of plan.coa.banks) {
    const { status } = await client.getDoc('Bank', bank.name);
    if (status === 404) {
      if (!dryRun) await client.createDoc('Bank', { bank_name: bank.name });
      lines.push(`create Bank ${bank.name}`);
      changes += 1;
    } else {
      lines.push(`ok Bank ${bank.name}`);
    }
    const accName = accountFullName(bank.name, abbr);
    const { data: baList } = await client.getList('Bank Account', {
      filters: [['account_name', '=', bank.name], ['company', '=', companyName]],
      fields: ['name'],
    });
    if (Array.isArray(baList) && baList.length > 0) {
      lines.push(`ok Bank Account ${bank.name}`);
    } else {
      if (!dryRun) {
        await client.createDoc('Bank Account', {
          account_name: bank.name,
          bank: bank.name,
          company: companyName,
          account: accName,
          iban: bank.iban,
          is_company_account: 1,
        });
      }
      lines.push(`create Bank Account ${bank.name}`);
      changes += 1;
    }
  }

  return { changes, lines };
}
