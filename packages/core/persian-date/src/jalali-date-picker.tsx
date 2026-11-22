'use client'

import { useMemo, useState } from 'react'
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { CalendarDays } from 'lucide-react'
import { Calendar, DateObject } from 'react-multi-date-picker'
import persian_fa from 'react-date-object/locales/persian_fa'
import { persianJalaali } from './calendars/persian-jalaali'
import { gregorianToJalali, toGregorian } from './format'

function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)) }

/**
 * `YYYY-MM-DD` → `{ year, month, day }`, read as plain digits — no `Date`, no timezone. A
 * calendar date (a birth date, a chosen day) must parse identically everywhere it is read,
 * regardless of the server's or browser's local time.
 */
function parseIsoDate(iso: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  if (!match) return null
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }
}

function zeroPad(n: number): string {
  return String(n).padStart(2, '0')
}

/** `{ year, month, day }` (Jalali) → `YYYY-MM-DD` (Gregorian ISO), via `jalaali-js` — no `Date`. */
function jalaliToIsoDate(year: number, month: number, day: number): string {
  const g = toGregorian(year, month, day)
  return `${g.year}-${zeroPad(g.month)}-${zeroPad(g.day)}`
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

  const selectedJalali = useMemo(() => {
    const parsed = value ? parseIsoDate(value) : null
    if (!parsed) return null
    return gregorianToJalali(parsed.year, parsed.month, parsed.day)
  }, [value])

  const selectedDate = useMemo(() => {
    if (!selectedJalali) return undefined
    return new DateObject({ ...selectedJalali, calendar: persianJalaali, locale: persian_fa })
  }, [selectedJalali])

  /** برچسب دکمه مستقیماً از همان y/m/d جلالی‌ای که `toGregorian`/`gregorianToJalali` تولید
   * می‌کنند ساخته می‌شود — رقم لاتین، بدون `Intl`/تایم‌زون، تا با مقدار ذخیره‌شده همیشه یکی باشد. */
  const label = useMemo(() => {
    if (!selectedJalali) return placeholder
    return `${selectedJalali.year}/${zeroPad(selectedJalali.month)}/${zeroPad(selectedJalali.day)}`
  }, [selectedJalali, placeholder])

  const minDateObj = useMemo(() => {
    const parsed = minDate ? parseIsoDate(minDate) : null
    if (!parsed) return undefined
    const j = gregorianToJalali(parsed.year, parsed.month, parsed.day)
    return new DateObject({ ...j, calendar: persianJalaali, locale: persian_fa })
  }, [minDate])

  const maxDateObj = useMemo(() => {
    const parsed = maxDate ? parseIsoDate(maxDate) : null
    if (!parsed) return undefined
    const j = gregorianToJalali(parsed.year, parsed.month, parsed.day)
    return new DateObject({ ...j, calendar: persianJalaali, locale: persian_fa })
  }, [maxDate])

  return (
    <div className={cn('relative', className)}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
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
          {/* `end-0` (inset-inline-end:0) anchors the popup's inline-end edge to the containing
              block's inline-end edge. Because the popup itself carries `dir="rtl"`, `end-0`
              resolves to the physical `right` property regardless of the page's direction, so
              the popup always grows toward the inline-start (left in RTL/Persian) and never
              overflows the viewport's inline-end edge. max-w-[calc(100vw-16px)] is a safety
              net for very narrow containing blocks (ETB-M25). */}
          <div className="absolute z-50 mt-1 end-0 max-w-[calc(100vw-16px)] rounded-md border border-border bg-popover shadow-md" dir="rtl">
            <Calendar
              value={selectedDate}
              onChange={(next) => {
                if (!next || Array.isArray(next)) { onChange(''); setOpen(false); return }
                // next.year / next.month.number / next.day: مقادیر جلالی‌ای که کاربر کلیک کرده —
                // مستقیم به jalaali-js می‌رود، بدون DateObject.convert()/Date/تایم‌زون.
                const iso = jalaliToIsoDate(next.year as number, (next.month as { number: number }).number, next.day as number)
                onChange(iso)
                setOpen(false)
              }}
              calendar={persianJalaali}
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
