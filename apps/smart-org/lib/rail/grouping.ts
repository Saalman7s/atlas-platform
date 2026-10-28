// کارت ۴۵ — منطقِ خالصِ گروه‌بندی/مرتب‌سازی/فیلترِ ریل.
//
// 🔴 کلاینت-ایمن و خالص: بی React، بی `fetch`، بی `Date.now()` ی پنهان (زمانِ
// «حالا» همیشه آرگومان است تا مرز «دیروز/امروز» آزمون‌پذیر باشد)، و بی هیچ
// importی از `@/lib/db`، `pg`، `crypto` یا barrel ی `@/lib/console/auth`
// (کارت ۳۷ با همان import باندل کلاینت را شکست).
//
// 🔴 هیچ تاریخی از `toISOString()` رد نمی‌شود (تله‌ی `AGENTS.md`: در آفستِ
// مثبتِ تهران، `toISOString` روزِ قبل را می‌دهد). مرز روز با آفستِ ثابتِ
// تهران حساب می‌شود و برچسبِ روز با `toJalali` (تقویم جلالی، نه میلادی).
import { toJalali } from '@atlas/persian-date'
import { shortenCwd } from '@/app/dashboard/console/types'
import {
  type RailFilter,
  type RailGroup,
  type RailItem,
  type SessionClass,
} from './types'

/** آفستِ ثابتِ تهران (+۰۳:۳۰) بر حسب دقیقه. ایران از ۲۰۲۲ ساعت تابستانی
 * ندارد، پس این عدد ثابت است و مرزِ «نیمه‌شب تهران» را دقیق می‌دهد. */
export const TEHRAN_OFFSET_MINUTES = 210

/**
 * شماره‌ی روزِ تهران برای یک epoch ms — مرزش دقیقاً نیمه‌شبِ تهران است.
 * دو زمان با یک شماره، هم‌روزند؛ یعنی همان افرازی که تقویم جلالی می‌دهد
 * (روز جلالی هم از نیمه‌شبِ محلی شروع می‌شود — در `__checks__` سنجیده
 * می‌شود که این دو افراز یکی‌اند).
 */
export function tehranDayIndex(at: number): number {
  return Math.floor((at + TEHRAN_OFFSET_MINUTES * 60_000) / 86_400_000)
}

/** کلید روز به تقویم جلالی، مثل «۱۴۰۵/۰۸/۰۴». */
export function jalaliDayKey(at: number): string {
  return toJalali(new Date(at))
}

export type DateBucket = 'today' | 'yesterday' | 'week' | 'older'

export const DATE_BUCKET_ORDER: readonly DateBucket[] = ['today', 'yesterday', 'week', 'older']

export const DATE_BUCKET_LABEL: Record<DateBucket, string> = {
  today: 'امروز',
  yesterday: 'دیروز',
  week: '۷ روز گذشته',
  older: 'قدیمی‌تر',
}

/** سطلِ تاریخ یک ردیف نسبت به «حالا» (هر دو epoch ms). */
export function dateBucket(at: number, now: number): DateBucket {
  const diff = tehranDayIndex(now) - tehranDayIndex(at)
  if (diff <= 0) return 'today'
  if (diff === 1) return 'yesterday'
  if (diff <= 7) return 'week'
  return 'older'
}

/** سرگروه‌های حالت — کوتاه، برای یک خطِ سرگروه. (`consoleStrings.classLegend`
 * عمداً استفاده نشده: آن‌ها متنِ راهنما/tooltip اند و هر کدام یک جمله‌اند.) */
export const RAIL_STATUS_ORDER: readonly SessionClass[] = ['question', 'active', 'disconnected', 'calm']

export const RAIL_STATUS_LABEL: Record<SessionClass, string> = {
  question: 'منتظر پاسخ',
  active: 'در حال کار',
  disconnected: 'قطع‌شده',
  calm: 'بی‌کار یا تمام‌شده',
}

export const NO_FOLDER_LABEL = 'بدون پوشه'
export const UNKNOWN_ENV_LABEL = 'نامشخص'

/** ترتیبِ ثابتِ گروه‌بندی بر اساس نوع: گفتگو پیش از سشن. */
export const RAIL_KIND_ORDER: readonly RailItem['kind'][] = ['conversation', 'session']

export const RAIL_KIND_LABEL: Record<RailItem['kind'], string> = {
  conversation: 'گفتگوها',
  session: 'سشن‌های کنسول',
}

/**
 * یکسان‌سازی برای جست‌وجوی فارسی: ی/ك ی عربی به فارسی، ارقام فارسی/عربی به
 * لاتین، نیم‌فاصله و «ـ» به فاصله، اعراب حذف. بی این، «کارآموز» ی تایپ‌شده
 * با ي عربی هیچ ردیفی را پیدا نمی‌کند.
 */
export function normalizeFa(value: string): string {
  return value
    .replace(/[يى]/g, 'ی') // ي / ى  → ی
    .replace(/ك/g, 'ک') // ك → ک
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)) // ارقام عربی
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0)) // ارقام فارسی
    .replace(/[‌‏‎ـ]/g, ' ') // نیم‌فاصله، نشانه‌های جهت، کشیده
    .replace(/[ً-ْٰ]/g, '') // اعراب
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

/** متنی که جست‌وجو روی آن انجام می‌شود: عنوان + پوشه + ایستگاه/مدل. */
function haystack(item: RailItem): string {
  return normalizeFa([item.title, item.folder ?? '', item.env ?? ''].join(' '))
}

export function matchesSearch(item: RailItem, search: string): boolean {
  const needle = normalizeFa(search)
  if (!needle) return true
  return haystack(item).includes(needle)
}

/** فیلترهای ردیفی: نمایش گفتگو/سشن، سشن‌های پایان‌یافته، و جست‌وجو. */
export function filterRailItems(items: RailItem[], filter: RailFilter): RailItem[] {
  return items.filter((item) => {
    if (item.kind === 'conversation' && !filter.showConversations) return false
    if (item.kind === 'session' && !filter.showSessions) return false
    // 🔴 فقط `done`/`stopped` ی واقعی پنهان می‌شوند — نه هر چیزی که کلاسِ
    // رنگش خاکستری است (`idle` هم خاکستری است و باید بماند).
    if (item.kind === 'session' && item.finished && !filter.showFinished) return false
    return matchesSearch(item, filter.search)
  })
}

function compareTitles(a: RailItem, b: RailItem): number {
  const byTitle = a.title.localeCompare(b.title, 'fa')
  if (byTitle !== 0) return byTitle
  return a.id.localeCompare(b.id) // پایدار؛ دو عنوانِ یکسان هر بار یک ترتیب
}

export function sortRailItems(items: RailItem[], sortBy: RailFilter['sortBy']): RailItem[] {
  const out = [...items]
  if (sortBy === 'name') {
    out.sort(compareTitles)
    return out
  }
  out.sort((a, b) => {
    if (b.at !== a.at) return b.at - a.at // تازه‌ترین بالا
    return compareTitles(a, b)
  })
  return out
}

/**
 * ترتیبِ سرگروه‌ها در سه طبقه، تا «بدون پوشه»/«نامشخص» همیشه آخر بیفتند:
 * ۰ = ترتیبِ ثابتِ کارت (تاریخ، وضعیت)، ۱ = الفبایی (پوشه، ایستگاه)،
 * ۲ = سطلِ «نامعلوم»، همیشه ته فهرست.
 *
 * (اول با یک `rank` ی بزرگ برای سطلِ نامعلوم نوشته شده بود؛ چکِ خالص نشان
 * داد آن شکل، سطلِ نامعلوم را *قبل* از گروه‌های الفبایی می‌گذارد.)
 */
const TIER_RANKED = 0
const TIER_ALPHA = 1
const TIER_LAST = 2

interface BucketMeta {
  key: string
  label: string
  tier: number
  rank: number
}

interface Bucket extends BucketMeta {
  items: RailItem[]
}

function bucketOf(item: RailItem, filter: RailFilter, now: number): BucketMeta {
  switch (filter.groupBy) {
    case 'date': {
      const bucket = dateBucket(item.at, now)
      return {
        key: `date:${bucket}`,
        label: DATE_BUCKET_LABEL[bucket],
        tier: TIER_RANKED,
        rank: DATE_BUCKET_ORDER.indexOf(bucket),
      }
    }
    case 'status': {
      const cls = item.status
      return {
        key: `status:${cls}`,
        label: RAIL_STATUS_LABEL[cls],
        tier: TIER_RANKED,
        rank: RAIL_STATUS_ORDER.indexOf(cls),
      }
    }
    case 'folder': {
      // گفتگو `cwd` ندارد ⇒ «بدون پوشه»، و آن سطل همیشه آخر است.
      if (!item.folder) return { key: 'folder:none', label: NO_FOLDER_LABEL, tier: TIER_LAST, rank: 0 }
      return { key: `folder:${item.folder}`, label: shortenCwd(item.folder), tier: TIER_ALPHA, rank: 0 }
    }
    case 'env': {
      if (!item.env) return { key: 'env:none', label: UNKNOWN_ENV_LABEL, tier: TIER_LAST, rank: 0 }
      return { key: `env:${item.env}`, label: item.env, tier: TIER_ALPHA, rank: 0 }
    }
    case 'kind': {
      const kind = item.kind
      return {
        key: `kind:${kind}`,
        label: RAIL_KIND_LABEL[kind],
        tier: TIER_RANKED,
        rank: RAIL_KIND_ORDER.indexOf(kind),
      }
    }
    case 'none':
    default:
      return { key: 'all', label: '', tier: TIER_RANKED, rank: 0 }
  }
}

/**
 * فیلتر ⇒ گروه‌بندی ⇒ مرتب‌سازی داخل هر گروه. گروه‌های خالی رندر نمی‌شوند
 * (اصلاً ساخته نمی‌شوند). `now` اختیاری است تا مرزِ «دیروز/امروز» در
 * آزمون قابل تثبیت باشد.
 */
export function buildRailGroups(items: RailItem[], filter: RailFilter, now: number = Date.now()): RailGroup[] {
  const visible = filterRailItems(items, filter)
  const buckets = new Map<string, Bucket>()
  for (const item of visible) {
    const meta = bucketOf(item, filter, now)
    const existing = buckets.get(meta.key)
    if (existing) existing.items.push(item)
    else buckets.set(meta.key, { ...meta, items: [item] })
  }
  const ordered = [...buckets.values()].sort((a, b) => {
    if (a.tier !== b.tier) return a.tier - b.tier
    if (a.rank !== b.rank) return a.rank - b.rank
    return a.label.localeCompare(b.label, 'fa')
  })
  return ordered.map((bucket) => ({
    key: bucket.key,
    label: bucket.label,
    items: sortRailItems(bucket.items, filter.sortBy),
  }))
}

/** تعدادِ ردیفِ قابل‌نمایش — عددِ کنارِ عنوانِ هر بخش. */
export function countRailItems(items: RailItem[], filter: RailFilter): number {
  return filterRailItems(items, filter).length
}

/** `key` ی پایدارِ ردیف (کارت: `conv:<id>` / `sess:<station>:<short>`). */
export function railItemKey(item: RailItem): string {
  return item.kind === 'conversation' ? `conv:${item.id}` : `sess:${item.env}:${item.id}`
}
