'use client'

// اسلایدر رزومه‌ها در پنجره‌ی بخش رزومه‌ها — کارت‌ها به سبک پنل (کارت بورد ClickUp: سفید، خط ۱px،
// گوشه‌ی گرد، سایه‌ی کم). هر چند ثانیه یک کارت جلو می‌رود؛ با hover می‌ایستد. با
// prefers-reduced-motion خودکار جلو نمی‌رود.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { BadgeCheck, ChevronLeft, ChevronRight, LayoutGrid, List, MapPin } from 'lucide-react'
import type { ResumeCard } from './resume-showcase-data'

const STEP_MS = 3800
const fa = (n: number) => n.toLocaleString('fa-IR')

function Card({ c }: { c: ResumeCard }) {
  return (
    <article className="flex flex-col rounded-xl border border-[var(--lk-line)] bg-[var(--lk-paper)] p-4 shadow-[0_1px_2px_rgb(10_22_40/0.06)]">
      <div className="flex items-start gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[var(--lk-ink)] text-lg font-bold text-[var(--lk-gold)]">
          {c.name.charAt(0)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate font-bold text-[var(--lk-ink)]">{c.name}</span>
            {c.verified && <BadgeCheck className="size-4 shrink-0 text-[var(--lk-teal)]" aria-label="پروانه‌ی تأییدشده" />}
          </div>
          <div className="mt-0.5 flex items-center gap-1 text-xs text-[var(--lk-ink-muted)]">
            {c.level}
            {c.city && (
              <>
                <span>·</span>
                <MapPin className="size-3" />
                {c.city}
              </>
            )}
          </div>
        </div>
      </div>

      {c.specialties.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {c.specialties.map((s) => (
            <span key={s} className="rounded-md bg-[var(--lk-ink)]/[0.06] px-2 py-0.5 text-[11px] font-medium text-[var(--lk-ink)]">
              {s}
            </span>
          ))}
        </div>
      )}

      <dl className="mt-4 space-y-2 text-xs">
        {[
          ['سابقه', c.years ? `${fa(c.years)} سال` : '—'],
          ['ارائه‌ی خدمت', c.methods.join('، ') || '—'],
          ['مقالات', c.posts ? fa(c.posts) : '—'],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between border-b border-[var(--lk-line)] pb-2 last:border-0 last:pb-0">
            <dt className="text-[var(--lk-ink-muted)]">{k}</dt>
            <dd className="font-medium text-[var(--lk-ink)]">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-auto pt-4">
        {c.slug ? (
          <Link
            href={`/vakil/${encodeURIComponent(c.slug)}`}
            target="_blank"
            className="block rounded-lg bg-[var(--lk-ink)] py-2 text-center text-xs font-bold text-[var(--lk-paper)] transition-opacity hover:opacity-85"
          >
            مشاهده‌ی رزومه
          </Link>
        ) : (
          <span className="block rounded-lg bg-[var(--lk-ink)]/[0.06] py-2 text-center text-xs font-bold text-[var(--lk-ink)]">
            مشاهده‌ی رزومه
          </span>
        )}
      </div>
    </article>
  )
}

export function ResumeSlider({ cards }: { cards: ResumeCard[] }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const trackRef = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState(0)
  const [visible, setVisible] = useState(1)

  // پهنای یک کارت + فاصله، و تعداد کارت‌های جاشده؛ با تغییر اندازه دوباره
  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const measure = () => {
      const first = track.firstElementChild as HTMLElement | null
      if (!first) return
      const s = first.offsetWidth + 16
      setStep(s)
      setVisible(Math.max(1, Math.floor((track.offsetWidth + 16) / s)))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(track)
    return () => ro.disconnect()
  }, [])

  const last = Math.max(0, cards.length - visible)

  useEffect(() => {
    if (paused || last === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setIndex((i) => (i >= last ? 0 : i + 1)), STEP_MS)
    return () => clearInterval(t)
  }, [paused, last])

  const go = (d: number) => setIndex((i) => Math.min(last, Math.max(0, i + d)))

  return (
    <div className="flex h-full flex-col" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="flex items-center justify-between border-b border-[var(--lk-line)] px-4">
        <div className="flex items-center gap-4">
          <span className="py-3 text-sm font-bold text-[var(--lk-ink)]">رزومه‌های منتشرشده</span>
          <div className="hidden items-center gap-3 text-xs sm:flex">
            <span className="flex items-center gap-1 border-b-2 border-[var(--lk-ink)] py-3 font-bold text-[var(--lk-ink)]">
              <LayoutGrid className="size-3.5" /> کارت
            </span>
            <span className="flex items-center gap-1 py-3 text-[var(--lk-ink-muted)]">
              <List className="size-3.5" /> فهرست
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={index === 0}
            aria-label="رزومه‌ی قبلی"
            className="flex size-7 items-center justify-center rounded-md text-[var(--lk-ink)] transition-colors hover:bg-[var(--lk-ink)]/[0.06] disabled:opacity-30"
          >
            <ChevronRight className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            disabled={index >= last}
            aria-label="رزومه‌ی بعدی"
            className="flex size-7 items-center justify-center rounded-md text-[var(--lk-ink)] transition-colors hover:bg-[var(--lk-ink)]/[0.06] disabled:opacity-30"
          >
            <ChevronLeft className="size-4" />
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col justify-center overflow-hidden p-4 [mask-image:linear-gradient(to_right,transparent,black_10%)]">
        {/* در RTL کارت‌های بعدی سمت چپ‌اند؛ translateX مثبت آن‌ها را به قاب می‌آورد */}
        <div
          ref={trackRef}
          className="flex items-start gap-4 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(${index * step}px)` }}
        >
          {cards.map((c, i) => (
            <div key={c.slug ?? `${c.name}-${i}`} className="w-[82%] shrink-0 sm:w-[260px]">
              <Card c={c} />
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center gap-1.5 pb-4" aria-hidden>
        {Array.from({ length: last + 1 }, (_, i) => (
          <span
            key={i}
            className={`h-1.5 rounded-full transition-all duration-500 ${i === index ? 'w-5 bg-[var(--lk-ink)]' : 'w-1.5 bg-[var(--lk-ink)]/20'}`}
          />
        ))}
      </div>
    </div>
  )
}
