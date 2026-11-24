// scripts/erpnext/lab-seed/sections/06-misc.mjs
//
// Section 6 — the smaller pieces: a purchase chain (Material Request ->
// RFQ/Supplier Quotation -> PO -> Purchase Receipt), two warehouse-transfer
// stock moves + 2 Stock Reconciliations, a tiny manufacturing slice (2 BOM,
// 3 completed Work Orders), 3 Projects with Task + Timesheet, and ~12
// Employees (HRMS Salary Structure is skipped — the card only asks for it
// "اگر hrms نصب نیست فقط Employee ها"; whether hrms is installed on erp-lab
// is unknown until the live card checks, so apply() always takes the
// Employee-only branch and README flags the Salary Structure branch as
// unverified).

import { randInt, pick } from '../rng.mjs';
import { fakeFullName, fakeMobile } from '../fake-data.mjs';
import { isoAddDays, FY_START } from '../jalali.mjs';

const DEPARTMENTS = ['فروش', 'مالی', 'انبار', 'فنی و پشتیبانی', 'منابع انسانی'];
const DESIGNATIONS = ['کارشناس فروش', 'حسابدار', 'انباردار', 'کارشناس فنی', 'مدیر واحد'];

export function build(ctx, plan) {
  const { rng } = ctx;
  const { suppliers, items, warehouses } = plan.masters;

  const purchaseFlow = Array.from({ length: 3 }, (_, i) => {
    const supplier = pick(rng, suppliers);
    const item = pick(rng, items.filter((it) => it.isStock));
    const qty = randInt(rng, 10, 100);
    return {
      key: `LABSEED:purchase-flow:${i + 1}`,
      supplierKey: supplier.key,
      itemCode: item.code,
      qty,
      materialRequestKey: `LABSEED:mr:${i + 1}`,
      rfqKey: `LABSEED:rfq:${i + 1}`,
      supplierQuotationKey: `LABSEED:sq:${i + 1}`,
      purchaseOrderKey: `LABSEED:po:${i + 1}`,
      purchaseReceiptKey: `LABSEED:pr:${i + 1}`,
      date: isoAddDays(FY_START, randInt(rng, 15, 200)),
    };
  });

  const stockTransfers = Array.from({ length: 2 }, (_, i) => {
    const item = pick(rng, items.filter((it) => it.isStock));
    const [from, to] = i === 0 ? [warehouses[0], warehouses[1]] : [warehouses[1], warehouses[2]];
    return {
      key: `LABSEED:stock-transfer:${i + 1}`,
      itemCode: item.code,
      qty: randInt(rng, 5, 40),
      fromWarehouse: from.name,
      toWarehouse: to.name,
      date: isoAddDays(FY_START, randInt(rng, 10, 220)),
    };
  });

  const stockReconciliations = Array.from({ length: 2 }, (_, i) => ({
    key: `LABSEED:stockrecon:${i + 1}`,
    warehouse: warehouses[i % warehouses.length].name,
    date: isoAddDays(FY_START, randInt(rng, 30, 230)),
    lines: Array.from({ length: 3 }, () => {
      const item = pick(rng, items.filter((it) => it.isStock));
      return { itemCode: item.code, qty: randInt(rng, 5, 150), valuationRate: item.buyingRate };
    }),
  }));

  const stockItems = items.filter((it) => it.isStock);
  const boms = Array.from({ length: 2 }, (_, i) => {
    const finished = stockItems[i];
    const components = stockItems.slice(i + 2, i + 5);
    return {
      key: `LABSEED:bom:${i + 1}`,
      itemCode: finished.code,
      quantity: 1,
      components: components.map((c) => ({ itemCode: c.code, qty: randInt(rng, 1, 4) })),
    };
  });
  const workOrders = Array.from({ length: 3 }, (_, i) => ({
    key: `LABSEED:wo:${i + 1}`,
    bomKey: boms[i % boms.length].key,
    itemCode: boms[i % boms.length].itemCode,
    qty: randInt(rng, 5, 30),
    warehouse: warehouses[i % warehouses.length].name,
    plannedStartDate: isoAddDays(FY_START, randInt(rng, 40, 200)),
    status: 'Completed',
  }));

  const projects = Array.from({ length: 3 }, (_, i) => {
    const name = ['راه‌اندازی خط تولید جدید', 'پروژه‌ی مشتری کلیدی ۱', 'ارتقای انبار مشهد'][i];
    const tasks = Array.from({ length: 3 }, (__, t) => ({
      key: `LABSEED:project-task:${i + 1}:${t + 1}`,
      subject: `فعالیت ${t + 1} پروژه‌ی ${name}`,
      status: pick(rng, ['Open', 'Working', 'Completed']),
    }));
    const timesheets = Array.from({ length: 2 }, (__, t) => ({
      key: `LABSEED:timesheet:${i + 1}:${t + 1}`,
      hours: randInt(rng, 2, 8),
      date: isoAddDays(FY_START, randInt(rng, 50, 230)),
    }));
    return { key: `LABSEED:project:${i + 1}`, name, tasks, timesheets };
  });

  const employees = Array.from({ length: 12 }, (_, i) => {
    const person = fakeFullName(rng, pick);
    return {
      key: `LABSEED:employee:${i + 1}`,
      firstName: person.first,
      lastName: person.last,
      gender: person.gender,
      department: pick(rng, DEPARTMENTS),
      designation: pick(rng, DESIGNATIONS),
      mobile: fakeMobile(randInt, 7000 + i),
      dateOfJoining: isoAddDays(FY_START, randInt(rng, 0, 100)),
    };
  });

  return { purchaseFlow, stockTransfers, stockReconciliations, boms, workOrders, projects, employees };
}

export async function apply(ctx, plan, client, dryRun, lines) {
  const m = plan.misc;
  lines.push(`skip misc apply (live run is a later card) — ${m.purchaseFlow.length} purchase chains, ${m.workOrders.length} work orders, ${m.projects.length} projects, ${m.employees.length} employees planned`);
  return { changes: 0, lines };
}
