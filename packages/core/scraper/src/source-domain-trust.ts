/**
 * Pure trust-tier decision logic for `source_domains` (docs/kalapix/
 * IMAGE_COVERAGE_STRATEGY.md بخش ۳-۴). No I/O — callers own reading/writing
 * the `SourceDomain` row and re-computing `nextTrustTier` after each probe
 * result is recorded.
 *
 * اینجا در `@atlas/scraper` است، نه داخل یکی از دو سرویس، چون **هر دو**
 * سرویس به آن نیاز دارند و باید روی یک آستانه توافق داشته باشند:
 * `kalapix-worker` وقتی خودش خودکار تأیید می‌کند، و `kalapix-api` وقتی
 * اپراتور در پنل بازبینی تأیید/رد می‌زند. اگر دو کپی می‌شد، رده‌ی یک دامنه
 * بسته به اینکه کدام سرویس آخرین‌بار نوشته بود فرق می‌کرد.
 */

export type TrustTier = 'probation' | 'trusted' | 'blocked';

export type DomainStats = { approved: number; rejected: number };

/** ارتقا از probation به trusted: حداقل تعداد تأیید لازم. */
export const TRUST_UPGRADE_MIN_APPROVALS = 20;
/** ارتقا از probation به trusted: نرخ رد باید کمتر از این باشد. */
export const TRUST_UPGRADE_MAX_REJECT_RATE = 0.05;
/** تنزل از trusted به probation: نرخ رد باید از این عبور کند. */
export const TRUST_DOWNGRADE_TO_PROBATION_REJECT_RATE = 0.2;
/** تنزل به blocked (از هر رده‌ای): نرخ رد باید از این عبور کند. */
export const TRUST_DOWNGRADE_TO_BLOCKED_REJECT_RATE = 0.5;

function rejectRate({ approved, rejected }: DomainStats): number {
  const total = approved + rejected;
  return total === 0 ? 0 : rejected / total;
}

/**
 * رده‌ی اعتماد بعدی را بر اساس آمار فعلی محاسبه می‌کند. `blocked` همیشه
 * پایانی است — هرگز خودکار خارج نمی‌شود (نیاز به دخالت دستی اپراتور دارد).
 */
export function nextTrustTier(currentTier: TrustTier, stats: DomainStats): TrustTier {
  if (currentTier === 'blocked') return 'blocked';

  const rate = rejectRate(stats);
  if (rate > TRUST_DOWNGRADE_TO_BLOCKED_REJECT_RATE) return 'blocked';

  if (currentTier === 'trusted' && rate > TRUST_DOWNGRADE_TO_PROBATION_REJECT_RATE) {
    return 'probation';
  }

  if (
    currentTier === 'probation' &&
    stats.approved >= TRUST_UPGRADE_MIN_APPROVALS &&
    rate < TRUST_UPGRADE_MAX_REJECT_RATE
  ) {
    return 'trusted';
  }

  return currentTier;
}

export type SourceDomainDisposition = 'auto_approve' | 'candidate' | 'skip';

/**
 * نگاشت رده‌ی اعتماد به رفتار مسیر fetch: `blocked` هرگز استفاده نشود،
 * `probation` کاندیدا بماند برای اپراتور، `trusted` مسیر خودکار
 * (`autoApproveFromIranianSites`) را بگیرد.
 */
export function dispositionForTier(tier: TrustTier): SourceDomainDisposition {
  switch (tier) {
    case 'blocked':
      return 'skip';
    case 'trusted':
      return 'auto_approve';
    case 'probation':
      return 'candidate';
  }
}

// ---------------------------------------------------------------------------
// تطبیق URL با ردیف رجیستری
// ---------------------------------------------------------------------------

/** دامنهٔ میزبان یک URL؛ `null` اگر URL قابل تجزیه نباشد. */
export function domainOfUrl(url: string): string | null {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host || null;
  } catch {
    return null;
  }
}

/**
 * ردیف رجیستری متناظر با این URL را برمی‌گرداند — **با همان املایی که در
 * رجیستری ثبت شده**، تا فراخوان بتواند ردیف درست را به‌روز کند.
 *
 * رجیستری بعضی دامنه‌ها را با `www.` ذخیره کرده و بعضی را بدون آن، و URL
 * کاندیدا هم می‌تواند هر کدام باشد؛ پس تطبیق روی شکل بدون `www.` انجام
 * می‌شود. زیردامنه به دامنهٔ ثبت‌شده تعلق می‌گیرد (`cdn.shop.ir` ⇒ `shop.ir`)،
 * ولی دامنهٔ شبیه‌نویس نه (`notshop.ir` و `shop.ir.evil.com` رد می‌شوند).
 */
export function matchRegistryDomain(url: string, registryDomains: string[]): string | null {
  const host = domainOfUrl(url);
  if (!host) return null;
  const bare = host.replace(/^www\./, '');
  for (const registry of registryDomains) {
    const r = registry.toLowerCase().replace(/^www\./, '');
    if (bare === r || bare.endsWith(`.${r}`)) return registry;
  }
  return null;
}
