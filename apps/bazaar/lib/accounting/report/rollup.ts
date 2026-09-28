// فاز ۲۴ گام ۳ / کارت ۲۶ — تجمیع ردیف‌های خام حساب به سطح درخواستی (ت۴۱).
// spec: docs/bazaar/tasks/phase-24/STEP-3-PACK.md (ت۴۱)
//
// از Account.parentId بالا می‌رود، نه پیشوند کد — apps/bazaar/lib/accounting/account-code.ts
// همان استدلال را برای پارامتری‌بودن عرض کد دارد: کد تفصیلی `<معین>-<چهار رقم>` است،
// پس پیشوند رشته‌ای یک تابع کامل روی فضای کد نیست؛ زنجیرهٔ parentId مستقل از نسخهٔ
// کدینگ (ت۱۲) است.
//
// apps/bazaar/lib/accounting/tree.ts (buildAccountTree/getDescendantIds) هر دو پایین
// می‌روند (فرزندان یک گره)؛ هیچ‌کدام بالا نمی‌روند، پس تابع این فایل کپی نیست، نوشته
// شده — با همان محافظتِ حلقه که tree.ts دارد (مجموعهٔ بازدیدشده‌ها)، تا دادهٔ درخت
// خراب/حلقه‌دار یک گزارش را بی‌نهایت نکند.
import type { $Enums } from '@prisma/bazaar-client'

import type { RawAggregateRow } from './types'

type AccountLevel = $Enums.AccountLevel

const LEVEL_ORDER: Record<AccountLevel, number> = { GROUP: 0, KOL: 1, MOIN: 2, TAFSILI: 3 }

export interface RolledUpRow {
  accountId: string
  code: string
  name: string
  level: AccountLevel
  nature: $Enums.AccountNature
  /** حساب مستقیم بالاتر از سطح درخواستی سند خورده و قابل شکستن نیست (ت۴۱). */
  aboveRequestedLevel: boolean
  openingDebit: bigint
  openingCredit: bigint
  turnoverDebit: bigint
  turnoverCredit: bigint
}

interface RollupTarget {
  targetId: string
  aboveRequestedLevel: boolean
}

function resolveRollupTarget(
  accountId: string,
  requestedLevel: AccountLevel,
  byId: ReadonlyMap<string, RawAggregateRow>,
): RollupTarget {
  const requestedOrder = LEVEL_ORDER[requestedLevel]
  const start = byId.get(accountId)
  if (!start) return { targetId: accountId, aboveRequestedLevel: false }

  if (LEVEL_ORDER[start.level] <= requestedOrder) {
    // حساب خودش در همان سطح یا سطحی کلی‌تر (بالاتر) از درخواستی ثبت شده — قابل شکستن
    // به سطح ریزتر نیست، خودش یک ردیف مستقل می‌ماند.
    return { targetId: accountId, aboveRequestedLevel: LEVEL_ORDER[start.level] < requestedOrder }
  }

  // حساب ریزتر از سطح درخواستی ثبت شده — از parentId بالا می‌رویم تا به آن سطح برسیم.
  const visited = new Set<string>([accountId])
  let current = start
  for (;;) {
    if (LEVEL_ORDER[current.level] <= requestedOrder) {
      return { targetId: current.accountId, aboveRequestedLevel: LEVEL_ORDER[current.level] < requestedOrder }
    }
    if (!current.parentId || visited.has(current.parentId)) {
      // دادهٔ درخت خراب یا حلقه‌دار — همین‌جا متوقف می‌شویم؛ خود حساب ردیف می‌شود
      // به‌جای اینکه کل گزارش با throw از کار بیفتد.
      return { targetId: current.accountId, aboveRequestedLevel: LEVEL_ORDER[current.level] < requestedOrder }
    }
    visited.add(current.parentId)
    const parent = byId.get(current.parentId)
    if (!parent) {
      return { targetId: current.accountId, aboveRequestedLevel: LEVEL_ORDER[current.level] < requestedOrder }
    }
    current = parent
  }
}

/**
 * ردیف‌های خام (یک ردیف به‌ازای هر حساب سازمان) را به سطح `requestedLevel` تجمیع
 * می‌کند. حساب‌هایی که مستقیم بالاتر از سطح درخواستی سند خورده‌اند خودشان ردیف
 * می‌مانند و `aboveRequestedLevel: true` می‌گیرند.
 */
export function rollupToLevel(rows: readonly RawAggregateRow[], requestedLevel: AccountLevel): RolledUpRow[] {
  const byId = new Map(rows.map((row) => [row.accountId, row]))
  const buckets = new Map<string, RolledUpRow>()

  for (const row of rows) {
    const { targetId, aboveRequestedLevel } = resolveRollupTarget(row.accountId, requestedLevel, byId)
    const target = byId.get(targetId)
    if (!target) continue

    let bucket = buckets.get(targetId)
    if (!bucket) {
      bucket = {
        accountId: target.accountId,
        code: target.code,
        name: target.name,
        level: target.level,
        nature: target.nature,
        aboveRequestedLevel,
        openingDebit: BigInt(0),
        openingCredit: BigInt(0),
        turnoverDebit: BigInt(0),
        turnoverCredit: BigInt(0),
      }
      buckets.set(targetId, bucket)
    }
    bucket.openingDebit += row.openingDebit
    bucket.openingCredit += row.openingCredit
    bucket.turnoverDebit += row.turnoverDebit
    bucket.turnoverCredit += row.turnoverCredit
  }

  return [...buckets.values()].sort((a, b) => a.code.localeCompare(b.code))
}
