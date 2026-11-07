'use client'

// کارت ۴۵ — حالتِ فیلترِ ریل، به‌شکلِ یک «سیستمِ بیرونی» که React به آن
// subscribe می‌کند (`useSyncExternalStore`) و نه یک `useState` که در effect
// از `localStorage` پر شود.
//
// چرا این شکل: خواندنِ `localStorage` در effect و بعد `setFilter` دقیقاً
// همان «setState همگام داخل effect» است که `react-hooks/set-state-in-effect`
// رد می‌کند (سنجیده شد: `eslint .` روی نسخه‌ی اولِ همین کارت خطا داد)، و
// خواندنش در مقدارِ اولیه‌ی `useState` هم hydration mismatch می‌دهد چون
// سرور `localStorage` ندارد. `getServerSnapshot` هر دو مشکل را می‌بندد.
// سودِ جانبی: دو تبِ باز با رویدادِ `storage` هم‌گام می‌مانند.
import {
  DEFAULT_RAIL_FILTER,
  RAIL_FILTER_STORAGE_KEY,
  parseRailFilter,
  type RailFilter,
} from '@/lib/rail/types'

const listeners = new Set<() => void>()

/**
 * منبعِ حقیقت در حافظه. `null` = هنوز خوانده نشده.
 *
 * عمداً فقط «در حافظه» معتبر است و از `localStorage` *بازخوانی* نمی‌شود:
 * اگر نوشتن ممکن نباشد (حالت خصوصی، سیاستِ مرورگر) فیلتر باید همان نشست
 * کار کند — یک snapshot ی که هر بار از storage ی نانوشته می‌خواند، هر
 * تغییر را بی‌صدا برمی‌گرداند.
 */
let current: RailFilter | null = null

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(RAIL_FILTER_STORAGE_KEY)
  } catch {
    return null
  }
}

function emit() {
  for (const listener of listeners) listener()
}

function onStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== RAIL_FILTER_STORAGE_KEY) return
  // جست‌وجو ذخیره نمی‌شود؛ متنی که کاربر همین حالا تایپ کرده را یک تبِ
  // دیگر پاک نمی‌کند.
  current = { ...parseRailFilter(readRaw()), search: current?.search ?? '' }
  emit()
}

export function subscribeRailFilter(listener: () => void): () => void {
  listeners.add(listener)
  if (listeners.size === 1) window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) window.removeEventListener('storage', onStorage)
  }
}

export function getRailFilterSnapshot(): RailFilter {
  if (current === null) current = parseRailFilter(readRaw())
  return current
}

/** روی سرور `localStorage` وجود ندارد ⇒ همان پیش‌فرض، پس HTML ی سرور و
 * اولین رندرِ کلاینت یکی‌اند و hydration نمی‌شکند. */
export function getRailFilterServerSnapshot(): RailFilter {
  return DEFAULT_RAIL_FILTER
}

export function updateRailFilter(patch: Partial<RailFilter>): void {
  const next: RailFilter = { ...getRailFilterSnapshot(), ...patch }
  current = next
  try {
    window.localStorage.setItem(
      RAIL_FILTER_STORAGE_KEY,
      JSON.stringify({
        groupBy: next.groupBy,
        sortBy: next.sortBy,
        showConversations: next.showConversations,
        showSessions: next.showSessions,
        showFinished: next.showFinished,
      }),
    )
  } catch {
    // نوشتن ممکن نشد ⇒ فقط ماندگاری از دست می‌رود، نه کارکرد.
  }
  emit()
}

/** فقط برای آزمون/دیباگ: حافظه را خالی می‌کند تا خواندنِ بعدی تازه باشد. */
export function resetRailFilterCache(): void {
  current = null
}
