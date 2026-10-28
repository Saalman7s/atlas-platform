// کارت ۴۵ — نوع‌های ریل یکپارچه‌ی چپ.
//
// 🔴 این فایل و `grouping.ts` باید **کلاینت-ایمن** بمانند: بی React، بی
// `fetch`، و بی هیچ importی از `@/lib/db`، `pg`، `crypto` یا barrel ی
// `@/lib/console/auth`. کارت ۳۷ با import از همان barrel باندل کلاینت را
// شکست؛ تنها importهای مجاز این‌جا type-only یا توابع خالصِ کلاینت-ایمن‌اند.
import type { SessionClass } from '@/app/dashboard/console/components/session-classify'

export type { SessionClass }

/**
 * یک ردیف ریل — اتحاد دو نوع ناهم‌جنس. شکل پایه از کارت ۴۵ می‌آید؛ یک فیلد
 * به آن اضافه شده است:
 *
 * `finished` — بی آن، فیلترِ «سشن‌های پایان‌یافته» قابل پیاده‌سازی نیست:
 * `classifySession` هر سه حالت `idle`/`done`/`stopped` را به یک کلاس
 * `calm` می‌نشاند، پس از روی `status` نمی‌شود «پایان‌یافته» را از «بی‌کار»
 * جدا کرد و خاموش‌بودن فیلتر، سشن‌های `idle` ی زنده را هم پنهان می‌کرد.
 * مقدارش از `state` ی خام (`done`/`stopped`) گرفته می‌شود — در `adapt.ts`.
 */
export type RailItem =
  | {
      kind: 'conversation'
      id: string
      title: string
      /** `ChatConversation.updatedAt` به‌صورت epoch ms */
      at: number
      folder: null
      /** `ChatConversation.model` — ایستگاه یا مدل Ollama؛ ممکن است `null` */
      env: string | null
      status: 'calm'
      finished: false
    }
  | {
      kind: 'session'
      id: string
      title: string
      /** `startedAt` — تنها زمانی که ردیف `claude agents` دارد */
      at: number
      /** `cwd` ی سشن */
      folder: string | null
      /** `station` */
      env: string
      status: SessionClass
      /** `state === 'done' | 'stopped'` */
      finished: boolean
    }

export type RailGroupBy = 'none' | 'date' | 'status' | 'folder' | 'env' | 'kind'
export type RailSortBy = 'recent' | 'name'

export interface RailFilter {
  groupBy: RailGroupBy
  sortBy: RailSortBy
  showConversations: boolean
  showSessions: boolean
  /** پیش‌فرض **خاموش**: روی `zeynali` در ۱۴۰۵/۰۸/۰۴ از ۷۱ سشن، ۴۰ `done`
   * و ۲۳ `stopped` بودند — بی این فیلتر ریل ۸۹٪ نویز است. */
  showFinished: boolean
  search: string
}

export const RAIL_FILTER_STORAGE_KEY = 'smart-org-rail-filter'

export const DEFAULT_RAIL_FILTER: RailFilter = {
  groupBy: 'none',
  sortBy: 'recent',
  showConversations: true,
  showSessions: true,
  showFinished: false,
  search: '',
}

const GROUP_BY_VALUES: readonly RailGroupBy[] = ['none', 'date', 'status', 'folder', 'env', 'kind']
const SORT_BY_VALUES: readonly RailSortBy[] = ['recent', 'name']

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

/**
 * خواندنِ بی‌اعتماد از `localStorage`: هر چیزِ خراب، ناشناخته، نیم‌بند یا
 * از نسخه‌ی قبلی ⇒ برگشت بی‌صدا به پیش‌فرض برای همان کلید، نه کرش و نه
 * دور انداختنِ کل حالت.
 */
export function parseRailFilter(raw: unknown): RailFilter {
  let value = raw
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value) as unknown
    } catch {
      return { ...DEFAULT_RAIL_FILTER }
    }
  }
  if (typeof value !== 'object' || value === null) return { ...DEFAULT_RAIL_FILTER }
  const o = value as Record<string, unknown>
  return {
    groupBy: pick(o.groupBy, GROUP_BY_VALUES, DEFAULT_RAIL_FILTER.groupBy),
    sortBy: pick(o.sortBy, SORT_BY_VALUES, DEFAULT_RAIL_FILTER.sortBy),
    showConversations: bool(o.showConversations, DEFAULT_RAIL_FILTER.showConversations),
    showSessions: bool(o.showSessions, DEFAULT_RAIL_FILTER.showSessions),
    showFinished: bool(o.showFinished, DEFAULT_RAIL_FILTER.showFinished),
    // جست‌وجو ذخیره نمی‌شود؛ یک ری‌لود با فیلترِ متنیِ نامرئیِ قبلی
    // «فهرست خالی شد» را بی‌دلیل توضیح‌ناپذیر می‌کند.
    search: '',
  }
}

/** یک گروهِ آماده‌ی رندر. `label` خالی ⇒ سرگروه رندر نمی‌شود (حالت «بدون گروه»). */
export interface RailGroup {
  key: string
  label: string
  items: RailItem[]
}
