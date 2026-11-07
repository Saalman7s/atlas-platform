'use client'

// lib/console/use-console-subagents.ts — کارت SMO-M35/F.
//
// فهرست دستیارهای (sub-agent) یک سشن
// (`GET /api/console/sessions/:station/:short/subagents`)
// را به‌صورت poll شده برمی‌گرداند. چون endpoint مستقل است
// (نه SSE) ساده‌ترین راه poll ی دوره‌ای است — همان الگوی
// `use-console-tasks.ts`.
import { useEffect, useRef, useState } from 'react'
import type { ConsoleSessionSubagent } from './types'

export interface UseConsoleSubagentsResult {
  subagents: ConsoleSessionSubagent[]
  loading: boolean
  errorMessage: string | null
}

const POLL_MS = 4000

/**
 * `station`/`shortId` نال ⇒ فهرست خالی، بی fetch. `active=false` (سشن
 * `done`/`stopped`) ⇒ یک‌بار می‌خواند و دیگر poll نمی‌کند — دستیارهای یک
 * سشن تمام‌شده دیگر عوض نمی‌شوند.
 */
export function useConsoleSubagents(
  station: string | null | undefined,
  shortId: string | null | undefined,
  instance?: string | null,
  active = true,
): UseConsoleSubagentsResult {
  const [subagents, setSubagents] = useState<ConsoleSessionSubagent[]>([])
  const [loading, setLoading] = useState(!!(station && shortId))
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  // آخرین نتیجه‌ی موفق را به‌صورت JSON نگه می‌داریم تا با نتیجه‌ی تازه فقط
  // وقتی واقعاً فرق دارد setState بزنیم — re-render بی‌دلیل هر ۴ ثانیه نه.
  const lastJsonRef = useRef<string | null>(null)

  useEffect(() => {
    if (!station || !shortId) {
      setSubagents([])
      setLoading(false)
      return
    }

    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null

    async function poll() {
      try {
        const instanceParam = instance ? `?instance=${encodeURIComponent(instance)}` : ''
        const res = await fetch(`/api/console/sessions/${station}/${shortId}/subagents${instanceParam}`, {
          cache: 'no-store',
        })
        const data = (await res.json().catch(() => null)) as { subagents?: unknown; error?: string } | null
        if (cancelled) return
        if (!res.ok || !Array.isArray(data?.subagents)) {
          setErrorMessage((data && data.error) || 'خطای غیرمنتظره.')
          setLoading(false)
          return
        }
        setErrorMessage(null)
        const json = JSON.stringify(data.subagents)
        if (json !== lastJsonRef.current) {
          lastJsonRef.current = json
          setSubagents(data.subagents as ConsoleSessionSubagent[])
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

  return { subagents, loading, errorMessage }
}
