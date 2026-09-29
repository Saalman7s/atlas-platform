'use client';

import { useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { Calendar, DateObject } from 'react-multi-date-picker';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import { formatDateToYmd } from '@/lib/date-time';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface JalaliDatePickerProps {
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function JalaliDatePicker({
  value,
  onChange,
  placeholder = 'انتخاب تاریخ',
  className,
  disabled,
}: JalaliDatePickerProps) {
  const [open, setOpen] = useState(false);

  const selectedDate = useMemo(() => {
    if (!value) return undefined;
    return new DateObject({
      date: new Date(`${value}T12:00:00`),
      calendar: persian,
      locale: persian_fa,
    });
  }, [value]);

  const label = selectedDate ? selectedDate.format('YYYY/MM/DD') : placeholder;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn('w-full justify-between font-normal', className)}
          disabled={disabled}
        >
          <span className={cn(!selectedDate && 'text-muted-foreground')}>{label}</span>
          <CalendarDays className="size-4 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          value={selectedDate}
          onChange={(next) => {
            if (!next || Array.isArray(next)) {
              onChange('');
              setOpen(false);
              return;
            }
            const gregorianDate = next.toDate();
            onChange(formatDateToYmd(gregorianDate));
            setOpen(false);
          }}
          calendar={persian}
          locale={persian_fa}
        />
      </PopoverContent>
    </Popover>
  );
}
