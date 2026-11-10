'use client'

// §۲ «متن برایم تایپ شود» — جلوه‌ی تایپ فقط برای متنی که همین حالا رسید.
//
// Deliberately NOT a Metronic component: upstream has no typing effect
// anywhere (the nearest thing, `components/common/motion.tsx` in
// `@atlas/ui`, animates opacity/offset of a whole block, not characters).
// Kept local and tiny instead of added to `@atlas/ui`, because "reveal a
// transcript as it arrives" is one feature's need, not a shared primitive —
// if a second surface ever wants it, it moves to core then (قاعده‌ی ۰).
//
// Animates on MOUNT only. That is why the caller passes `animate=false` for
// rows that were server-rendered: a row keyed by its own id mounts exactly
// once, so there is no state to track "already typed" anywhere.
import { useEffect, useState } from 'react'

/** سقف کل زمان جلوه — یک تکه‌ی ۱۰ ثانیه‌ای نباید بیشتر از این طول بکشد،
 * وگرنه تایپ از صدا عقب می‌افتد و تأخیر مصنوعی می‌سازد. */
const MAX_DURATION_MS = 2_500
const FRAME_MS = 40

interface Props {
  text: string
  animate: boolean
  className?: string
}

/** کاربری که «حرکت کمتر» را در سیستم‌عامل خواسته، هیچ جلوه‌ای نمی‌گیرد. */
function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false
}

export function TypingText({ text, animate, className }: Props) {
  // تصمیم «تایپ بشود یا نه» فقط در mount گرفته می‌شود (یک ردیف با id ی
  // خودش دقیقاً یک بار mount می‌شود) ⇒ هیچ setState ی هم‌زمان در effect،
  // که قاعده‌ی `react-hooks/set-state-in-effect` هم همین را می‌خواهد.
  const [shown, setShown] = useState(() => (animate && !prefersReducedMotion() ? 0 : text.length))

  useEffect(() => {
    if (shown >= text.length) return
    const frames = Math.max(1, Math.round(MAX_DURATION_MS / FRAME_MS))
    const step = Math.max(1, Math.ceil(text.length / frames))
    const timer = setInterval(() => {
      setShown((prev) => {
        const next = prev + step
        if (next >= text.length) {
          clearInterval(timer)
          return text.length
        }
        return next
      })
    }, FRAME_MS)
    return () => clearInterval(timer)
    // `shown` عمداً در deps نیست: وگرنه هر فریم interval از نو ساخته می‌شود.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  const isTyping = shown < text.length

  return (
    <span className={className}>
      {text.slice(0, shown)}
      {isTyping && (
        // نشانگر تایپ — `aria-hidden` تا صفحه‌خوان حرف به حرف نخواند.
        <span aria-hidden className="ms-0.5 inline-block h-3.5 w-px animate-pulse bg-primary align-middle" />
      )}
    </span>
  )
}
