/**
 * One-off data migration for the "اکسیژن مارکت" live-sync incident
 * (۱۴۰۵/۰۶/۲۷، docs/kalapix/ROADMAP.md): 1,741 `sync_statuses` rows were
 * marked `status='failed'` by `syncStoreProduct`
 * (services/kalapix-worker/src/sync/sync-product.ts) purely because no
 * verified image existed yet for that barcode — not a retryable failure.
 * That code path now writes `status='no_image'` for new rows (which
 * `NEEDS_SYNC_STATUSES`, sync/sync-site-core.ts, deliberately excludes so
 * repeat site syncs stop re-queuing them), but existing rows written before
 * that change still say `failed` and need a one-time backfill.
 *
 * Only rows whose `errorMessage` is EXACTLY the "no image" message are
 * touched — a `failed` row from a real network/WooCommerce error has a
 * different errorMessage and is left alone.
 *
 * Safe to re-run: the WHERE clause only matches rows still in the old
 * state, so a second run updates zero rows.
 *
 * Run (dry-run first, add --apply to write):
 *   KALAPIX_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/kalapix_db" \
 *   pnpm --filter @atlas/kalapix-api exec tsx scripts/migrate-no-image-sync-status.ts [--apply]
 */
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/kalapix-client';
import 'dotenv/config';

const DB_URL = process.env['KALAPIX_DATABASE_URL'];
if (!DB_URL) {
  console.error('خطا: KALAPIX_DATABASE_URL تنظیم نشده است.');
  process.exit(1);
}

const NO_IMAGE_ERROR_MESSAGE = 'تصویر verified پیدا نشد';
const APPLY = process.argv.includes('--apply');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: DB_URL }) });

async function main(): Promise<void> {
  const where = { status: 'failed', errorMessage: NO_IMAGE_ERROR_MESSAGE } as const;

  const bySite = await prisma.syncStatus.groupBy({
    by: ['siteId', 'slot'],
    where,
    _count: { _all: true },
  });

  const total = bySite.reduce((sum, row) => sum + row._count._all, 0);
  console.log(`\n${'='.repeat(60)}\nمهاجرت وضعیت 'failed' → 'no_image'\n${'='.repeat(60)}`);
  console.log(`یافت‌شده: ${total} ردیف با errorMessage="${NO_IMAGE_ERROR_MESSAGE}"`);
  for (const row of bySite) {
    console.log(`   site=${row.siteId} slot=${row.slot}: ${row._count._all}`);
  }

  if (total === 0) {
    console.log('\nهیچ ردیفی برای مهاجرت نیست.');
    await prisma.$disconnect();
    return;
  }

  if (!APPLY) {
    console.log('\n(dry-run — چیزی نوشته نشد. برای اعمال واقعی --apply را اضافه کنید.)');
    await prisma.$disconnect();
    return;
  }

  const result = await prisma.syncStatus.updateMany({
    where,
    data: { status: 'no_image' },
  });
  console.log(`\n✅ ${result.count} ردیف به 'no_image' تغییر کرد.`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
