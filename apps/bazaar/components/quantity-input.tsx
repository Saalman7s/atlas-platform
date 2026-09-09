// ورودی مقدار — با پشتیبانی از اعشار، ارقام فارسی، و ممیزهای رایج فارسی.
//
// ⚠️ چرا این کامپوننت لازم شد و چرا `<Input type="number">` ساده جواب نمی‌دهد:
//
// **۱. `type="number"` رشتهٔ نیمه‌تمام را دور می‌ریزد.** وقتی کاربر «۱۴.» تایپ می‌کند تا
// بعد «۲۳۵» را ادامه دهد، «14.» عدد معتبری نیست؛ مرورگر در `e.target.value` **رشتهٔ
// خالی** برمی‌گرداند، نه «14.». پس هر منطقی که مستقیم از آن مقدار بخواند، درست همان
// لحظه‌ای که کاربر ممیز می‌زند عدد را از دست می‌دهد. (گزارش سعید ۱۴۰۵/۰۶/۱۶: «وقتی .
// می‌زنم برای ممیز مشکل می‌خوره».) به همین دلیل این‌جا `type="text"` است با
// `inputMode="decimal"` تا روی موبایل هم صفحه‌کلید عددی بیاید.
//
// **۲. مقدار کنترل‌شدهٔ عددی، پیش‌نویس کاربر را می‌بلعد.** الگوی قبلی
// `value={item.qty}` با `onChange={... Number(v) || 0}` بود: به‌محض خالی‌کردن فیلد،
// صفر برمی‌گشت داخلش و دیگر پاک نمی‌شد. این **همان باگی است که یک بار در فرم فروش
// رخ داد** (گزارش سعید ۱۴۰۵/۰۶/۱۲) و آن‌جا با همین الگوی «پیش‌نویس رشته‌ای» حل شد —
// `app/(protected)/pos/components/cart-items.tsx`. این‌جا همان راه‌حل است، فقط با
// پشتیبانی اعشار به‌جای `parseInt`.
//
// قرارداد: مقدار معتبر (متناهی و بزرگ‌تر از صفر) بلافاصله به بالا داده می‌شود؛ حالت
// خالی یا نیمه‌تمام مجاز است و چیزی به بالا نمی‌رود؛ اگر کاربر فیلد را نامعتبر رها
// کند، روی blur به آخرین مقدار معتبر برمی‌گردد.
'use client'

import { useState } from 'react'
import { Input } from '@atlas/ui'

const PERSIAN_DIGITS = /[۰-۹]/g
const ARABIC_DIGITS = /[٠-٩]/g

/**
 * ارقام فارسی/عربی به لاتین، و ممیزهای رایج فارسی به نقطه.
 *
 * ⚠️ `/` عمداً به‌عنوان ممیز پذیرفته می‌شود: در فارسی «۱۴/۲۳۵» نوشتن اعشار کاملاً رایج
 * است و کاربری که این‌طور تایپ می‌کند نباید عدد غلط بگیرد. `٫` (ممیز عربی) و `،` هم
 * همین‌طور.
 */
function normalizeNumeric(raw: string, allowDecimal: boolean): string {
  let s = raw
    .replace(PERSIAN_DIGITS, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(ARABIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[٫،/]/g, '.')

  s = allowDecimal ? s.replace(/[^\d.]/g, '') : s.replace(/[^\d]/g, '')

  if (allowDecimal) {
    // فقط یک ممیز مجاز است — ممیزهای بعدی حذف می‌شوند نه اینکه ورودی رد شود، وگرنه
    // یک تایپ اشتباه کل فیلد را قفل می‌کند
    const first = s.indexOf('.')
    if (first !== -1) {
      s = s.slice(0, first + 1) + s.slice(first + 1).replace(/\./g, '')
    }
  }
  return s
}

interface QuantityInputProps {
  value: number | null
  onChange: (value: number) => void
  /**
   * برای فیلدهای اختیاری (مثل «مقدار مورد انتظار» در سند تولید). با true، خالی‌کردن
   * فیلد مقدار `null` می‌فرستد و روی blur هم برنمی‌گردد — یعنی کاربر واقعاً می‌تواند
   * پاکش کند. بدون این، کامپوننت همیشه به آخرین مقدار معتبر برمی‌گشت و فیلد اختیاری
   * عملاً اجباری می‌شد.
   */
  allowEmpty?: boolean
  onEmpty?: () => void
  /** false برای کالاهای شمارشی (COUNT) — ممیز اصلاً تایپ نمی‌شود */
  allowDecimal?: boolean
  ariaLabel?: string
  className?: string
  disabled?: boolean
}

export function QuantityInput({
  value,
  onChange,
  allowDecimal = true,
  allowEmpty = false,
  onEmpty,
  ariaLabel,
  className,
  disabled,
}: QuantityInputProps) {
  const [draft, setDraft] = useState(value === null ? '' : String(value))
  const [synced, setSynced] = useState(value)

  // مقدار از بیرون هم عوض می‌شود (افزودن دوبارهٔ همان کالا، بارگذاری فاکتور موجود).
  // الگوی رسمی React برای هم‌ترازکردن state با prop همین تنظیم حین رندر است، نه
  // useEffect — با افکت یک رندر اضافه و یک فریم عددِ کهنه دیده می‌شود.
  if (value !== synced) {
    setSynced(value)
    setDraft(value === null ? '' : String(value))
  }

  return (
    <Input
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      dir="ltr"
      className={className}
      disabled={disabled}
      aria-label={ariaLabel}
      value={draft}
      onChange={(e) => {
        const raw = normalizeNumeric(e.target.value, allowDecimal)
        setDraft(raw)
        const parsed = Number.parseFloat(raw)
        if (Number.isFinite(parsed) && parsed > 0) onChange(parsed)
        else if (allowEmpty && raw === '') onEmpty?.()
      }}
      onFocus={(e) => e.currentTarget.select()}
      onBlur={() => {
        const parsed = Number.parseFloat(draft)
        // نامعتبر یا خالی ⟹ برگشت به آخرین مقدار معتبر. معتبر ⟹ تمیزکردن شکل
        // ظاهری («14.» و «14.200» هر دو «14.2» می‌شوند) بدون تغییر خود عدد.
        if (Number.isFinite(parsed) && parsed > 0) {
          setDraft(String(parsed))
        } else if (allowEmpty) {
          setDraft('')
          onEmpty?.()
        } else {
          setDraft(value === null ? '' : String(value))
        }
      }}
    />
  )
}
