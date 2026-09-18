/**
 * تحویل ۳ — اسکریپت پروب رجیستری دامنه‌های منبع
 * (docs/kalapix/IMAGE_COVERAGE_STRATEGY.md بخش‌های ۳-۴).
 *
 * دو حالت اجرا دارد:
 *
 *   1) seed — بدون fetch زنده، فقط insert از روی آرایهٔ کد ثابت IRANIAN_SITES:
 *      KALAPIX_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/kalapix_db" \
 *      pnpm --filter @atlas/kalapix-api probe:source-domain -- --seed
 *
 *   2) probe — ⚠️ fetch زندهٔ واقعی به دامنهٔ هدف. قبل از اجرا حتماً از کاربر
 *      تأیید بگیر:
 *      KALAPIX_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/kalapix_db" \
 *      pnpm --filter @atlas/kalapix-api probe:source-domain -- --domain=example.ir --barcode=6260123456789
 *      pnpm --filter @atlas/kalapix-api probe:source-domain -- --file=domains.txt --barcode=6260123456789
 *      (--file: یک دامنه در هر خط)
 *
 * پروب فقط GET به /wp-json/wc/store/v1/products?sku=<barcode> می‌زند — همان
 * Store API عمومی و بدون‌احرازهویت ووکامرس که در
 * services/kalapix-worker/src/fetchers/iranian.ts's searchWcStoreApi پیاده
 * شده. هرگز چیزی روی دامنهٔ هدف نمی‌نویسد.
 *
 * ۴۰۴ روی این مسیر ⇒ platform='not_wordpress' (دیگر لازم نیست probe شود).
 * ۲۰۰ + آرایهٔ JSON معتبر ⇒ platform='woocommerce', storeApiOk=true؛ `hits`
 * فقط وقتی افزایش می‌یابد که یکی از محصولات پاسخ دقیقاً همین بارکد را
 * به‌عنوان sku داشته باشد (همان تطبیق دقیقی که searchWcStoreApi انجام می‌دهد).
 */

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/kalapix-client';
import { readFileSync } from 'fs';
import 'dotenv/config';

const DB_URL = process.env['KALAPIX_DATABASE_URL'];
if (!DB_URL) {
  console.error('خطا: KALAPIX_DATABASE_URL تنظیم نشده است.');
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: DB_URL }) });

const UA = 'Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0';
const PROBE_TIMEOUT_MS = 12_000;

/**
 * آینهٔ IRANIAN_SITES در services/kalapix-worker/src/fetchers/iranian.ts:29 —
 * عمداً تکرار شده، نه import شده: kalapix-api و kalapix-worker دو سرویس
 * مستقل قابل‌دیپلوی جدا هستند و امروز پکیج مشترک domain-logic ندارند (همان
 * دلیلی که fetchers/iranian-auto-approve.ts's upsertSyncStatusForBarcode
 * برای تکرار enqueueSyncForBarcode مستند کرده؛ import مستقیم از
 * kalapix-worker هم وابستگی چرخه‌ای بین دو سرویس می‌سازد). `platform` اینجا
 * دقیقاً همان `type` ثبت‌شده در iranian.ts است — این فقط seed دادهٔ یک‌باره
 * برای migration است، نه منطق زنده — بعد از seed شدن، خود جدول
 * source_domains مرجع است، نه این آرایه. `www.rosheh.com` نه ووکامرس است نه
 * php_custom (یک SPA لاراول/Inertia — `searchRosheh` در همان فایل)، پس
 * platform='unknown' برایش می‌ماند.
 */
const IRANIAN_SITE_SEEDS: { domain: string; platform: 'woocommerce' | 'php_custom' | 'unknown' }[] = [
  { domain: 'wecobox.com', platform: 'woocommerce' },
  { domain: 'pardismarkets.ir', platform: 'woocommerce' },
  { domain: 'rojashop.com', platform: 'woocommerce' },
  { domain: 'www.sababeh.ir', platform: 'woocommerce' },
  { domain: 'hanbana.ir', platform: 'php_custom' },
  { domain: 'www.martestan.com', platform: 'php_custom' },
  { domain: 'sabad.online', platform: 'php_custom' },
  { domain: 'shahremanmarket.ir', platform: 'php_custom' },
  { domain: 'www.rosheh.com', platform: 'unknown' },
];

/**
 * طبق آمار واقعی product_sources (۱٬۶۳۸ ردیف / نرخ تأیید ۹۹.۲٪ برای wecobox،
 * ۵۶۱ ردیف برای pardismarkets) — این دو مستقیم trusted seed می‌شوند و
 * storeApiOk=true (خودِ همین دادهٔ واقعی اثباتش می‌کند). بقیه هنوز نتیجهٔ
 * اثبات‌شده‌ای در product_sources ندارند، پس probation و storeApiOk=false
 * می‌مانند تا پروب واقعی ثابت کند.
 */
const TRUSTED_SEED_DOMAINS = new Set(['wecobox.com', 'pardismarkets.ir']);

function normalizeDomain(raw: string): string {
  return raw
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/\/$/, '');
}

type ProbeResult = {
  platform: string;
  storeApiOk: boolean;
  matchedBarcode: boolean;
  notes: string;
};

/** فقط GET — هیچ نوشتنی روی دامنهٔ هدف انجام نمی‌دهد. */
async function probeStoreApi(domain: string, barcode: string): Promise<ProbeResult> {
  const url = new URL(`https://${domain}/wp-json/wc/store/v1/products`);
  url.searchParams.set('sku', barcode);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    const resp = await fetch(url.toString(), {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: controller.signal,
    });

    if (resp.status === 404) {
      return { platform: 'not_wordpress', storeApiOk: false, matchedBarcode: false, notes: `HTTP 404 روی ${url.pathname}` };
    }
    if (resp.status !== 200) {
      return { platform: 'unknown', storeApiOk: false, matchedBarcode: false, notes: `HTTP ${resp.status}` };
    }

    const text = await resp.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { platform: 'unknown', storeApiOk: false, matchedBarcode: false, notes: 'پاسخ ۲۰۰ ولی JSON نامعتبر بود' };
    }
    if (!Array.isArray(parsed)) {
      return { platform: 'unknown', storeApiOk: false, matchedBarcode: false, notes: 'پاسخ ۲۰۰ ولی JSON آرایه نبود' };
    }

    const matched = (parsed as { sku?: unknown }[]).some((p) => String(p.sku ?? '') === String(barcode));
    return {
      platform: 'woocommerce',
      storeApiOk: true,
      matchedBarcode: matched,
      notes: matched ? `تطبیق دقیق بارکد در ${parsed.length} محصول پاسخ` : `Store API معتبر ولی بارکد نمونه تطبیق نخورد (${parsed.length} محصول در پاسخ)`,
    };
  } catch (e) {
    return { platform: 'unknown', storeApiOk: false, matchedBarcode: false, notes: `خطای شبکه: ${e instanceof Error ? e.message : String(e)}` };
  } finally {
    clearTimeout(timer);
  }
}

async function upsertProbedDomain(domain: string, result: ProbeResult): Promise<void> {
  const existing = await prisma.sourceDomain.findUnique({ where: { domain } });
  const now = new Date();

  if (!existing) {
    await prisma.sourceDomain.create({
      data: {
        domain,
        platform: result.platform,
        storeApiOk: result.storeApiOk,
        trustTier: 'probation',
        hits: result.matchedBarcode ? 1 : 0,
        lastProbedAt: now,
        notes: result.notes,
      },
    });
    console.log(`   + ${domain}: platform=${result.platform} storeApiOk=${result.storeApiOk}`);
    return;
  }

  await prisma.sourceDomain.update({
    where: { domain },
    data: {
      platform: result.platform,
      storeApiOk: result.storeApiOk,
      ...(result.matchedBarcode ? { hits: { increment: 1 } } : {}),
      lastProbedAt: now,
      notes: result.notes,
    },
  });
  console.log(`   ~ ${domain}: platform=${result.platform} storeApiOk=${result.storeApiOk} (رده‌ی اعتماد فعلی: ${existing.trustTier} — دست‌نخورده ماند)`);
}

/**
 * فقط insert/update در Postgres — هیچ fetch زنده‌ای انجام نمی‌دهد. Idempotent:
 * اجرای دوباره `platform`/`storeApiOk` را با IRANIAN_SITE_SEEDS هم‌تراز
 * می‌کند ولی `hits`/`approved`/`rejected`/`trustTier` ردیف‌های موجود را
 * دست‌نخورده می‌گذارد (آن‌ها آمار پروب/بازبینی واقعی‌اند، نه seed).
 */
async function runSeed(): Promise<void> {
  console.log('\n   🌱 seed از IRANIAN_SITES — بدون fetch زنده\n');
  for (const { domain, platform } of IRANIAN_SITE_SEEDS) {
    const storeApiOk = TRUSTED_SEED_DOMAINS.has(domain);
    const existing = await prisma.sourceDomain.findUnique({ where: { domain } });

    if (existing) {
      if (existing.platform === platform && existing.storeApiOk === storeApiOk) {
        console.log(`   = ${domain}: از قبل هم‌تراز است (platform=${platform}, trustTier=${existing.trustTier}) — رد شد`);
        continue;
      }
      await prisma.sourceDomain.update({ where: { domain }, data: { platform, storeApiOk } });
      console.log(`   ~ ${domain}: platform=${platform} storeApiOk=${storeApiOk} (trustTier=${existing.trustTier} دست‌نخورده ماند)`);
      continue;
    }

    const trustTier = TRUSTED_SEED_DOMAINS.has(domain) ? 'trusted' : 'probation';
    await prisma.sourceDomain.create({
      data: {
        domain,
        platform,
        storeApiOk,
        trustTier,
        notes: 'seed از IRANIAN_SITES — هنوز probe نشده',
      },
    });
    console.log(`   + ${domain}: platform=${platform} storeApiOk=${storeApiOk} trustTier=${trustTier}`);
  }
}

/** ⚠️ برای هر دامنه یک GET زنده می‌زند. */
async function runProbe(domains: string[], barcode: string): Promise<void> {
  console.log(`\n   🔎 پروب ${domains.length} دامنه با بارکد نمونه ${barcode}\n`);
  for (const raw of domains) {
    const domain = normalizeDomain(raw);
    if (!domain) continue;
    const result = await probeStoreApi(domain, barcode);
    await upsertProbedDomain(domain, result);
  }
}

async function main() {
  console.log(`\n${'='.repeat(60)}\n🧭 KalaPix Source Domain Probe\n${'='.repeat(60)}`);

  const args = process.argv.slice(2);
  const seedMode = args.includes('--seed');

  if (seedMode) {
    await runSeed();
    await prisma.$disconnect();
    return;
  }

  const domainArg = args.find((a) => a.startsWith('--domain='))?.split('=')[1];
  const fileArg = args.find((a) => a.startsWith('--file='))?.split('=')[1];
  const barcodeArg = args.find((a) => a.startsWith('--barcode='))?.split('=')[1];

  if (!barcodeArg || (!domainArg && !fileArg)) {
    console.error(
      'استفاده:\n' +
        '  seed  (بدون fetch زنده):  probe:source-domain -- --seed\n' +
        '  probe (⚠️ fetch زنده):    probe:source-domain -- --domain=<domain> --barcode=<barcode>\n' +
        '                           probe:source-domain -- --file=<path-to-domain-list> --barcode=<barcode>',
    );
    process.exit(1);
  }

  const domains = domainArg
    ? [domainArg]
    : readFileSync(fileArg!, 'utf-8')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);

  await runProbe(domains, barcodeArg);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
