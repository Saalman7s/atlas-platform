'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { CalendarDays } from 'lucide-react'
import { Calendar, DateObject } from 'react-multi-date-picker'
import persian from 'react-date-object/calendars/persian'
import persian_fa from 'react-date-object/locales/persian_fa'
import gregorian from 'react-date-object/calendars/gregorian'
import gregorian_en from 'react-date-object/locales/gregorian_en'

function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)) }

/**
 * Intl.DateTimeFormat با locale فارسی و timeZone تهران — منبع اقتدار برای تبدیل میلادی↔شمسی.
 * react-date-object از الگوریتم حساب ۳۳ساله‌ای استفاده می‌کند که برای سال‌های شمسی ۱۳۰۹ و ۱۳۴۲
 * نووروز را یک روز دیرتر از مقدار صحیح حساب می‌کند؛ Intl از داده‌های CLDR استفاده می‌کند که با
 * تقویم رسمی ایران (و ثبت احوال) یکی است. برای یکسانی با toJalaliBirthDate باید از همین formatter
 * در picker هم استفاده شود.
 */
const TEHRAN_FMT = new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Asia/Tehran',
})

/**
 * پس از تبدیل DateObject → ISO با react-date-object، بررسی می‌کنیم که Intl همان تاریخ جلالی را
 * از آن ISO بازیابی کند. اگر یک روز انحراف داشت (سال‌های ۱۳۰۹ و ۱۳۴۲) ISO را یک روز عقب می‌بریم.
 * خروجی همیشه ISO‌ای است که toJalaliBirthDate آن را به tTarget تبدیل می‌کند.
 */
function intlVerifiedIso(
  jYear: number,
  jMonth: number,
  jDay: number,
  rdoIso: string,
): string {
  const target = `${jYear}/${String(jMonth).padStart(2, '0')}/${String(jDay).padStart(2, '0')}`
  const rdoDate = new Date(rdoIso + 'T12:00:00Z')
  if (TEHRAN_FMT.format(rdoDate) === target) return rdoIso
  // react-date-object یک روز جلوتر است — یک روز عقب برمی‌گردیم
  const earlier = new Date(rdoDate.getTime() - 86_400_000)
  const earlierIso = earlier.toISOString().slice(0, 10)
  if (TEHRAN_FMT.format(new Date(earlierIso + 'T12:00:00Z')) === target) return earlierIso
  return rdoIso // نباید اینجا برسیم — به مقدار اصلی fallback می‌شود
}

interface JalaliDatePickerProps {
  value?: string
  onChange: (isoValue: string) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  error?: boolean
  /** پایین‌ترین تاریخ قابل انتخاب (ISO date string) */
  minDate?: string
  /** بالاترین تاریخ قابل انتخاب (ISO date string) */
  maxDate?: string
}

export function JalaliDatePicker({
  value,
  onChange,
  placeholder = 'انتخاب تاریخ',
  className,
  disabled,
  error,
  minDate,
  maxDate,
}: JalaliDatePickerProps) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  /** Fixed-position style computed from the trigger's viewport rect when opening */
  const [popupStyle, setPopupStyle] = useState<{ top: number; right: number }>({ top: 0, right: 0 })

  const selectedDate = useMemo(() => {
    if (!value) return undefined
    const d = new Date(value + 'T12:00:00')
    if (isNaN(d.getTime())) return undefined
    return new DateObject({ date: d, calendar: persian, locale: persian_fa })
  }, [value])

  /**
   * برچسب دکمه را مستقیماً از Intl محاسبه می‌کنیم تا با آنچه toJalaliBirthDate نشان می‌دهد یکی
   * باشد. selectedDate.format() از react-date-object استفاده می‌کند که برای سال‌های ۱۳۰۹/۱۳۴۲
   * یک روز انحراف دارد.
   */
  const label = useMemo(() => {
    if (!value) return placeholder
    const d = new Date(value + 'T12:00:00Z')
    if (isNaN(d.getTime())) return placeholder
    return TEHRAN_FMT.format(d)
  }, [value, placeholder])

  const minDateObj = useMemo(() => {
    if (!minDate) return undefined
    const d = new Date(minDate + 'T00:00:00')
    return isNaN(d.getTime()) ? undefined : new DateObject({ date: d, calendar: persian, locale: persian_fa })
  }, [minDate])

  const maxDateObj = useMemo(() => {
    if (!maxDate) return undefined
    const d = new Date(maxDate + 'T23:59:59')
    return isNaN(d.getTime()) ? undefined : new DateObject({ date: d, calendar: persian, locale: persian_fa })
  }, [maxDate])

  /**
   * Compute a `position: fixed` placement for the popup based on the trigger button's
   * viewport rect. This avoids the RTL vs. absolute-positioning ambiguity that causes
   * the calendar to overflow the viewport on mobile (narrow containing blocks inside
   * doubly-padded card layouts), which makes the page shift/jump horizontally (ETB-M25).
   *
   * Strategy: right-align the popup with the button's right edge, then clamp so the
   * popup never overflows either side of the viewport (8 px margin).
   */
  const handleToggle = useCallback(() => {
    if (!open) {
      const el = triggerRef.current
      if (el) {
        const rect = el.getBoundingClientRect()
        const vw = window.innerWidth
        // RMDP applies a narrower layout below 450px (28px day cells instead of 34px)
        const calWidth = vw < 450 ? 260 : 320
        const margin = 8
        // Distance from the button's right edge to the viewport's right edge
        const preferredRight = vw - rect.right
        // Clamp so the popup's left edge stays at least `margin` px inside the viewport
        const right = Math.max(margin, Math.min(preferredRight, vw - calWidth - margin))
        setPopupStyle({ top: rect.bottom + 4, right })
      }
    }
    setOpen((v) => !v)
  }, [open])

  return (
    <div className={cn('relative', className)}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        className={cn(
          'flex h-10 w-full items-center justify-between rounded-md border bg-background px-3 py-2 text-sm ring-offset-background',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error ? 'border-destructive' : 'border-input',
          !selectedDate && 'text-muted-foreground',
        )}
      >
        <span>{label}</span>
        <CalendarDays className="size-4 text-muted-foreground shrink-0" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          {/* position:fixed keeps the popup within the viewport regardless of containing-block
              width or RTL vs LTR absolute-positioning differences (ETB-M25). */}
          <div
            style={{ position: 'fixed', top: popupStyle.top, right: popupStyle.right }}
            className="z-50 rounded-md border border-border bg-popover shadow-md"
            dir="rtl"
          >
            <Calendar
              value={selectedDate}
              onChange={(next) => {
                if (!next || Array.isArray(next)) { onChange(''); setOpen(false); return }
                // next.year / next.month.number / next.day: مقادیر جلالی که کاربر کلیک کرده
                const rdoIso = next.convert(gregorian, gregorian_en).format('YYYY-MM-DD')
                const iso = intlVerifiedIso(
                  next.year as number,
                  (next.month as { number: number }).number,
                  next.day as number,
                  rdoIso,
                )
                onChange(iso)
                setOpen(false)
              }}
              calendar={persian}
              locale={persian_fa}
              minDate={minDateObj}
              maxDate={maxDateObj}
            />
          </div>
        </>
      )}
    </div>
  )
}
