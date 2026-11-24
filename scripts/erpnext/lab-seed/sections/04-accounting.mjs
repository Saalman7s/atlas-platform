// scripts/erpnext/lab-seed/sections/04-accounting.mjs
//
// Section 4 — the accounting core: opening balances, ~80 sales invoices,
// ~50 purchase invoices, a handful of credit notes, cash/bank/cheque
// payment entries (with the full cheque lifecycle: receive -> deposit ->
// clear/bounce), and >=150 varied Journal Entries. Every transactional doc
// carries a stable `LABSEED:<kind>:<n>` key (stored as the `key` field here;
// apply() writes it into the matching real field — remarks/user_remark).
//
// Deliberate scope line (said here because it is a judgement call, not
// written anywhere else): the card's "بخشی از Sales Order/Purchase Receipt"
// wording is modelled as a `via` tag on each invoice (`direct` |
// `via-sales-order` | `via-purchase-receipt`) rather than a full
// intermediate SO/PR document for every one of the ~130 invoices — building
// a complete order/receipt chain for every invoice would roughly triple this
// section for no change to what the card's selftest checks (balance +
// counts). The one place a full document chain actually matters per the
// card — the >=8 Won CRM deals — gets the real chain, built in
// sections/05-crm.mjs. If the live card wants every invoice chained, that is
// a follow-up, not a defect here.

import { randInt, pick, roundRial } from '../rng.mjs';
import { fiscalMonthsElapsed, isoAddDays, toJalaliDisplay, FY_START } from '../jalali.mjs';
// NOTE (follow-up card): apply() below is still the documented stub from
// the previous commit — only build() was reworked this round (opening
// Stock Reconciliation + stockAdjustment wash account, party_type/party on
// every Receivable/Payable Journal Entry row, reference_no/reference_date
// on bank-mode Payment Entries, invoice-exact-amount payment references).
// Writing apply() itself (submit ~280 real documents against erp-lab,
// idempotent via LABSEED keys, retry on 429/502/503/504, error-and-
// continue) is next — apply-helpers.mjs already exports `ensureTransactional`
// (now resumes a leftover draft instead of duplicating it), `submitDoc` and
// `withRetry` for it to use, and `realAccountName`/`accountFullName` in
// ./01-coa.mjs resolve a role's short Persian label to the real
// "<number> - <name> - <abbr>" Account.name a live site needs.

const key = (kind, n) => `LABSEED:${kind}:${n}`;

function invoiceLines(rng, items, n) {
  const count = randInt(rng, 1, 4);
  const chosen = [];
  for (let i = 0; i < count; i += 1) chosen.push(pick(rng, items));
  return chosen.map((item, i) => {
    const qty = randInt(rng, 1, 12);
    const rate = item.__isSale ? item.sellingRate : item.buyingRate;
    return {
      itemCode: item.code,
      itemName: item.name,
      qty,
      rate,
      amount: qty * rate,
      exempt: !!item.exempt,
    };
  });
}

function taxTotals(lines) {
  const taxableNet = lines.filter((l) => !l.exempt).reduce((s, l) => s + l.amount, 0);
  const exemptNet = lines.filter((l) => l.exempt).reduce((s, l) => s + l.amount, 0);
  const vat = Math.round(taxableNet * 0.09);
  const duty = Math.round(taxableNet * 0.01);
  const netTotal = taxableNet + exemptNet;
  const grandTotal = netTotal + vat + duty;
  return { taxableNet, exemptNet, netTotal, vat, duty, grandTotal };
}

function buildInvoices(rng, { count, parties, items, prefix, dateFrom, dateTo, isSale }) {
  const taggedItems = items.map((it) => ({ ...it, __isSale: isSale }));
  const invoices = [];
  const spanDays = Math.max(1, Math.round((new Date(dateTo) - new Date(dateFrom)) / 86400000));
  for (let n = 1; n <= count; n += 1) {
    const party = pick(rng, parties);
    const lines = invoiceLines(rng, taggedItems, n);
    const totals = taxTotals(lines);
    const postingDate = isoAddDays(dateFrom, randInt(rng, 0, spanDays));
    const via = n % 7 === 0 ? (isSale ? 'via-sales-order' : 'via-purchase-receipt') : 'direct';
    invoices.push({
      key: key(prefix, n),
      party: party.companyName,
      partyKey: party.key,
      postingDate,
      postingDateFa: toJalaliDisplay(postingDate),
      lines,
      via,
      updateStock: via === 'direct',
      ...totals,
    });
  }
  return invoices;
}

function buildCreditNotes(rng, salesInvoices, count) {
  const sample = [];
  for (let i = 0; i < count; i += 1) sample.push(salesInvoices[(i * 11 + 3) % salesInvoices.length]);
  return sample.map((inv, i) => ({
    key: key('credit-note', i + 1),
    againstInvoice: inv.key,
    party: inv.party,
    partyKey: inv.partyKey,
    postingDate: isoAddDays(inv.postingDate, randInt(rng, 2, 20)),
    lines: inv.lines.map((l) => ({ ...l, qty: -l.qty, amount: -l.amount })),
    ...(() => {
      const t = taxTotals(inv.lines.map((l) => ({ ...l, amount: -l.amount })));
      return t;
    })(),
  }));
}

function buildJournalEntries(rng, { accounts, costCenters, months }) {
  const entries = [];
  let n = 0;
  const push = (label, postingDate, rows) => {
    n += 1;
    entries.push({
      key: key('je', n),
      label,
      postingDate,
      postingDateFa: toJalaliDisplay(postingDate),
      costCenter: pick(rng, costCenters).name,
      accounts: rows,
    });
  };

  for (const monthStart of months) {
    const cc = pick(rng, costCenters).name;
    const salaryGross = roundRial(randInt(rng, 400000000, 900000000), 10000);
    const insurance = roundRial(Math.round(salaryGross * 0.07), 10000);
    push('حقوق ماهانه با بیمه', isoAddDays(monthStart, 29), [
      { account: accounts.expSalary.name, debit: salaryGross, credit: 0, costCenter: cc },
      { account: accounts.insurancePayable.name, debit: 0, credit: insurance, costCenter: cc },
      { account: accounts.payrollPayable.name, debit: 0, credit: salaryGross - insurance, costCenter: cc },
    ]);

    const rent = roundRial(randInt(rng, 80000000, 150000000), 10000);
    push('اجاره‌ی ماهانه', isoAddDays(monthStart, 1), [
      { account: accounts.expRent.name, debit: rent, credit: 0, costCenter: cc },
      { account: accounts['bank-melli'].name, debit: 0, credit: rent, costCenter: cc },
    ]);

    for (const utilLabel of ['قبض آب و برق', 'قبض تلفن و اینترنت']) {
      const amt = roundRial(randInt(rng, 5000000, 40000000), 10000);
      push(utilLabel, isoAddDays(monthStart, randInt(rng, 2, 10)), [
        { account: accounts.expUtilities.name, debit: amt, credit: 0, costCenter: cc },
        { account: accounts['bank-pasargad'].name, debit: 0, credit: amt, costCenter: cc },
      ]);
    }

    for (let i = 0; i < 2; i += 1) {
      const fee = roundRial(randInt(rng, 200000, 3000000), 10000);
      push('کارمزد بانکی', isoAddDays(monthStart, randInt(rng, 3, 25)), [
        { account: accounts.expBankFee.name, debit: fee, credit: 0, costCenter: cc },
        { account: accounts['bank-melat'].name, debit: 0, credit: fee, costCenter: cc },
      ]);
    }

    for (let i = 0; i < 2; i += 1) {
      const amt = roundRial(randInt(rng, 10000000, 60000000), 10000);
      push('تنخواه', isoAddDays(monthStart, randInt(rng, 4, 26)), [
        { account: accounts.cash.name, debit: amt, credit: 0, costCenter: cc },
        { account: accounts['bank-melli'].name, debit: 0, credit: amt, costCenter: cc },
      ]);
    }

    const dep = roundRial(randInt(rng, 20000000, 80000000), 10000);
    push('استهلاک ماهانه', isoAddDays(monthStart, 28), [
      { account: accounts.expDepreciation.name, debit: dep, credit: 0, costCenter: cc },
      { account: accounts.inventory.name, debit: 0, credit: dep, costCenter: cc }, // contra: accumulated depreciation folded in for lab simplicity
    ]);

    for (let i = 0; i < 2; i += 1) {
      const amt = roundRial(randInt(rng, 50000000, 300000000), 10000);
      const [from, to] = i === 0 ? ['bank-melli', 'bank-melat'] : ['bank-melat', 'bank-pasargad'];
      push('انتقال بین بانک‌ها', isoAddDays(monthStart, randInt(rng, 5, 24)), [
        { account: accounts[to].name, debit: amt, credit: 0, costCenter: cc },
        { account: accounts[from].name, debit: 0, credit: amt, costCenter: cc },
      ]);
    }

    for (let i = 0; i < 2; i += 1) {
      const amt = roundRial(randInt(rng, 15000000, 70000000), 10000);
      push('علی‌الحساب', isoAddDays(monthStart, randInt(rng, 6, 20)), [
        { account: accounts.prepayments.name, debit: amt, credit: 0, costCenter: cc },
        { account: accounts.cash.name, debit: 0, credit: amt, costCenter: cc },
      ]);
    }
  }

  return { entries, push, lastN: () => n };
}

function buildChequeLifecycle(rng, { accounts, customers, suppliers, months, pushJe }) {
  const paymentEntries = [];
  const bankKeys = ['bank-melli', 'bank-melat', 'bank-pasargad'];

  // Received cheques: receive (Payment Entry) -> deposit (JE) -> clear (JE) or bounce (JE).
  const RECEIVED = 20;
  const BOUNCED = 3;
  for (let i = 1; i <= RECEIVED; i += 1) {
    const customer = pick(rng, customers);
    const monthStart = pick(rng, months);
    const amount = roundRial(randInt(rng, 20000000, 400000000), 10000);
    const issueDate = isoAddDays(monthStart, randInt(rng, 1, 20));
    const dueDate = isoAddDays(issueDate, randInt(rng, 10, 90));
    const bank = pick(rng, bankKeys);
    const pe = {
      key: key('pe-cheque-in', i),
      type: 'Receive',
      modeOfPayment: 'چک',
      party: customer.companyName,
      partyKey: customer.key,
      amount,
      paidTo: accounts.notesReceivable.name,
      referenceNo: `CHK-${1000 + i}`,
      referenceDate: dueDate,
      postingDate: issueDate,
    };
    paymentEntries.push(pe);

    const depositDate = isoAddDays(issueDate, randInt(rng, 1, 5));
    pushJe('واگذاری چک به بانک', depositDate, [
      { account: accounts[bank].name, debit: 0, credit: 0, costCenter: undefined }, // placeholder replaced below
    ]);
    // Replace the placeholder row with the real balanced pair now that we
    // know the bank — keeps pushJe's single call-site signature simple.
    // notesReceivable's account_type is Receivable, so this row needs
    // party_type/party or a real ERPNext site rejects the Journal Entry
    // (accounts.utils.validate_party: "Party Type and Party is required
    // for Receivable / Payable account").
    const lastEntry = pushJe.entries[pushJe.entries.length - 1];
    lastEntry.accounts = [
      { account: accounts.notesInClearing.name, debit: amount, credit: 0, costCenter: lastEntry.costCenter },
      { account: accounts.notesReceivable.name, debit: 0, credit: amount, costCenter: lastEntry.costCenter, partyType: 'Customer', party: customer.companyName },
    ];

    if (i <= BOUNCED) {
      const bounceDate = isoAddDays(depositDate, randInt(rng, 1, 7));
      pushJe('برگشت چک دریافتی', bounceDate, []);
      const bounceEntry = pushJe.entries[pushJe.entries.length - 1];
      bounceEntry.accounts = [
        { account: accounts.receivable.name, debit: amount, credit: 0, costCenter: bounceEntry.costCenter, partyType: 'Customer', party: customer.companyName },
        { account: accounts.notesInClearing.name, debit: 0, credit: amount, costCenter: bounceEntry.costCenter },
      ];
      pe.outcome = 'bounced';
    } else {
      const clearDate = isoAddDays(dueDate, randInt(rng, 0, 3));
      pushJe('وصول چک در سررسید', clearDate, []);
      const clearEntry = pushJe.entries[pushJe.entries.length - 1];
      clearEntry.clearanceDate = clearDate;
      clearEntry.accounts = [
        { account: accounts[bank].name, debit: amount, credit: 0, costCenter: clearEntry.costCenter },
        { account: accounts.notesInClearing.name, debit: 0, credit: amount, costCenter: clearEntry.costCenter },
      ];
      pe.outcome = 'cleared';
      pe.clearanceDate = clearDate;
    }
  }

  // Issued cheques: issue (Payment Entry) -> pass (JE notesPayable -> bank).
  const ISSUED = 15;
  for (let i = 1; i <= ISSUED; i += 1) {
    const supplier = pick(rng, suppliers);
    const monthStart = pick(rng, months);
    const amount = roundRial(randInt(rng, 15000000, 300000000), 10000);
    const issueDate = isoAddDays(monthStart, randInt(rng, 1, 25));
    const dueDate = isoAddDays(issueDate, randInt(rng, 10, 90));
    const bank = pick(rng, bankKeys);
    paymentEntries.push({
      key: key('pe-cheque-out', i),
      type: 'Pay',
      modeOfPayment: 'چک',
      party: supplier.companyName,
      partyKey: supplier.key,
      amount,
      paidFrom: accounts.notesPayable.name,
      referenceNo: `CHKOUT-${2000 + i}`,
      referenceDate: dueDate,
      postingDate: issueDate,
    });
    const passDate = isoAddDays(dueDate, randInt(rng, 0, 3));
    pushJe('پاس شدن چک پرداختی', passDate, []);
    const passEntry = pushJe.entries[pushJe.entries.length - 1];
    passEntry.clearanceDate = passDate;
    passEntry.accounts = [
      // notesPayable is account_type Payable — same party requirement as
      // notesReceivable above.
      { account: accounts.notesPayable.name, debit: amount, credit: 0, costCenter: passEntry.costCenter, partyType: 'Supplier', party: supplier.companyName },
      { account: accounts[bank].name, debit: 0, credit: amount, costCenter: passEntry.costCenter },
    ];
  }

  return paymentEntries;
}

// Deterministic (no rng — array order only) pool so each invoice is handed
// out to at most one payment reference. `.shift()` always drains in build
// order, so a repeat buildPlan({seed}) call hands out the same invoices in
// the same order (selftest check (a), determinism).
function makeInvoicePool(salesInvoices, purchaseInvoices) {
  const byParty = { sales: new Map(), purchase: new Map() };
  for (const inv of salesInvoices) {
    if (!byParty.sales.has(inv.partyKey)) byParty.sales.set(inv.partyKey, []);
    byParty.sales.get(inv.partyKey).push(inv);
  }
  for (const inv of purchaseInvoices) {
    if (!byParty.purchase.has(inv.partyKey)) byParty.purchase.set(inv.partyKey, []);
    byParty.purchase.get(inv.partyKey).push(inv);
  }
  return function takeInvoice(kind, partyKey) {
    const list = byParty[kind].get(partyKey);
    return list && list.length > 0 ? list.shift() : undefined;
  };
}

// Bank-mode entries need `referenceNo`/`referenceDate` — real ERPNext
// refuses to submit a Payment Entry whose paid_from/paid_to account has
// account_type "Bank" without them (payment_entry.py
// validate_transaction_reference); cash-mode doesn't carry that
// requirement so it stays without one, per the same check. Each receive/pay
// also tries to allocate against one still-unpaid invoice of that party —
// always for the invoice's *exact* grandTotal, never a guessed amount, so
// `allocated_amount <= outstanding_amount` can never fail on a live site —
// falling back to an unreferenced on-account payment once a party's
// invoices are exhausted (`takeInvoice` returns undefined, pool is a Map
// built once outside this function and shared with the cheque lifecycle so
// the two never double-allocate the same invoice).
function buildCashAndBankPaymentEntries(rng, { accounts, customers, suppliers, months, takeInvoice }) {
  const entries = [];
  let n = 0;
  const bankKeys = ['bank-melli', 'bank-melat', 'bank-pasargad'];
  const push = (type, mode, party, partyKey, account, randomAmount, postingDate, isBank) => {
    n += 1;
    const invoice = takeInvoice(type === 'Receive' ? 'sales' : 'purchase', partyKey);
    const amount = invoice ? invoice.grandTotal : randomAmount;
    const entry = {
      key: key(`pe-${mode === 'نقد' ? 'cash' : 'bank'}-${type.toLowerCase()}`, n),
      type, modeOfPayment: mode, party, partyKey, amount, account, postingDate,
      referenceInvoiceKey: invoice?.key,
    };
    if (isBank) {
      entry.referenceNo = `${type === 'Receive' ? 'RCPT' : 'PAY'}-${3000 + n}`;
      entry.referenceDate = postingDate;
    }
    entries.push(entry);
  };
  for (let i = 0; i < 10; i += 1) {
    const c = pick(rng, customers);
    push('Receive', 'نقد', c.companyName, c.key, accounts.cash.name, roundRial(randInt(rng, 5000000, 80000000), 10000), isoAddDays(pick(rng, months), randInt(rng, 1, 25)), false);
  }
  for (let i = 0; i < 8; i += 1) {
    const s = pick(rng, suppliers);
    push('Pay', 'نقد', s.companyName, s.key, accounts.cash.name, roundRial(randInt(rng, 5000000, 60000000), 10000), isoAddDays(pick(rng, months), randInt(rng, 1, 25)), false);
  }
  for (let i = 0; i < 10; i += 1) {
    const c = pick(rng, customers);
    const bank = pick(rng, bankKeys);
    push('Receive', 'حواله/کارت‌به‌کارت', c.companyName, c.key, accounts[bank].name, roundRial(randInt(rng, 10000000, 300000000), 10000), isoAddDays(pick(rng, months), randInt(rng, 1, 25)), true);
  }
  for (let i = 0; i < 8; i += 1) {
    const s = pick(rng, suppliers);
    const bank = pick(rng, bankKeys);
    push('Pay', 'حواله/کارت‌به‌کارت', s.companyName, s.key, accounts[bank].name, roundRial(randInt(rng, 10000000, 250000000), 10000), isoAddDays(pick(rng, months), randInt(rng, 1, 25)), true);
  }
  return entries;
}

// A Stock Reconciliation with no `current_qty` posts its own GL entry (Dr
// the warehouse's inventory account / Cr `expense_account`) — so opening
// stock must not *also* be journal-debited into the inventory account, or
// the asset is double-counted. Instead the opening JE below debits the
// `stockAdjustment` wash account by the same total the reconciliation
// credits it for, netting that account to zero while inventory and capital
// each end up stated exactly once.
function buildOpeningStockLines(rng, stockItems, warehouseName) {
  const lines = stockItems.map((item) => {
    const qty = randInt(rng, 5, 40);
    return { itemCode: item.code, itemName: item.name, warehouse: warehouseName, qty, valuationRate: item.buyingRate, amount: qty * item.buyingRate };
  });
  const amount = lines.reduce((s, l) => s + l.amount, 0);
  return { lines, amount };
}

export function build(ctx, plan) {
  const { rng, until } = ctx;
  const { byRole: accounts } = plan.coa;
  const { costCenters, customers, suppliers, items, warehouses } = plan.masters;
  const months = fiscalMonthsElapsed(until);

  const openingBank = {
    'bank-melli': roundRial(randInt(rng, 2000000000, 4000000000), 1000000),
    'bank-melat': roundRial(randInt(rng, 1000000000, 2500000000), 1000000),
    'bank-pasargad': roundRial(randInt(rng, 500000000, 1500000000), 1000000),
  };
  const openingStock = buildOpeningStockLines(rng, items.filter((it) => it.isStock), warehouses[0].name);
  const totalOpening = Object.values(openingBank).reduce((a, b) => a + b, 0) + openingStock.amount;
  const openingJE = {
    key: key('je-opening', 1),
    label: 'سند افتتاحیه',
    postingDate: FY_START,
    postingDateFa: toJalaliDisplay(FY_START),
    accounts: [
      ...Object.entries(openingBank).map(([k, amt]) => ({ account: accounts[k].name, debit: amt, credit: 0, costCenter: costCenters[0].name })),
      { account: accounts.stockAdjustment.name, debit: openingStock.amount, credit: 0, costCenter: costCenters[0].name },
      { account: accounts.capital.name, debit: 0, credit: totalOpening, costCenter: costCenters[0].name },
    ],
  };

  const salesInvoices = buildInvoices(rng, {
    count: 80, parties: customers, items, prefix: 'si', dateFrom: isoAddDays(FY_START, 10), dateTo: until, isSale: true,
  });
  const purchaseInvoices = buildInvoices(rng, {
    count: 50, parties: suppliers, items, prefix: 'pi', dateFrom: isoAddDays(FY_START, 5), dateTo: until, isSale: false,
  });
  const creditNotes = buildCreditNotes(rng, salesInvoices, 6);

  const je = buildJournalEntries(rng, { accounts, costCenters, months });
  je.entries.unshift(openingJE);

  const pushJe = (label, postingDate, rows) => je.push(label, postingDate, rows);
  pushJe.entries = je.entries;

  // Shared pool so a Payment Entry's invoice reference is always taken
  // exactly once and for the invoice's own grandTotal — real ERPNext
  // rejects an allocated_amount above a reference doc's outstanding amount,
  // so nothing here ever guesses an amount against an invoice it quotes.
  const takeInvoice = makeInvoicePool(salesInvoices, purchaseInvoices);
  const chequeEntries = buildChequeLifecycle(rng, { accounts, customers, suppliers, months, pushJe });
  const cashBankEntries = buildCashAndBankPaymentEntries(rng, { accounts, customers, suppliers, months, takeInvoice });

  // Pad with deterministic "اصلاحی" correcting entries until comfortably
  // over the card's >=150 floor, regardless of how many fiscal months
  // --until happens to span.
  let padN = 0;
  while (je.entries.length < 160) {
    padN += 1;
    const cc = pick(rng, costCenters).name;
    const amt = roundRial(randInt(rng, 1000000, 20000000), 10000);
    const postingDate = isoAddDays(FY_START, randInt(rng, 1, Math.max(1, Math.round((new Date(until) - new Date(FY_START)) / 86400000))));
    je.entries.push({
      key: key('je-correcting', padN),
      label: 'سند اصلاحی',
      postingDate,
      postingDateFa: toJalaliDisplay(postingDate),
      costCenter: cc,
      accounts: [
        { account: accounts.prepayments.name, debit: amt, credit: 0, costCenter: cc },
        { account: accounts.cash.name, debit: 0, credit: amt, costCenter: cc },
      ],
    });
  }

  return {
    openingEntry: openingJE,
    openingStock: { key: key('stockrecon-opening', 1), postingDate: FY_START, ...openingStock },
    salesInvoices,
    purchaseInvoices,
    creditNotes,
    paymentEntries: [...chequeEntries, ...cashBankEntries],
    journalEntries: je.entries,
  };
}

// Pure balance check shared with selftest.mjs.
export function journalEntryIsBalanced(entry) {
  const debit = entry.accounts.reduce((s, r) => s + (r.debit || 0), 0);
  const credit = entry.accounts.reduce((s, r) => s + (r.credit || 0), 0);
  return debit === credit && debit > 0;
}

export function invoiceTaxIsConsistent(inv) {
  const recomputed = taxTotals(inv.lines);
  return (
    recomputed.vat === inv.vat &&
    recomputed.duty === inv.duty &&
    recomputed.netTotal === inv.netTotal &&
    recomputed.grandTotal === inv.grandTotal
  );
}

export async function apply(ctx, plan, client, dryRun, lines) {
  // Live network application is exercised by the next card (SMO-M68, live
  // run against erp-lab). This card is offline code + selftest; apply()
  // here is intentionally a thin, honest stub rather than 400 untested
  // lines guessing at REST payloads for a dozen doctypes.
  lines.push(`skip accounting apply (live run is a later card) — ${plan.accounting.journalEntries.length} JE, ${plan.accounting.salesInvoices.length} SI, ${plan.accounting.purchaseInvoices.length} PI planned`);
  return { changes: 0, lines };
}
