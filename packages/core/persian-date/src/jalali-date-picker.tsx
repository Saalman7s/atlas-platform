'use client'

import { useMemo, useState } from 'react'
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { CalendarDays } from 'lucide-react'
import { Calendar, DateObject } from 'react-multi-date-picker'
import persian from 'react-date-object/calendars/persian'
import persian_fa from 'react-date-object/locales/persian_fa'
import gregorian from 'react-date-object/calendars/gregorian'
import gregorian_en from 'react-date-object/locales/gregorian_en'

function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)) }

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

  const selectedDate = useMemo(() => {
    if (!value) return undefined
    const d = new Date(value + 'T12:00:00')
    if (isNaN(d.getTime())) return undefined
    return new DateObject({ date: d, calendar: persian, locale: persian_fa })
  }, [value])

  const label = selectedDate ? selectedDate.format('YYYY/MM/DD') : placeholder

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
          <div className="absolute z-50 mt-1 rounded-md border border-border bg-popover shadow-md" dir="rtl">
            <Calendar
              value={selectedDate}
              onChange={(next) => {
                if (!next || Array.isArray(next)) { onChange(''); setOpen(false); return }
                const iso = next.convert(gregorian, gregorian_en).format('YYYY-MM-DD')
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
