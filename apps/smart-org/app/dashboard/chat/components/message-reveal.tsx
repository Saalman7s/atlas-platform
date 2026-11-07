'use client'

// SMO-M36/G — how a NEW message enters the thread (Saeed 08/18).
//
// Only for a message that arrived live while the reader was at the bottom of
// the thread — `session-chat.tsx` decides that and passes `animate`. History,
// the first load and «پیام‌های قبلی» never get here with `animate: true`.
//
//  · `FadeInMessage` — entry: fade + a short slide up (tw-animate-css, the
//    same `animate-in` utilities Metronic ships; no new library).
//  · `TypedMessage` — the assistant's text appears word by word, capped at
//    ~1.5 s per message. The partial text is rendered through the same
//    `<Markdown>` each step, and the FULL text is laid out underneath it
//    (`invisible`, same grid cell), so the bubble has its final height from
//    the first frame: scrolling to the start of the message is exact and
//    nothing below it jumps while it types.
//
// `prefers-reduced-motion: reduce` ⇒ no typing (full text at once) and
// `motion-reduce:animate-none` on the entry.
import { useEffect, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Markdown } from '../markdown'

/** Hard cap on the typing reveal of one message. */
const TYPING_MAX_MS = 1500
/** A short message still reads as typing, not as a blink. */
const TYPING_MIN_MS = 300
const TYPING_PER_WORD_MS = 45

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])
  return reduced
}

/** Same check, for code outside render (scroll behaviour in a layout effect). */
export function prefersReducedMotionNow(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Split into alternating word / whitespace tokens (`split` with a capture group). */
function tokenize(text: string): { tokens: string[]; words: number } {
  const tokens = text.split(/(\s+)/)
  let words = 0
  for (const t of tokens) if (t && !/^\s+$/.test(t)) words++
  return { tokens, words }
}

/** The first `n` words of `tokens`, whitespace between them kept as-is. */
function firstWords(tokens: string[], n: number): string {
  let out = ''
  let seen = 0
  for (const t of tokens) {
    if (t && !/^\s+$/.test(t)) {
      if (seen >= n) break
      seen++
    }
    out += t
  }
  return out.trimEnd()
}

export function TypedMessage({
  text,
  animate,
  final,
}: {
  text: string
  animate: boolean
  /** What to render once typing is over (and when not animating); default `<Markdown text>`. */
  final?: ReactNode
}) {
  const prefersReduced = usePrefersReducedMotion()
  const shouldAnimate = animate && !prefersReduced
  const [shown, setShown] = useState(shouldAnimate ? '' : text)
  const [done, setDone] = useState(!shouldAnimate)

  useEffect(() => {
    if (!shouldAnimate || done) return
    const { tokens, words } = tokenize(text)
    if (words <= 1) {
      const id = requestAnimationFrame(() => {
        setShown(text)
        setDone(true)
      })
      return () => cancelAnimationFrame(id)
    }
    const duration = Math.min(TYPING_MAX_MS, Math.max(TYPING_MIN_MS, words * TYPING_PER_WORD_MS))
    let start: number | null = null
    let lastCount = 0
    let frame = 0
    const step = (now: number) => {
      if (start === null) start = now
      const count = Math.min(words, Math.ceil(((now - start) / duration) * words))
      if (count >= words) {
        setShown(text)
        setDone(true)
        return
      }
      if (count !== lastCount) {
        lastCount = count
        setShown(firstWords(tokens, count))
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [text, shouldAnimate, done])

  if (!shouldAnimate || done) return <>{final ?? <Markdown text={text} />}</>

  return (
    <div className="grid">
      {/* Final layout, reserved: the bubble never grows while it types. */}
      <div aria-hidden className="invisible [grid-area:1/1]">
        <Markdown text={text} />
      </div>
      <div className="[grid-area:1/1]">
        <Markdown text={shown} />
      </div>
    </div>
  )
}

/**
 * Entry animation of a new bubble. `freshKey` marks the element so the thread
 * can scroll to the START of it (`[data-fresh-key]`) when it arrives.
 */
export function FadeInMessage({
  children,
  animate,
  freshKey,
}: {
  children: ReactNode
  animate: boolean
  freshKey?: string
}) {
  return (
    <div
      data-fresh-key={animate ? freshKey : undefined}
      className={cn(
        animate && 'animate-in fade-in slide-in-from-bottom-2 duration-300 ease-out fill-mode-both motion-reduce:animate-none',
      )}
    >
      {children}
    </div>
  )
}
