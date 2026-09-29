'use client';

import { useMemo, useRef } from 'react';
import Picker from 'react-mobile-picker';
import { Clock3 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ClockTimePickerProps {
  value?: string; // HH:MM format
  onChange: (value: string) => void;
  disabled?: boolean;
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) =>
  String(i).padStart(2, '0'),
);

// زمان‌های پربازدید شبکه‌های اجتماعی ایران
const QUICK_TIMES = ['08:00', '13:00', '18:00', '21:00'];

const parseTime = (value?: string) => {
  if (!value || !value.includes(':')) return { hour: '09', minute: '00' };
  const [h, m] = value.split(':');
  return {
    hour: HOURS.includes(h) ? h : '09',
    minute: MINUTES.includes(m) ? m : '00',
  };
};

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

// ارث بری فونت وزیر از والد
const inputStyle: React.CSSProperties = {
  fontFamily: 'inherit',
  fontFeatureSettings: 'inherit',
};

export function ClockTimePicker({
  value,
  onChange,
  disabled,
}: ClockTimePickerProps) {
  const { hour, minute } = useMemo(() => parseTime(value), [value]);
  const pickerValue = useMemo(() => ({ hour, minute }), [hour, minute]);

  const hourInputRef = useRef<HTMLInputElement>(null);
  const minuteInputRef = useRef<HTMLInputElement>(null);
  // بافر رقم‌های تایپ‌شده برای ساعت و دقیقه — مستقل از state
  const hourBuffer = useRef('');
  const minuteBuffer = useRef('');

  const handlePickerChange = (newValue: { hour: string; minute: string }) => {
    onChange(`${newValue.hour}:${newValue.minute}`);
  };

  /* -------- ساعت -------- */

  const handleHourFocus = () => {
    hourBuffer.current = '';
    hourInputRef.current?.select();
  };

  const handleHourKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (/^\d$/.test(e.key)) {
      e.preventDefault();
      const buf = hourBuffer.current + e.key;
      hourBuffer.current = buf;
      const clamped = clamp(parseInt(buf, 10), 0, 23);
      onChange(`${String(clamped).padStart(2, '0')}:${minute}`);

      if (buf.length >= 2) {
        // پس از ۲ رقم ساعت، خودکار به دقیقه برو
        hourBuffer.current = '';
        minuteBuffer.current = '';
        minuteInputRef.current?.focus();
        minuteInputRef.current?.select();
      }
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      hourBuffer.current = '';
      onChange(`00:${minute}`);
    }
    // Tab، Arrow و بقیه کلیدها آزادند
  };

  /* -------- دقیقه -------- */

  const handleMinuteFocus = () => {
    minuteBuffer.current = '';
    minuteInputRef.current?.select();
  };

  const handleMinuteKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (/^\d$/.test(e.key)) {
      e.preventDefault();
      const buf = minuteBuffer.current + e.key;
      minuteBuffer.current = buf;
      const clamped = clamp(parseInt(buf, 10), 0, 59);
      onChange(`${hour}:${String(clamped).padStart(2, '0')}`);

      if (buf.length >= 2) {
        minuteBuffer.current = '';
        minuteInputRef.current?.blur();
      }
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      minuteBuffer.current = '';
      onChange(`${hour}:00`);
    }
  };

  return (
    <div
      className={
        disabled ? 'opacity-50 pointer-events-none select-none' : undefined
      }
    >
      {/* نمایش و ورودی ساعت — LTR تا ترتیب HH:MM درست باشد */}
      <div className="flex items-center justify-center gap-1 mb-3" dir="ltr">
        <input
          ref={hourInputRef}
          type="text"
          inputMode="numeric"
          value={hour}
          onFocus={handleHourFocus}
          onKeyDown={handleHourKeyDown}
          onChange={() => {
            /* مقدار از طریق onKeyDown کنترل می‌شود */
          }}
          disabled={disabled}
          style={inputStyle}
          className="w-16 text-center text-4xl font-bold tabular-nums bg-transparent border-0 border-b-2 border-primary/40 focus:border-primary focus:outline-none cursor-text"
        />
        <span className="text-3xl font-bold text-muted-foreground select-none pb-0.5">
          :
        </span>
        <input
          ref={minuteInputRef}
          type="text"
          inputMode="numeric"
          value={minute}
          onFocus={handleMinuteFocus}
          onKeyDown={handleMinuteKeyDown}
          onChange={() => {
            /* مقدار از طریق onKeyDown کنترل می‌شود */
          }}
          disabled={disabled}
          style={inputStyle}
          className="w-16 text-center text-4xl font-bold tabular-nums bg-transparent border-0 border-b-2 border-primary/40 focus:border-primary focus:outline-none cursor-text"
        />
      </div>

      {/* چرخ اسکرول — dir="ltr" تا ساعت سمت چپ و دقیقه سمت راست باشد */}
      <div
        className="relative rounded-xl border border-border overflow-hidden bg-background"
        dir="ltr"
      >
        {/* خط راهنمای انتخاب */}
        <div
          className="absolute inset-x-0 pointer-events-none z-10 border-y border-primary/30"
          style={{ top: '50%', transform: 'translateY(-50%)', height: 44 }}
        />

        <Picker
          value={pickerValue}
          onChange={handlePickerChange}
          height={180}
          itemHeight={44}
          wheelMode="natural"
          className="!bg-transparent"
        >
          <Picker.Column name="hour" className="!bg-transparent">
            {HOURS.map((h) => (
              <Picker.Item key={h} value={h}>
                {({ selected }: { selected: boolean }) => (
                  <span
                    className={
                      selected
                        ? 'text-2xl font-bold text-foreground tabular-nums'
                        : 'text-base text-muted-foreground/60 tabular-nums'
                    }
                  >
                    {h}
                  </span>
                )}
              </Picker.Item>
            ))}
          </Picker.Column>

          <div className="flex items-center justify-center px-1 text-xl font-bold text-muted-foreground select-none">
            :
          </div>

          <Picker.Column name="minute" className="!bg-transparent">
            {MINUTES.map((m) => (
              <Picker.Item key={m} value={m}>
                {({ selected }: { selected: boolean }) => (
                  <span
                    className={
                      selected
                        ? 'text-2xl font-bold text-foreground tabular-nums'
                        : 'text-base text-muted-foreground/60 tabular-nums'
                    }
                  >
                    {m}
                  </span>
                )}
              </Picker.Item>
            ))}
          </Picker.Column>
        </Picker>
      </div>

      {/* زمان‌های سریع — لیبل در خط اول، دکمه‌ها در خط دوم */}
      <div className="flex flex-col gap-2 mt-3">
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Clock3 className="size-3.5" />
          زمان‌های پربازدید
        </span>
        <div className="flex gap-2" dir="ltr">
          {QUICK_TIMES.map((t) => (
            <Button
              key={t}
              type="button"
              size="sm"
              variant={value === t ? 'mono' : 'outline'}
              onClick={() => onChange(t)}
              disabled={disabled}
              style={{ fontFamily: 'inherit', fontFeatureSettings: 'inherit' }}
              className="tabular-nums"
            >
              {t}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
