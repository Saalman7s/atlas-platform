'use client'

// lib/console/use-console-tasks.ts — کارت SMO-M31/11c.
//
// فهرست تسک‌های یک سشن (`GET /api/console/sessions/:station/:short/tasks`)
// را به‌صورت poll شده برمی‌گرداند — همان سرویسی که برای Timeline هست
// یک رویداد مجزای تسک پخش نمی‌کند (خطوطش فقط متن/state ی عمومی‌اند، نه
// شکل دقیق TaskCreate/TaskUpdate)، پس ساده‌ترین راه poll ی دوره‌ای است،
// نه اتصال به SSE ی موجود.
import { useEffect, useRef, useState } from 'react'
import type { ConsoleSessionTask } from './types'

export interface UseConsoleTasksResult {
  tasks: ConsoleSessionTask[]
  loading: boolean
  errorMessage: string | null
}

const POLL_MS = 4000

/**
 * `station`/`shortId` نال ⇒ فهرست خالی، بی fetch. `active=false` (مثلاً
 * سشن `done`/`stopped`) ⇒ یک‌بار می‌خواند و دیگر poll نمی‌کند — تسک‌های یک
 * سشن تمام‌شده دیگر عوض نمی‌شوند.
 */
export function useConsoleTasks(
  station: string | null | undefined,
  shortId: string | null | undefined,
  instance?: string | null,
  active = true,
): UseConsoleTasksResult {
  const [tasks, setTasks] = useState<ConsoleSessionTask[]>([])
  const [loading, setLoading] = useState(!!(station && shortId))
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  // آخرین نتیجه‌ی موفق را به‌صورت JSON نگه می‌داریم تا با نتیجه‌ی تازه فقط
  // وقتی واقعاً فرق دارد setState بزنیم — re-render بی‌دلیل هر ۴ ثانیه نه.
  const lastJsonRef = useRef<string | null>(null)

  useEffect(() => {
    if (!station || !shortId) {
      setTasks([])
      setLoading(false)
      return
    }

    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null

    async function poll() {
      try {
        const instanceParam = instance ? `?instance=${encodeURIComponent(instance)}` : ''
        const res = await fetch(`/api/console/sessions/${station}/${shortId}/tasks${instanceParam}`, {
          cache: 'no-store',
        })
        const data = (await res.json().catch(() => null)) as { tasks?: unknown; error?: string } | null
        if (cancelled) return
        if (!res.ok || !Array.isArray(data?.tasks)) {
          setErrorMessage((data && data.error) || 'خطای غیرمنتظره.')
          setLoading(false)
          return
        }
        setErrorMessage(null)
        const json = JSON.stringify(data.tasks)
        if (json !== lastJsonRef.current) {
          lastJsonRef.current = json
          setTasks(data.tasks as ConsoleSessionTask[])
        }
        setLoading(false)
      } catch {
        if (cancelled) return
        setErrorMessage('خطای غیرمنتظره.')
        setLoading(false)
      }
      if (!cancelled && active) {
        timer = setTimeout(() => void poll(), POLL_MS)
      }
    }

    void poll()

    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [station, shortId, instance, active])

  return { tasks, loading, errorMessage }
}
