import { detectColumn, normalizeExcelBarcode, readExcelRowsAsObjects } from '@atlas/excel-import';
import { normalizePersianText } from '@atlas/persian-text';
import { prisma } from '../prisma';

export type ProcessExcelResult = { productsUpserted: number; skippedNoBarcode: number };

function safeStr(val: unknown): string {
  if (val === null || val === undefined) return '';
  const s = String(val).trim();
  return s === 'nan' ? '' : s;
}

/**
 * پورت process_excel() از excel_processor.py برای یک بافر اکسل کاتالوگ
 * (نه اکسل فروشگاه — آن جدا در services/kalapix-api/src/sites/import-store-excel.ts
 * پورت شده). تشخیص ستون با COLUMN_ALIASES مشترک @atlas/excel-import، نرمال‌سازی
 * فارسی نام/دسته/برند، و upsert روی products با کلید (barcode, tenantId).
 * ارجاعات تصویر (image1..3) در rawData.image_refs ذخیره می‌شوند تا matcher
 * روش «excel_ref» بتواند از آن‌ها استفاده کند — دقیقاً مثل رفتار پایتون.
 */
export async function processExcel(
  buffer: Buffer,
  versionId: string,
  defaultCategory: string,
): Promise<ProcessExcelResult> {
  const rows = readExcelRowsAsObjects(buffer);
  if (rows.length === 0) return { productsUpserted: 0, skippedNoBarcode: 0 };

  const headers = Object.keys(rows[0]!);
  const colBarcode = detectColumn(headers, 'barcode');
  const colName = detectColumn(headers, 'name');
  const colCat = detectColumn(headers, 'category');
  const colSubcat = detectColumn(headers, 'subcategory');
  const colBrand = detectColumn(headers, 'brand');
  const colImg1 = detectColumn(headers, 'image1');
  const colImg2 = detectColumn(headers, 'image2');
  const colImg3 = detectColumn(headers, 'image3');

  if (!colBarcode) {
    await prisma.issue.create({
      data: {
        severity: 'WARNING',
        category: 'MISSING_COLUMN',
        message: `ستون بارکد پیدا نشد: ${versionId}`,
        details: JSON.stringify({ columns: headers }),
      },
    });
    return { productsUpserted: 0, skippedNoBarcode: rows.length };
  }

  let upserted = 0;
  let skipped = 0;

  for (const row of rows) {
    const barcode = normalizeExcelBarcode(row[colBarcode]);
    if (!barcode) {
      skipped++;
      continue;
    }

    const name = colName ? normalizePersianText(safeStr(row[colName])) : '';
    let category = colCat ? normalizePersianText(safeStr(row[colCat])) : defaultCategory;
    const subcategory = colSubcat ? normalizePersianText(safeStr(row[colSubcat])) : '';
    const brand = colBrand ? normalizePersianText(safeStr(row[colBrand])) : '';
    if (!category) category = defaultCategory;

    const imageRefs: string[] = [];
    for (const col of [colImg1, colImg2, colImg3]) {
      if (!col) continue;
      const v = safeStr(row[col]);
      if (v) imageRefs.push(v);
    }

    const rawData = { image_refs: imageRefs, original_row: Object.fromEntries(Object.entries(row).map(([k, v]) => [k, safeStr(v)])) };

    await prisma.product.upsert({
      where: { barcode_tenantId: { barcode, tenantId: 'default' } },
      create: {
        barcode,
        name,
        nameNormalized: name.toLowerCase(),
        rawCategory: category,
        subcategory,
        rawBrand: brand,
        version: versionId,
        rawData,
      },
      update: {
        name,
        nameNormalized: name.toLowerCase(),
        rawCategory: category,
        subcategory,
        rawBrand: brand,
        version: versionId,
        rawData,
      },
    });
    upserted++;
  }

  return { productsUpserted: upserted, skippedNoBarcode: skipped };
}
