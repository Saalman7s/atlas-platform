import { findColumnExact, normalizeExcelBarcode, readExcelRowsAsObjects } from '@atlas/excel-import';
import type { PrismaService } from '../prisma/prisma.service';

export type ImportStoreExcelResult =
  | { error: string }
  | { added: number; updated: number; skipped: number; errors: string[] };

function safeStr(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

// کاندیداهای دقیق هر ستون — پورت بیت‌به‌بیت از site_manager.py's
// import_store_excel(). عمداً از COLUMN_ALIASES مشترک استفاده نمی‌شود چون آن
// containment-محور است (برای excel_processor.py's _detect_column) و برای
// همین اکسل باعث می‌شد «کد کالا» (که خودش زیررشته‌ی «کد» است) اشتباهاً به‌عنوان
// ستون بارکد شناسایی شود — findColumnExact با این لیست‌ها آن ابهام را ندارد.
const SKU_CANDIDATES = ['کد کالا', 'sku', 'SKU', 'کد'];
const BARCODE_CANDIDATES = ['نام اختصاری / بارکد', 'بارکد ', 'بارکد', 'barcode', 'Barcode'];
const NAME_CANDIDATES = ['نام', 'نام محصول', 'نام کالا', 'name'];
const PRICE_CANDIDATES = ['نقدی', 'قیمت', 'price', 'سطوح قیمتی فروش|نقدی'];
const CREATED_CANDIDATES = ['زمان ایجاد', 'تاریخ ایجاد', 'created'];
const MODIFIED_CANDIDATES = ['زمان تغییر', 'تاریخ تغییر', 'modified'];

/**
 * پورت import_store_excel() از site_manager.py — خواندن اکسل فروشگاه و
 * upsert در store_products. فرمت:
 *   sku_source='code':    ستون «کد کالا» = SKU، ستون بارکد = barcode
 *   sku_source='barcode': ستون بارکد هم SKU هم barcode است
 * محصولات تازه‌اضافه‌شده sync_status='pending' (slot=1) می‌گیرند — دقیقاً
 * مثل SyncStatusRepo.mark_pending پایتون.
 */
export async function importStoreExcel(
  prisma: PrismaService,
  siteId: number,
  buffer: Buffer,
): Promise<ImportStoreExcelResult> {
  const site = await prisma.site.findUnique({ where: { id: siteId } });
  if (!site) return { error: 'سایت پیدا نشد' };

  const rows = readExcelRowsAsObjects(buffer);
  if (rows.length === 0) return { error: 'فایل اکسل خالی است' };

  const headers = Object.keys(rows[0]!);
  const skuCol = findColumnExact(headers, SKU_CANDIDATES);
  const barcodeCol = findColumnExact(headers, BARCODE_CANDIDATES);
  const nameCol = findColumnExact(headers, NAME_CANDIDATES);
  const priceCol = findColumnExact(headers, PRICE_CANDIDATES);
  const createdCol = findColumnExact(headers, CREATED_CANDIDATES);
  const modifiedCol = findColumnExact(headers, MODIFIED_CANDIDATES);

  if (!barcodeCol) return { error: 'ستون بارکد پیدا نشد در اکسل' };
  if (site.skuSource === 'code' && !skuCol) return { error: "sku_source=code اما ستون 'کد کالا' پیدا نشد" };

  const stats = { added: 0, updated: 0, skipped: 0, errors: [] as string[] };

  for (const row of rows) {
    try {
      const barcode = normalizeExcelBarcode(row[barcodeCol]);
      if (!barcode) {
        stats.skipped++;
        continue;
      }

      let sku: string;
      if (site.skuSource === 'code') {
        sku = safeStr(row[skuCol!]);
        if (!sku || sku === '0') {
          stats.skipped++;
          continue;
        }
      } else {
        sku = barcode;
      }

      const name = nameCol ? safeStr(row[nameCol]) : '';
      const price = priceCol ? safeStr(row[priceCol]) : '';
      const mahakCreated = createdCol ? safeStr(row[createdCol]) : '';
      const mahakModified = modifiedCol ? safeStr(row[modifiedCol]) : '';

      const existing = await prisma.storeProduct.findUnique({ where: { siteId_sku: { siteId, sku } } });
      const data = { barcode, name, price, mahakCreated, mahakModified };

      if (existing) {
        await prisma.storeProduct.update({ where: { id: existing.id }, data });
        stats.updated++;
      } else {
        const created = await prisma.storeProduct.create({ data: { siteId, sku, ...data } });
        await prisma.syncStatus.upsert({
          where: { siteId_storeProductId_slot: { siteId, storeProductId: created.id, slot: 1 } },
          create: { siteId, storeProductId: created.id, slot: 1, status: 'pending' },
          update: {},
        });
        stats.added++;
      }
    } catch (e) {
      stats.errors.push((e instanceof Error ? e.message : String(e)).slice(0, 100));
      if (stats.errors.length > 20) break;
    }
  }

  await prisma.site.update({ where: { id: siteId }, data: { storeExcel: 'uploaded' } });
  await prisma.operationLog.create({
    data: {
      action: 'import_excel',
      target: site.name,
      status: stats.errors.length ? 'partial' : 'ok',
      details: `added=${stats.added} updated=${stats.updated}`,
      siteId,
    },
  });

  return stats;
}
