/**
 * پیش‌نیاز فنی #۲ برای تست C فاز ۵ (docs/kalapix/ACCEPTANCE_TESTS.md) —
 * قبل از اینکه sync واقعی روی ووکامرس زنده تصاویر محصول را جایگزین کند،
 * آرایهٔ `images[]` فعلی هر محصول را **فقط می‌خواند** و در یک فایل JSON با
 * timestamp ذخیره می‌کند تا در صورت نیاز rollback ممکن باشد.
 *
 * بدون --restore این اسکریپت هیچ‌وقت چیزی در ووکامرس نمی‌نویسد — فقط GET.
 * مسیر --restore هم برای rollback است، ولی خودش هرگز به‌صورت خودکار در این
 * تسک اجرا نمی‌شود.
 *
 * اجرا (snapshot، read-only):
 *   KALAPIX_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/kalapix_db" \
 *   pnpm --filter @atlas/kalapix-api snapshot:wc-images -- --site=1 --products=101,102,103
 *
 * اجرا (restore، می‌نویسد — فقط با تأیید صریح کاربر):
 *   KALAPIX_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/kalapix_db" \
 *   pnpm --filter @atlas/kalapix-api snapshot:wc-images -- --restore=<path-to-snapshot.json>
 */

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/kalapix-client';
import { AesGcmService } from '@atlas/crypto';
import { WooCommerceClient } from '@atlas/woocommerce';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import 'dotenv/config';

const DB_URL = process.env['KALAPIX_DATABASE_URL'];
if (!DB_URL) {
  console.error('خطا: KALAPIX_DATABASE_URL تنظیم نشده است.');
  process.exit(1);
}

// Must match the envKey/devFallback used everywhere else these fields are
// touched: services/kalapix-api/src/sites/site-credentials.util.ts and
// services/kalapix-worker/src/sync/site-credentials.ts.
const crypto = new AesGcmService({ envKey: 'ATLAS_ENCRYPTION_KEY', devFallback: 'kalapix-migration-dev-key' });

const args = process.argv.slice(2);
const siteArg = args.find((a) => a.startsWith('--site='))?.split('=')[1];
const productsArg = args.find((a) => a.startsWith('--products='))?.split('=')[1];
const restoreArg = args.find((a) => a.startsWith('--restore='))?.split('=')[1];
const OUTPUT_DIR = process.env['KALAPIX_SNAPSHOT_DIR'] ?? resolve(process.cwd(), 'kalapix-export', 'wc-image-snapshots');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: DB_URL }) });

type SnapshotEntry = {
  storeProductId: number;
  sku: string;
  barcode: string;
  wpProductId: number;
  images: Array<{ id: number; src?: string }>;
};

type SnapshotFile = {
  siteId: number;
  takenAt: string;
  entries: SnapshotEntry[];
};

async function buildWcClient(siteId: number): Promise<WooCommerceClient> {
  const site = await prisma.site.findUnique({ where: { id: siteId } });
  if (!site) {
    console.error(`خطا: سایت با id=${siteId} پیدا نشد.`);
    process.exit(1);
  }
  if (!site.wcKey || !site.wcSecret) {
    console.error(`خطا: سایت ${siteId} کلید WooCommerce ندارد.`);
    process.exit(1);
  }
  return new WooCommerceClient({
    wpUrl: site.wpUrl,
    wcKey: site.wcKey,
    wcSecret: crypto.decrypt(site.wcSecret),
  });
}

/** فقط GET — هیچ نوشتنی روی ووکامرس یا Postgres انجام نمی‌دهد. */
async function runSnapshot(siteId: number, storeProductIds: number[]): Promise<void> {
  const storeProducts = await prisma.storeProduct.findMany({
    where: { siteId, id: { in: storeProductIds } },
    select: { id: true, sku: true, barcode: true, wpProductId: true },
  });
  const found = new Set(storeProducts.map((sp) => sp.id));
  const missing = storeProductIds.filter((id) => !found.has(id));
  if (missing.length > 0) {
    console.error(`خطا: این storeProductId ها برای سایت ${siteId} پیدا نشدند: ${missing.join(', ')}`);
    process.exit(1);
  }

  const wc = await buildWcClient(siteId);
  const entries: SnapshotEntry[] = [];

  for (const sp of storeProducts) {
    let wpProductId = sp.wpProductId || 0;
    if (!wpProductId) {
      // فقط خواندنی — resolve از طریق SKU، بدون نوشتن در store_products
      // (آن نوشتن مسئولیت fetch-wp-ids.ts است، نه این اسکریپت).
      wpProductId = (await wc.getProductIdBySku(sp.sku).catch(() => null)) ?? 0;
    }
    if (!wpProductId) {
      console.warn(`   ⚠️ storeProductId=${sp.id} (sku=${sp.sku}) در ووکامرس پیدا نشد — رد شد.`);
      continue;
    }

    const images = await wc.getProductImageStatus(wpProductId);
    entries.push({ storeProductId: sp.id, sku: sp.sku, barcode: sp.barcode, wpProductId, images });
    console.log(`   ✓ storeProductId=${sp.id} wpProductId=${wpProductId} — ${images.length} تصویر`);
  }

  mkdirSync(OUTPUT_DIR, { recursive: true });
  const takenAt = new Date().toISOString();
  const outPath = resolve(OUTPUT_DIR, `wc-images-site-${siteId}-${takenAt.replace(/[:.]/g, '-')}.json`);
  const payload: SnapshotFile = { siteId, takenAt, entries };
  writeFileSync(outPath, JSON.stringify(payload, null, 2));

  console.log(`\n   📦 snapshot ذخیره شد: ${outPath}`);
  console.log(`   محصولات: ${entries.length} از ${storeProductIds.length}`);
}

/**
 * بازنویسی images[] هر محصول با مقدار قبل-از-sync از فایل snapshot.
 * ⚠️ این تابع روی ووکامرس زنده می‌نویسد — فقط پشت --restore صدا زده می‌شود
 * و هرگز به‌صورت خودکار از runSnapshot فراخوانی نمی‌شود.
 */
async function runRestore(snapshotPath: string): Promise<void> {
  const raw = readFileSync(snapshotPath, 'utf-8');
  const snapshot = JSON.parse(raw) as SnapshotFile;

  console.log(`\n   ⚠️ RESTORE — بازنویسی images[] برای ${snapshot.entries.length} محصول روی سایت ${snapshot.siteId}`);
  console.log(`   (از snapshot گرفته‌شده در ${snapshot.takenAt})`);

  const wc = await buildWcClient(snapshot.siteId);
  let restored = 0;
  let failed = 0;

  for (const entry of snapshot.entries) {
    try {
      await wc.updateProductImages(entry.wpProductId, entry.images.map((img) => img.id));
      restored++;
      console.log(`   ✓ wpProductId=${entry.wpProductId} بازگردانی شد (${entry.images.length} تصویر)`);
    } catch (e) {
      failed++;
      console.error(`   ✗ wpProductId=${entry.wpProductId} ناموفق: ${e instanceof Error ? e.message : e}`);
    }
  }

  console.log(`\n   📊 نتایج: بازگردانی‌شده=${restored} ناموفق=${failed}`);
}

async function main() {
  console.log(`\n${'='.repeat(60)}\n📸 KalaPix WC Image Snapshot\n${'='.repeat(60)}`);

  if (restoreArg) {
    await runRestore(restoreArg);
    await prisma.$disconnect();
    return;
  }

  const siteId = Number(siteArg);
  if (!siteId || !productsArg) {
    console.error(
      'استفاده:\n' +
        '  snapshot (read-only): snapshot:wc-images -- --site=<id> --products=<id1,id2,...>\n' +
        '  restore  (می‌نویسد):  snapshot:wc-images -- --restore=<path-to-snapshot.json>',
    );
    process.exit(1);
  }
  const storeProductIds = productsArg
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
  if (storeProductIds.length === 0) {
    console.error('خطا: --products باید فهرستی از storeProductId های عددی باشد.');
    process.exit(1);
  }

  await runSnapshot(siteId, storeProductIds);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
