'use client'

// SMO-M36/D1 — ترجیح‌های ستون «مدیرهای هوشمند»: عرض، فیلتر (فعال/آرشیو)،
// مرتب‌سازی. همان الگوی `components/session-rail/rail-filter-store.ts`
// (`useSyncExternalStore` و نه `useState`+effect: نه hydration mismatch، نه
// `react-hooks/set-state-in-effect`؛ دو تب با رویداد `storage` هم‌گام).
// نوشتن ناممکن (حالت خصوصی) ⇒ فقط ماندگاری از دست می‌رود، نه کارکرد.
import { useSyncExternalStore } from 'react'

export type SidebarView = 'active' | 'archived'
export type SidebarSort = 'activity' | 'created' | 'name'

export interface SidebarPrefs {
  /** عرض کل سایدبار (ستون آیکون ۷۰px + ستون مدیرها) — همان `--sidebar-width`. */
  width: number
  view: SidebarView
  sort: SidebarSort
}

/** پیش‌فرض upstream ی demo4: `[--sidebar-width:290px]`. */
export const SIDEBAR_WIDTH_DEFAULT = 290
export const SIDEBAR_WIDTH_MIN = 230
export const SIDEBAR_WIDTH_MAX = 560

export const DEFAULT_SIDEBAR_PREFS: SidebarPrefs = {
  width: SIDEBAR_WIDTH_DEFAULT,
  view: 'active',
  sort: 'activity',
}

const STORAGE_KEY = 'smart-org:sidebar-managers'

export function clampSidebarWidth(value: number): number {
  if (!Number.isFinite(value)) return SIDEBAR_WIDTH_DEFAULT
  return Math.round(Math.min(SIDEBAR_WIDTH_MAX, Math.max(SIDEBAR_WIDTH_MIN, value)))
}

/** ورودی ناشناخته (نسخه‌ی قدیمی، دست‌کاری) ⇒ هر فیلد جدا به پیش‌فرض برمی‌گردد. */
export function parseSidebarPrefs(raw: string | null): SidebarPrefs {
  if (!raw) return DEFAULT_SIDEBAR_PREFS
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return DEFAULT_SIDEBAR_PREFS
  }
  if (!data || typeof data !== 'object') return DEFAULT_SIDEBAR_PREFS
  const o = data as Record<string, unknown>
  return {
    width: typeof o.width === 'number' ? clampSidebarWidth(o.width) : SIDEBAR_WIDTH_DEFAULT,
    view: o.view === 'archived' ? 'archived' : 'active',
    sort: o.sort === 'created' || o.sort === 'name' ? o.sort : 'activity',
  }
}

const listeners = new Set<() => void>()
let current: SidebarPrefs | null = null

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function emit() {
  for (const listener of listeners) listener()
}

function onStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== STORAGE_KEY) return
  current = parseSidebarPrefs(readRaw())
  emit()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  if (listeners.size === 1) window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) window.removeEventListener('storage', onStorage)
  }
}

function getSnapshot(): SidebarPrefs {
  if (current === null) current = parseSidebarPrefs(readRaw())
  return current
}

function getServerSnapshot(): SidebarPrefs {
  return DEFAULT_SIDEBAR_PREFS
}

export function updateSidebarPrefs(patch: Partial<SidebarPrefs>): void {
  const prev = getSnapshot()
  const next: SidebarPrefs = {
    ...prev,
    ...patch,
    width: clampSidebarWidth(patch.width ?? prev.width),
  }
  if (next.width === prev.width && next.view === prev.view && next.sort === prev.sort) return
  current = next
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // نوشتن ممکن نشد ⇒ فقط ماندگاری از دست می‌رود.
  }
  emit()
}

export function useSidebarPrefs(): SidebarPrefs {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
