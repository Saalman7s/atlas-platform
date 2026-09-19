/**
 * حلقهٔ بازخورد رده‌ی اعتماد دامنه — سمت پنل بازبینی.
 *
 * چرا این وجود دارد: `source_domains.approved`/`rejected` تا ۱۴۰۵/۰۶/۲۹
 * **هیچ‌جا نوشته نمی‌شد**. نتیجه‌اش این بود که `nextTrustTier` هرگز ورودی
 * نمی‌گرفت، هیچ دامنه‌ای از `probation` بیرون نمی‌آمد، هیچ‌چیز auto-approve
 * نمی‌شد، و صف کاندیداها (۳٬۸۲۰ ردیف) با نرخ تبدیل صفر روی دست می‌ماند.
 * تأیید/رد اپراتور در همین پنل، تنها سیگنال واقعی کیفیت یک دامنه است — پس
 * باید به رجیستری برگردد.
 *
 * آستانه‌ها عمداً اینجا تکرار نشده‌اند: `nextTrustTier` از `@atlas/scraper`
 * می‌آید، همان ماژولی که `kalapix-worker` هم استفاده می‌کند — وگرنه رده‌ی یک
 * دامنه بسته به اینکه کدام سرویس آخرین‌بار نوشته، فرق می‌کرد.
 */
import { matchRegistryDomain, nextTrustTier, type TrustTier } from '@atlas/scraper';
import { Prisma } from '@prisma/kalapix-client';

type Tx = Prisma.TransactionClient;

/**
 * برای مجموعه‌ای از URLهای کاندیدا که اپراتور روی آن‌ها تصمیم گرفته،
 * `approved`/`rejected` دامنهٔ متناظر را جلو می‌برد و رده را بازحساب می‌کند.
 *
 * URLهایی که به هیچ دامنهٔ رجیستری نمی‌خورند بی‌صدا رد می‌شوند — کاندیدای
 * قدیمی گوگل/اسنپ میزبانی‌شده روی دامنه‌ای که اصلاً در رجیستری نیست، سیگنالی
 * دربارهٔ هیچ دامنه‌ای نمی‌دهد.
 *
 * `blocked` همیشه پایانی است؛ این تابع هرگز از آن خارج نمی‌کند.
 */
export async function recordCandidateReview(tx: Tx, urls: string[], outcome: 'approved' | 'rejected'): Promise<void> {
  const usable = urls.filter(Boolean);
  if (!usable.length) return;

  const registry = await tx.sourceDomain.findMany({ select: { domain: true, trustTier: true, approved: true, rejected: true } });
  if (!registry.length) return;
  const registryDomains = registry.map((r) => r.domain);

  // چند کاندیدای یک دامنه در یک تصمیم = یک سیگنال به‌ازای هر کاندیدا.
  const counts = new Map<string, number>();
  for (const url of usable) {
    const domain = matchRegistryDomain(url, registryDomains);
    if (!domain) continue;
    counts.set(domain, (counts.get(domain) ?? 0) + 1);
  }

  for (const [domain, n] of counts) {
    const row = registry.find((r) => r.domain === domain);
    if (!row) continue;
    const approved = row.approved + (outcome === 'approved' ? n : 0);
    const rejected = row.rejected + (outcome === 'rejected' ? n : 0);
    const tier = nextTrustTier(row.trustTier as TrustTier, { approved, rejected });
    await tx.sourceDomain.update({
      where: { domain },
      data: { approved, rejected, ...(tier !== row.trustTier ? { trustTier: tier } : {}) },
    });
  }
}
