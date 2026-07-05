'use client'

import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PLATE_LETTERS } from '@/lib/constants/vehicle'

function digitsOnly(value: string, maxLength: number) {
  return value.replace(/\D/g, '').slice(0, maxLength)
}

/**
 * ورودی پلاک خودرو، راست‌چین: [۲رقم][حرف][۳رقم] و در یک کادر مجزا [۲رقم منطقه].
 * فرمت واقعی روی پلاک با ترتیب نمایش عکس آینه‌ای است؛ همین ترتیب چپ‌به‌راست طبق
 * درخواست کاربر پیاده‌سازی شده: دو رقم، سپس حرف، سپس سه رقم، سپس کادر مجزای دو رقم.
 */
export function CarPlateInput({
  leftDigits,
  letter,
  rightDigits,
  regionCode,
  onChange,
}: {
  leftDigits: string
  letter: string
  rightDigits: string
  regionCode: string
  onChange: (next: { leftDigits: string; letter: string; rightDigits: string; regionCode: string }) => void
}) {
  return (
    <div dir="ltr" className="flex items-center gap-2 justify-end">
      <div className="flex items-center gap-1 rounded-md border border-border px-2 py-1.5">
        <Input
          className="w-12 text-center border-0 shadow-none p-0 h-auto"
          inputMode="numeric"
          maxLength={2}
          value={leftDigits}
          onChange={(e) => onChange({ leftDigits: digitsOnly(e.target.value, 2), letter, rightDigits, regionCode })}
        />
        <Select value={letter} onValueChange={(v) => onChange({ leftDigits, letter: v, rightDigits, regionCode })}>
          <SelectTrigger className="w-16 border-0 shadow-none"><SelectValue placeholder="حرف" /></SelectTrigger>
          <SelectContent>
            {PLATE_LETTERS.map((l) => (
              <SelectItem key={l} value={l}>{l}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          className="w-14 text-center border-0 shadow-none p-0 h-auto"
          inputMode="numeric"
          maxLength={3}
          value={rightDigits}
          onChange={(e) => onChange({ leftDigits, letter, rightDigits: digitsOnly(e.target.value, 3), regionCode })}
        />
      <span className="text-muted-foreground text-xs">ایران</span>
      <Input
        className="w-12 text-center rounded-md border border-border"
        inputMode="numeric"
        maxLength={2}
        value={regionCode}
        onChange={(e) => onChange({ leftDigits, letter, rightDigits, regionCode: digitsOnly(e.target.value, 2) })}
      />
      </div>

    </div>
  )
}

/** ورودی پلاک موتورسیکلت: سه رقم بالا، پنج رقم پایین، بدون حرف. */
export function MotorcyclePlateInput({
  topDigits,
  bottomDigits,
  onChange,
}: {
  topDigits: string
  bottomDigits: string
  onChange: (next: { topDigits: string; bottomDigits: string }) => void
}) {
  return (
    <div dir="ltr" className="flex flex-col items-center gap-1 w-fit rounded-md border border-border px-3 py-1.5">
      <Input
        className="w-20 text-center border-0 shadow-none p-0 h-auto"
        inputMode="numeric"
        maxLength={3}
        placeholder="۳ رقم"
        value={topDigits}
        onChange={(e) => onChange({ topDigits: digitsOnly(e.target.value, 3), bottomDigits })}
      />
      <div className="w-full border-t border-border" />
      <Input
        className="w-20 text-center border-0 shadow-none p-0 h-auto"
        inputMode="numeric"
        maxLength={5}
        placeholder="۵ رقم"
        value={bottomDigits}
        onChange={(e) => onChange({ topDigits, bottomDigits: digitsOnly(e.target.value, 5) })}
      />
    </div>
  )
}
