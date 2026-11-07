'use client'

// فید «تازه‌های رزومه» در پنجره‌ی بخش رزومه‌ها — مثل کانال چت هیروی clickup.com: پیام‌ها
// یکی‌یکی از پایین می‌آیند، بقیه نرم بالا می‌روند و بالای فید محو می‌شود. داده از
// resume-showcase-data.ts. با prefers-reduced-motion فید ثابت است.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Hash, Scale, SendHorizontal } from 'lucide-react'
import { branding } from '@/config/branding'
import type { FeedEvent } from './resume-showcase-data'

const STEP_MS = 2600
const KEEP = 9
const START = 5

const TONES = [
  'bg-[var(--lk-ink)] text-[var(--lk-paper)]',
  'bg-[var(--lk-teal)] text-[var(--lk-paper)]',
  'bg-[var(--lk-gold)] text-[var(--lk-ink)]',
]
const tone = (name: string) => TONES[[...name].reduce((h, c) => h + c.charCodeAt(0), 0) % TONES.length]

const rtf = new Intl.RelativeTimeFormat('fa', { numeric: 'auto' })
function ago(iso: string, now: number): string {
  const min = Math.round((new Date(iso).getTime() - now) / 60_000)
  if (min > -1) return 'همین حالا'
  if (min > -60) return rtf.format(min, 'minute')
  if (min > -60 * 24) return rtf.format(Math.round(min / 60), 'hour')
  return rtf.format(Math.round(min / 1440), 'day')
}

type Item = { key: number; e: FeedEvent }

export function ResumeFeed({ events }: { events: FeedEvent[] }) {
  const n = events.length
  const [items, setItems] = useState<Item[]>(() => events.slice(0, Math.min(START, n)).map((e, i) => ({ key: i, e })))
  const [now, setNow] = useState<number | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const next = useRef(Math.min(START, n))

  useEffect(() => {
    // زمان نسبی فقط سمت کلاینت — سرور «حالا» ی دیگری دارد
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const first = setTimeout(() => {
      setNow(Date.now())
      if (reduced) setItems(events.slice(-KEEP).map((e, i) => ({ key: i, e })))
    }, 0)
    if (n === 0 || reduced) return () => clearTimeout(first)
    const t = setInterval(() => {
      const k = next.current++
      setItems((prev) => [...prev, { key: k, e: events[k % n] }].slice(-KEEP))
      setNow(Date.now())
    }, STEP_MS)
    return () => {
      clearTimeout(first)
      clearInterval(t)
    }
  }, [events, n])

  // FLIP: فهرست را به اندازه‌ی پیام تازه پایین می‌بریم و نرم به جای خودش برمی‌گردانیم
  const lastKey = items[items.length - 1]?.key
  useLayoutEffect(() => {
    const list = listRef.current
    const last = list?.lastElementChild as HTMLElement | null
    if (!list || !last || lastKey === undefined || lastKey < START) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const h = last.offsetHeight + 16
    list.style.transition = 'none'
    list.style.transform = `translateY(${h}px)`
    void list.offsetHeight
    list.style.transition = 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1)'
    list.style.transform = 'translateY(0)'
  }, [lastKey])

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[var(--lk-line)] px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--lk-ink)]">
          <span className="flex size-5 items-center justify-center rounded-md bg-[var(--lk-teal)] text-[var(--lk-paper)]">
            <Hash className="size-3" strokeWidth={3} />
          </span>
          تازه‌های رزومه
        </div>
        <span className="flex items-center gap-1.5 text-[11px] text-[var(--lk-ink-muted)]">
          <span className="size-1.5 rounded-full bg-[var(--lk-teal)]" />
          زنده
        </span>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_28%)]">
        <div ref={listRef} className="absolute inset-x-0 bottom-0 space-y-4 px-4 pb-4 will-change-transform">
          {items.map(({ key, e }) => (
            <div
              key={key}
              className={`flex gap-2.5 ${key >= START ? 'animate-in fade-in duration-700 motion-reduce:animate-none' : ''}`}
            >
              {e.name ? (
                <span className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${tone(e.name)}`}>
                  {e.name.charAt(0)}
                </span>
              ) : (
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--lk-ink)] text-[var(--lk-gold)]">
                  <Scale className="size-4" />
                </span>
              )}
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-bold text-[var(--lk-ink)]">{e.name ?? branding.shortName}</span>
                  <span className="text-[11px] text-[var(--lk-ink-muted)]" suppressHydrationWarning>
                    {now ? ago(e.at, now) : ''}
                  </span>
                </div>
                <p className="mt-0.5 text-[13px] leading-6 text-[var(--lk-ink)]/85">{e.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* نوار نوشتن — فقط تزئین، مثل کادر پیام کانال ClickUp */}
      <div aria-hidden className="m-3 mt-0 flex items-center justify-between rounded-xl border border-[var(--lk-line)] px-3 py-2.5">
        <span className="text-xs text-[var(--lk-ink-muted)]">بنویسید در تازه‌های رزومه…</span>
        <SendHorizontal className="size-4 -scale-x-100 text-[var(--lk-ink-muted)]" />
      </div>
    </div>
  )
}
