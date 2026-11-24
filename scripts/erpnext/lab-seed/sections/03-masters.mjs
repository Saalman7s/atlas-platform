// scripts/erpnext/lab-seed/sections/03-masters.mjs
//
// Section 3 — master data: 5 cost centers, 3 warehouses, item groups, ~40
// items/services with Persian UOMs and realistic rial prices, customer
// groups/territories over Iranian provinces, ~60 customers and ~25
// suppliers with fake-but-plausible companies, addresses and contacts.

import { randInt, pick, roundRial } from '../rng.mjs';
import {
  fakeFullName, fakeCompanyName, fakeProvinceCity, fakeMobile, fakeNationalId,
  fakeEconomicId, fakeEmail, ITEM_GROUPS, UOMS, PROVINCES,
} from '../fake-data.mjs';

export const COST_CENTERS = [
  { key: 'hq-tehran', name: 'دفتر مرکزی تهران' },
  { key: 'branch-isfahan', name: 'شعبه‌ی اصفهان' },
  { key: 'branch-mashhad', name: 'شعبه‌ی مشهد' },
  { key: 'online-sales', name: 'فروش آنلاین' },
  { key: 'projects', name: 'پروژه‌ها' },
];

export const WAREHOUSES = [
  { key: 'wh-tehran', name: 'انبار تهران' },
  { key: 'wh-isfahan', name: 'انبار اصفهان' },
  { key: 'wh-mashhad', name: 'انبار مشهد' },
];

export const CUSTOMER_GROUPS = ['مشتریان عمده', 'مشتریان خرد'];

const INDUSTRIAL_PARTS = [
  'یاتاقان صنعتی', 'موتور الکتریکی تک‌فاز', 'شیر فلکه فلزی', 'تسمه نقاله', 'پمپ آب صنعتی',
  'کمپرسور هوا', 'گیربکس صنعتی', 'فیلتر هیدرولیک', 'سنسور فشار', 'کابل برق صنعتی',
  'رله کنترل', 'والو پنوماتیک', 'بلبرینگ صنعتی', 'شاسی فلزی', 'پانل برق',
];
const OFFICE_EQUIPMENT = [
  'میز اداری', 'صندلی کارمندی', 'کابینت بایگانی', 'دستگاه چاپگر', 'مانیتور اداری',
  'تلفن ثابت رومیزی', 'پارتیشن اداری', 'تخته وایت‌برد', 'کمد فایل', 'چراغ رومیزی',
  'پرینتر لیزری', 'اسکنر اسناد', 'یو پی اس اداری', 'کیبورد و ماوس', 'شوینده‌ی صفحه‌نمایش',
];
const SERVICES = [
  'خدمات نصب تجهیزات', 'خدمات پشتیبانی فنی', 'خدمات کالیبراسیون', 'خدمات آموزشی',
  'خدمات سرویس دوره‌ای', 'خدمات حمل و نصب', 'خدمات مشاوره‌ی فنی', 'خدمات تعمیر',
  'خدمات راه‌اندازی خط', 'خدمات بازرسی فنی',
];

function buildItems(rng) {
  const items = [];
  let seq = 1;
  const push = (nameList, group, uom, priceMin, priceMax, isStock) => {
    for (const name of nameList) {
      const code = `KALA-${String(seq).padStart(3, '0')}`;
      const sellingRate = roundRial(randInt(rng, priceMin, priceMax), 10000);
      const buyingRate = roundRial(Math.round(sellingRate * 0.78), 10000); // ~22% markup
      items.push({
        code, name, group, uom, isStock, sellingRate, buyingRate,
        exempt: name === 'خدمات آموزشی',
      });
      seq += 1;
    }
  };
  push(INDUSTRIAL_PARTS, 'قطعات صنعتی', pick(rng, ['عدد', 'کارتن']), 500000, 25000000, true);
  push(OFFICE_EQUIPMENT, 'تجهیزات اداری', 'عدد', 300000, 8000000, true);
  push(SERVICES, 'خدمات نصب', 'ساعت', 400000, 2500000, false);
  return items;
}

function uniqueCompanyName(rng, used) {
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

function buildParty(rng, seq, used, kind) {
  const companyName = uniqueCompanyName(rng, used);
  const contact = fakeFullName(rng, pick);
  const { province, city } = fakeProvinceCity(rng, pick);
  return {
    key: `${kind}-${String(seq).padStart(3, '0')}`,
    companyName,
    contact,
    province,
    city,
    mobile: fakeMobile(randInt, seq + (kind === 'supplier' ? 500 : 0)),
    email: fakeEmail(kind === 'customer' ? 'customer' : 'supplier', seq),
    taxId: fakeEconomicId(seq + (kind === 'supplier' ? 1000 : 0)),
    nationalId: fakeNationalId(seq + (kind === 'supplier' ? 1000 : 0)),
  };
}

export function build(ctx) {
  const { rng } = ctx;
  const items = buildItems(rng);
  const territories = PROVINCES.map((p) => ({ name: p }));

  const usedNames = new Set();
  const customers = Array.from({ length: 60 }, (_, i) => buildParty(rng, i + 1, usedNames, 'customer'));
  const suppliers = Array.from({ length: 25 }, (_, i) => buildParty(rng, i + 1, usedNames, 'supplier'));

  return {
    costCenters: COST_CENTERS,
    warehouses: WAREHOUSES,
    itemGroups: ITEM_GROUPS,
    items,
    uoms: UOMS,
    customerGroups: CUSTOMER_GROUPS,
    territories,
    customers,
    suppliers,
  };
}

async function ensureSimple(client, doctype, nameField, value, extra, dryRun, lines) {
  const { data: list } = await client.getList(doctype, {
    filters: [[nameField, '=', value]],
    fields: ['name'],
  });
  if (Array.isArray(list) && list.length > 0) {
    lines.push(`ok ${doctype} ${value}`);
    return { changes: 0, name: list[0].name };
  }
  if (dryRun) {
    lines.push(`create ${doctype} ${value}`);
    return { changes: 1, name: undefined };
  }
  const { data } = await client.createDoc(doctype, { [nameField]: value, ...extra });
  lines.push(`create ${doctype} ${value}`);
  return { changes: 1, name: data?.name };
}

export async function apply(ctx, plan, client, dryRun, lines) {
  const companyName = plan.setup.company.name;
  const companyAbbr = plan.setup.company.abbr;
  // The setup wizard creates one group Cost Center/Warehouse per company,
  // named "<Company> - <Abbr>" — every non-group node ERPNext requires
  // from here on must nest under it, or creation fails with "Please enter
  // parent cost center"/the warehouse equivalent.
  const rootCostCenter = `${companyName} - ${companyAbbr}`;
  const rootWarehouse = `All Warehouses - ${companyAbbr}`;
  let changes = 0;

  for (const cc of plan.masters.costCenters) {
    const r = await ensureSimple(client, 'Cost Center', 'cost_center_name', cc.name, { company: companyName, is_group: 0, parent_cost_center: rootCostCenter }, dryRun, lines);
    changes += r.changes;
  }
  for (const wh of plan.masters.warehouses) {
    const r = await ensureSimple(client, 'Warehouse', 'warehouse_name', wh.name, { company: companyName, parent_warehouse: rootWarehouse }, dryRun, lines);
    changes += r.changes;
  }
  for (const group of plan.masters.itemGroups) {
    const r = await ensureSimple(client, 'Item Group', 'item_group_name', group, {}, dryRun, lines);
    changes += r.changes;
  }
  for (const uom of plan.masters.uoms) {
    const r = await ensureSimple(client, 'UOM', 'uom_name', uom, {}, dryRun, lines);
    changes += r.changes;
  }
  for (const tg of plan.masters.customerGroups) {
    const r = await ensureSimple(client, 'Customer Group', 'customer_group_name', tg, {}, dryRun, lines);
    changes += r.changes;
  }
  for (const t of plan.masters.territories) {
    const r = await ensureSimple(client, 'Territory', 'territory_name', t.name, {}, dryRun, lines);
    changes += r.changes;
  }

  for (const item of plan.masters.items) {
    const { status } = await client.getDoc('Item', item.code);
    if (status === 404) {
      if (!dryRun) {
        await client.createDoc('Item', {
          item_code: item.code,
          item_name: item.name,
          item_group: item.group,
          stock_uom: item.uom,
          is_stock_item: item.isStock ? 1 : 0,
        });
      }
      lines.push(`create Item ${item.code}`);
      changes += 1;
    } else {
      lines.push(`ok Item ${item.code}`);
    }
  }

  for (const [customerName, list, kind] of [
    [null, plan.masters.customers, 'Customer'],
    [null, plan.masters.suppliers, 'Supplier'],
  ]) {
    for (const party of list) {
      const field = kind === 'Customer' ? 'customer_name' : 'supplier_name';
      const r = await ensureSimple(client, kind, field, party.companyName, {
        [kind === 'Customer' ? 'customer_group' : 'supplier_group']: kind === 'Customer' ? plan.masters.customerGroups[0] : 'All Supplier Groups',
        territory: kind === 'Customer' ? party.province : undefined,
        tax_id: party.taxId,
      }, dryRun, lines);
      changes += r.changes;
    }
  }

  return { changes, lines };
}
