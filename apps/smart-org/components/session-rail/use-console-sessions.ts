'use client'

// کارت ۴۵ — تنها جایی از ریل که شبکه می‌بیند. الگوی کامل از
// `app/dashboard/console/components/console-workspace.tsx` (همان `POLL_MS`،
// همان backoff، همان قاعده‌ی «شکستِ گذرا فهرست را خالی نمی‌کند») کپی شده و
// به یک hook درآمده تا ریل بتواند از هر دو صفحه استفاده شود. نسخه‌ی دومی از
// آن منطق نوشته نشده؛ همان شکل است با یک خروجیِ `visible`.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { consoleStrings } from '@/app/dashboard/console/strings'
import { splitSessionRows, type ConsoleSessionRow } from '@/app/dashboard/console/types'

/** 🔴 ۶ ثانیه و نه تندتر — سطلِ توکنِ session-console ۶۰ خواندن/دقیقه به‌ازای
 * توکن است و کارت ۴۰ سنجید که poll ی تندتر ۴۲۹ می‌گیرد. */
const POLL_MS = 6_000
const MAX_BACKOFF_MS = 30_000

export type ConsoleSessionsVisibility = 'unknown' | 'visible' | 'hidden'

/** نمونه‌ای که پاسخ نداد — برای هشدار یک‌خطی بالای فهرست (کارت ۶۶). */
export interface FailedInstance {
  instance: string
  message: string
}

export interface ConsoleSessionsState {
  /**
   * 🔴 هدف ۴ سعید: `'visible'` فقط با پاسخِ **۲۰۰ و `success:true`**.
   * `۴۰۴` (کاربر OWNER/PlatformAdmin نیست یا دستگاه pin نشده) و
   * `configured:false` ⇒ `'hidden'`، یعنی بخش **اصلاً** رندر نمی‌شود؛ نه
   * «خالی»، نه «قفل»، نه پیام.
   * `'unknown'` فقط پیش از اولین پاسخ است و آن هم چیزی رندر نمی‌کند.
   */
  visibility: ConsoleSessionsVisibility
  sessions: ConsoleSessionRow[]
  stationErrors: ConsoleSessionRow[]
  /** کارت ۶۶: کلید همه‌ی نمونه‌های درون دامنه — از `instances` ی پاسخ sessions.
   * آرایه‌ی خالی تا اولین پاسخ موفق. برای نمایش badge ی نمونه (> ۱). */
  instances: string[]
  /** کارت ۶۶: نمونه‌هایی که پاسخ ندادند — هشدار یک‌خطی بالای فهرست. */
  failedInstances: FailedInstance[]
  /** اولین بار‌گیری، پیش از رسیدن هر داده‌ای. */
  loading: boolean
  /** کارت ۴۰: یک شکستِ گذرا ⇒ ردیف‌های قبلی می‌مانند و فقط این `true` می‌شود. */
  disconnected: boolean
}

export function useConsoleSessions(): ConsoleSessionsState {
  const [visibility, setVisibility] = useState<ConsoleSessionsVisibility>('unknown')
  const [rows, setRows] = useState<ConsoleSessionRow[]>([])
  const [instances, setInstances] = useState<string[]>([])
  const [failedInstances, setFailedInstances] = useState<FailedInstance[]>([])
  const [loading, setLoading] = useState(true)
  const [disconnected, setDisconnected] = useState(false)

  // mutable و نه state: داخل `load` خوانده می‌شوند بی آن‌که effect دوباره
  // اجرا شود، و در closure ی `setTimeout` کهنه نمی‌شوند.
  const failureStreakRef = useRef(0)
  const everVisibleRef = useRef(false)
  /** ۴۰۴ و `configured:false` خصوصیتِ پایدارِ کاربر/دستگاه‌اند، نه خطای
   * گذرا ⇒ poll متوقف می‌شود. بی این، هر کاربر MEMBER هر ۶ ثانیه یک
   * درخواستِ محکوم‌به‌۴۰۴ می‌فرستد. (افزوده بر کارت.) */
  const stopRef = useRef(false)

  const load = useCallback(async (): Promise<void> => {
    try {
      const res = await fetch('/api/console/sessions', { cache: 'no-store' })
      if (res.status === 404) {
        stopRef.current = true
        failureStreakRef.current = 0
        setVisibility('hidden')
        setLoading(false)
        return
      }
      const data = (await res.json().catch(() => null)) as
        | {
            success?: boolean
            configured?: boolean
            sessions?: ConsoleSessionRow[]
            error?: string
            /** کارت ۶۶: کلید همه‌ی نمونه‌های درون دامنه */
            instances?: string[]
            /** کارت ۶۶: نمونه‌هایی که پاسخ ندادند */
            failed?: FailedInstance[]
          }
        | null
      if (!data) {
        failTransiently()
        return
      }
      if (data.configured === false) {
        stopRef.current = true
        failureStreakRef.current = 0
        setVisibility('hidden')
        setLoading(false)
        return
      }
      if (!data.success) {
        failTransiently()
        return
      }
      failureStreakRef.current = 0
      everVisibleRef.current = true
      setRows(Array.isArray(data.sessions) ? data.sessions : [])
      // کارت ۶۶: instances و failed را هم به‌روز کن.
      setInstances(Array.isArray(data.instances) ? (data.instances as string[]) : [])
      setFailedInstances(Array.isArray(data.failed) ? (data.failed as FailedInstance[]) : [])
      setVisibility('visible')
      setDisconnected(false)
      setLoading(false)
    } catch {
      failTransiently()
    }

    /**
     * شکست پس از آن‌که یک‌بار داده داشته‌ایم ⇒ ردیف‌ها می‌مانند و فقط نشانِ
     * «قطع شد» می‌آید. شکست پیش از اولین موفقیت ⇒ بخش همان `unknown` می‌ماند
     * و رندر نمی‌شود: یک خطای شبکه نباید بخشی را نشان دهد که ممکن است
     * کاربر اجازه‌ی دیدنش را نداشته باشد.
     */
    function failTransiently() {
      failureStreakRef.current += 1
      if (everVisibleRef.current) setDisconnected(true)
      else setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null

    async function tick() {
      await load()
      if (cancelled || stopRef.current) return
      const delay =
        failureStreakRef.current > 0
          ? Math.min(MAX_BACKOFF_MS, POLL_MS * 2 ** failureStreakRef.current)
          : POLL_MS
      timer = setTimeout(() => void tick(), delay)
    }

    void tick()
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [load])

  // کارت ۵۰: useMemo مانع از ساختن آرایه‌ی تازه در هر رندر می‌شود.
  // بدون این، rail.tsx's useEffect([sessions, stationErrors, onSessionsChange])
  // هر بار reference جدیدی می‌بیند ⇒ حلقه‌ی «Maximum update depth exceeded».
  const { sessions, stationErrors } = useMemo(() => splitSessionRows(rows), [rows])
  return { visibility, sessions, stationErrors, instances, failedInstances, loading, disconnected }
}

/** متنِ «ایستگاه X در دسترس نیست» — از رشته‌های موجودِ کنسول، نه نسخه‌ی دوم. */
export function stationErrorText(row: ConsoleSessionRow): string {
  return `${consoleStrings.stationErrorPrefix} «${row.stationLabel ?? row.station}» ${consoleStrings.stationErrorSuffix}`
}
