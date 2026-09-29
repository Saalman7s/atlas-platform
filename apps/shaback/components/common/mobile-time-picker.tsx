'use client';

import { useMemo } from 'react';
import { Clock3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface MobileTimePickerProps {
  value?: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const HOURS = Array.from({ length: 24 }, (_, index) =>
  String(index).padStart(2, '0'),
);
const MINUTES = Array.from({ length: 12 }, (_, index) =>
  String(index * 5).padStart(2, '0'),
);
const QUICK_TIMES = ['08:00', '12:00', '16:00', '20:00'];

const parseTime = (value?: string) => {
  if (!value || !value.includes(':')) return { hour: '09', minute: '00' };
  const [hour, minute] = value.split(':');
  return {
    hour: HOURS.includes(hour) ? hour : '09',
    minute: MINUTES.includes(minute) ? minute : '00',
  };
};

export function MobileTimePicker({
  value,
  onChange,
  disabled,
}: MobileTimePickerProps) {
  const { hour, minute } = useMemo(() => parseTime(value), [value]);

  const setHour = (nextHour: string) => onChange(`${nextHour}:${minute}`);
  const setMinute = (nextMinute: string) => onChange(`${hour}:${nextMinute}`);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1.5">
          <Label>ساعت</Label>
          <Select value={hour} onValueChange={setHour} disabled={disabled}>
            <SelectTrigger>
              <SelectValue placeholder="ساعت" />
            </SelectTrigger>
            <SelectContent>
              {HOURS.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>دقیقه</Label>
          <Select value={minute} onValueChange={setMinute} disabled={disabled}>
            <SelectTrigger>
              <SelectValue placeholder="دقیقه" />
            </SelectTrigger>
            <SelectContent>
              {MINUTES.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Clock3 className="size-3.5" />
          زمان‌های سریع
        </span>
        {QUICK_TIMES.map((item) => (
          <Button
            key={item}
            type="button"
            size="sm"
            variant={value === item ? 'mono' : 'outline'}
            className="h-7 px-2 text-xs"
            onClick={() => onChange(item)}
            disabled={disabled}
          >
            {item}
          </Button>
        ))}
      </div>
    </div>
  );
}
