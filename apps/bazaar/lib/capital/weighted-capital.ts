// فاز ۱۷ گام ۵ — سرمایهٔ موزون‌زمانی هر ذی‌نفع در یک بازهٔ دوره.
// spec: docs/bazaar/features/purchasing-costing-and-investors.md §۴-۴ (فرمول) · §۶-۵ (تله)
// pack: docs/bazaar/tasks/phase-17/PACK.md ق۱۱ (`includeRetainedProfit`) · BRIEF ت۴ ت۹
//
// 🔴 تلهٔ ۶-۵: مبنای وزن `occurredAt` است، نه `createdAt` — حرکتی که ده روز با تأخیر ثبت
// شده باید همان ده روز را در وزن داشته باشد. این فایل حتی **ستون `createdAt` را در تایپ
// ورودی نمی‌پذیرد** تا این اشتباه نه فقط ممنوع، که ساختاری غیرممکن باشد.
//
// این ماژول خالص است: هیچ `db`، هیچ import اجرایی از Prisma. تایپ enum از
// @prisma/bazaar-client فقط در زمان کامپایل است و با build حذف می‌شود (همان الگوی
// lib/accounting/types.ts).
import type { $Enums } from '@prisma/bazaar-client'

export type CapitalMoveKind = $Enums.CapitalMoveKind

/** یک حرکت دفتر سرمایه — زیرمجموعهٔ ستون‌های لازم برای وزن‌دهی، نه کل مدل CapitalMove. */
export interface CapitalMoveForWeight {
  stakeholderId: string
  /** مثبت = افزایش مانده، منفی = کاهش. */
  amount: number
  /** تاریخ **رویداد** — تنها ستون تاریخ این تایپ، عمداً (تلهٔ ۶-۵ بالا). بدون `createdAt`
   *  در این تایپ، استفادهٔ اشتباه از تاریخ ثبت ساختاری غیرممکن است، نه فقط ممنوع. */
  occurredAt: Date
  kind: CapitalMoveKind
}

/** بازهٔ دوره — `from` ابتدای دوره، `to` انتهای دوره (هر دو شاملِ خودشان). */
export interface WeightRange {
  from: Date
  to: Date
}

export interface WeightedCapitalOptions {
  /**
   * ق۱۱ · BRIEF ت۹: `false` ⟹ حرکت‌های `PROFIT_RETAINED` از محاسبهٔ وزن کنار گذاشته
   * می‌شوند — ولی فقط از *این* وزن؛ مانده‌ای که صدازننده جای دیگری حساب می‌کند دست
   * نمی‌خورد. یک پارامتر، بدون تابع دوم.
   */
  includeRetainedProfit: boolean
}

const MS_PER_DAY = 24 * 60 * 60 * 1000

/**
 * سرمایهٔ موزون‌زمانی هر ذی‌نفع در `range`.
 *
 * `وزن = Σ (مانده در هر زیربازه × تعداد روزهای آن زیربازه)`.
 *
 * نتیجه فقط شامل ذی‌نفعانی است که حداقل یک حرکت مرتبط دارند (بعد از فیلتر
 * `includeRetainedProfit`) — صدازننده برای بقیه باید `map.get(id) ?? 0` بخواند.
 *
 * ساخت زیربازه‌ها از روی مقدارهای **متمایز** `occurredAt` است، نه با پیمایش روز به روز
 * (سند §۴-۴: «نه با پیمایش روزها»، برای بازه‌های چندساله همین تفاوت کارایی می‌سازد).
 *
 * حرکتی با `occurredAt` **پیش از** `range.from`: دور ریخته نمی‌شود — به مانده‌ی آغازین
 * (opening balance) کل بازه اضافه می‌شود، چون همان لحظه‌ای که دوره شروع شد آن مقدار
 * قبلاً در مانده بود. حرکتی دقیقاً روی `range.to`: در مانده‌ی باز شدنِ دورهٔ *بعدی* شمرده
 * می‌شود، نه در وزن این دوره (زیربازهٔ پس از آن طول صفر دارد) — این یک انتخاب مرزی
 * هم‌راستا با نیم‌بازهٔ باز است و مثل باقی فازبندی سند، یک دوره هر لحظه را دقیقاً یک‌بار
 * می‌شمارد.
 */
export function computeWeightedCapital(
  moves: CapitalMoveForWeight[],
  range: WeightRange,
  opts: WeightedCapitalOptions,
): Map<string, number> {
  const relevant = opts.includeRetainedProfit
    ? moves
    : moves.filter((m) => m.kind !== 'PROFIT_RETAINED')

  const byStakeholder = new Map<string, CapitalMoveForWeight[]>()
  for (const move of relevant) {
    const list = byStakeholder.get(move.stakeholderId)
    if (list) list.push(move)
    else byStakeholder.set(move.stakeholderId, [move])
  }

  const result = new Map<string, number>()
  for (const [stakeholderId, stakeholderMoves] of byStakeholder) {
    result.set(stakeholderId, weightOneStakeholder(stakeholderMoves, range))
  }
  return result
}

function weightOneStakeholder(moves: CapitalMoveForWeight[], range: WeightRange): number {
  const from = range.from.getTime()
  const to = range.to.getTime()

  let openingBalance = 0
  const deltaByTimestamp = new Map<number, number>()

  for (const move of moves) {
    const t = move.occurredAt.getTime()
    if (t <= from) {
      // پیش از (یا دقیقاً روی) شروع دوره — جزو مانده‌ی آغازین، نه یک نقطهٔ شکست جدا.
      openingBalance += move.amount
    } else if (t <= to) {
      deltaByTimestamp.set(t, (deltaByTimestamp.get(t) ?? 0) + move.amount)
    }
    // t > to: بیرون از بازه، کلاً نادیده گرفته می‌شود — برای دورهٔ بعدی است.
  }

  const breakpoints = Array.from(deltaByTimestamp.keys()).sort((a, b) => a - b)

  let balance = openingBalance
  let cursor = from
  let weight = 0

  for (const t of breakpoints) {
    weight += balance * ((t - cursor) / MS_PER_DAY)
    balance += deltaByTimestamp.get(t)!
    cursor = t
  }
  weight += balance * ((to - cursor) / MS_PER_DAY)

  return weight
}
