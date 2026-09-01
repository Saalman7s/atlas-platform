// جریان کاربر بند ب-۵ فاز ۳ + پیوست ۱ بند ۱-۴ (بازنویسی ۱۴۰۵/۰۶/۰۷): انتخاب نمایشگاه →
// (اگر قرارداد فعالی داشت) کد ملی/پرسنلی اختیاری → تفکیک اقلام مشمول/سایر، تخفیف فروشگاه،
// سهم شرکت، و باقیماندهٔ اعتبار — پیش از تأیید و به‌محض واردکردن کد ملی، نه فقط موقع تأیید.
//
// ۱۴۰۵/۰۶/۰۹: خودِ محاسبه از این‌جا به `hooks/use-sponsor-split.ts` منتقل شد تا کارت جمع
// فاکتور هم به همان اعداد دسترسی داشته باشد. این کامپوننت حالا فقط نمایشی است. عدد نهایی
// و مصرف واقعی سقف همچنان فقط داخل تراکنش ثبت فاکتور، زیر قفل هم‌زمانی، دوباره محاسبه می‌شود.
'use client'

import { useEffect } from 'react'
import {
  Badge,
  Card,
  Input,
  KeenIcon,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui'
import { isValidIranianNationalId } from '@/lib/national-id'

// Radix Select آیتم با value="" را نمی‌پذیرد — پس گزینهٔ «بدون شرکت پشتیبان» یک مقدار
// نگهبان (sentinel) دارد و در onChange دوباره به null نگاشت می‌شود
const NONE_SPONSOR = '__none__'
import { formatToman } from '../../products/lib/format'
import { ExhibitionPicker } from './exhibition-picker'
import type { CartTotals } from '@/lib/pricing/compute-cart-totals'
import type { SponsorSplitPreview } from '../hooks/use-sponsor-split'

interface SponsorPanelProps {
  totals: CartTotals
  split: SponsorSplitPreview
  showExhibitionPicker: boolean
  exhibitionId: string | null
  onExhibitionChange: (id: string | null) => void
  sponsorCompanyId: string | null
  onSponsorCompanyChange: (id: string | null) => void
  nationalId: string
  onNationalIdChange: (value: string) => void
}

export function SponsorPanel({
  totals,
  split,
  showExhibitionPicker,
  exhibitionId,
  onExhibitionChange,
  sponsorCompanyId,
  onSponsorCompanyChange,
  nationalId,
  onNationalIdChange,
}: SponsorPanelProps) {
  const { active, selected, lookup } = split

  // اگر دقیقاً یک شرکت پشتیبان فعال برای این نمایشگاه بود، خودکار انتخاب شود — اپراتور
  // معمولاً نیازی به انتخاب دستی ندارد چون در عمل یک نمایشگاه معمولاً یک اسپانسر دارد
  useEffect(() => {
    if (active.length === 1 && sponsorCompanyId !== active[0].sponsorCompanyId) {
      onSponsorCompanyChange(active[0].sponsorCompanyId)
    }
    if (active.length === 0 && sponsorCompanyId !== null) {
      onSponsorCompanyChange(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active.length, exhibitionId])

  const trimmedNationalId = nationalId.trim()
  const nationalIdLooksValid = trimmedNationalId === '' || isValidIranianNationalId(trimmedNationalId)
  const planUsed = split.sponsorAmount > 0

  return (
    <Card className="p-4 space-y-3">
      {showExhibitionPicker && (
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">نمایشگاه</Label>
          <ExhibitionPicker value={exhibitionId} onChange={onExhibitionChange} />
        </div>
      )}

      {exhibitionId && active.length > 1 && (
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">شرکت پشتیبان</Label>
          <Select
            value={sponsorCompanyId ?? NONE_SPONSOR}
            onValueChange={(v) => onSponsorCompanyChange(v === NONE_SPONSOR ? null : v)}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="بدون شرکت پشتیبان" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE_SPONSOR}>بدون شرکت پشتیبان</SelectItem>
              {active.map((i) => (
                <SelectItem key={i.sponsorCompanyId} value={i.sponsorCompanyId}>
                  {i.sponsorCompanyName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {selected && (
        <>
          <div className="flex items-center gap-2">
            <Badge variant="info" appearance="light" size="sm">{selected.sponsorCompanyName}</Badge>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pos-national-id" className="text-xs text-muted-foreground">
              کد ملی یا کد پرسنلی مشتری (اختیاری)
            </Label>
            <Input
              id="pos-national-id"
              dir="ltr"
              placeholder="بدون آن فاکتور عادی است"
              value={nationalId}
              onChange={(e) => onNationalIdChange(e.target.value)}
            />
            {!nationalIdLooksValid && (
              <p className="text-xs text-warning flex items-center gap-1">
                <KeenIcon icon="information-2" className="size-3.5" />
                رقم کنترلی این کد ملی درست به‌نظر نمی‌رسد — اگر کد پرسنلی است مشکلی نیست
              </p>
            )}
          </div>

          {trimmedNationalId && lookup.isLoading && (
            <p className="text-xs text-muted-foreground">در حال بررسی سقف...</p>
          )}

          {/* اعتبار این کد ملی — بند ۱-۴: هم به‌محض واردکردن کد ملی، هم پیش از تأیید */}
          {trimmedNationalId && lookup.data && (
            <div className="rounded-md border border-border p-3 space-y-1 text-sm">
              <p className="text-xs font-medium text-muted-foreground">
                اعتبار این کد ملی {lookup.data.fullName && `· ${lookup.data.fullName}`}
              </p>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">مصرف‌شده تا کنون</span>
                <span className="font-mono">
                  {formatToman(lookup.data.usedCeiling)} از {formatToman(lookup.data.terms.ceilingPerPerson)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">با این فاکتور</span>
                <span className="font-mono">{formatToman(split.eligibleAmount)}</span>
              </div>
              <div className="flex items-center justify-between font-medium">
                <span>باقیمانده</span>
                <span className="font-mono">
                  {formatToman(split.remainingCeiling)}
                  {' '}
                  (سهم شرکت: {formatToman(Math.round((selected.companyPercent / 100) * split.remainingCeiling))})
                </span>
              </div>
              {split.excessAmount > 0 && (
                <p className="text-xs text-warning flex items-center gap-1 pt-1">
                  <KeenIcon icon="information-2" className="size-3.5" />
                  {formatToman(split.excessAmount)} از اقلام مشمول طرح، مازاد بر سقف است — مشتری خودش می‌پردازد
                </p>
              )}
            </div>
          )}
        </>
      )}

      {/* تفکیک اقلام — بند ۱-۴، مستقل از انتخاب شرکت پشتیبان */}
      {totals.subtotal > 0 && (
        <div className="rounded-md border border-border p-3 space-y-1 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">اقلام مشمول طرح تخفیف</span>
            <span className="font-mono">{formatToman(totals.planEligibleBase)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">سایر اقلام</span>
            <span className="font-mono">{formatToman(totals.otherItemsTotal)}</span>
          </div>
        </div>
      )}

      {/* یادآوری امضای فرم — بند ۱-۵: واضح، نه کم‌رنگ */}
      {planUsed && (
        <div className="rounded-md border-2 border-warning bg-warning/10 p-3 flex items-start gap-2">
          <KeenIcon icon="information-5" className="size-5 text-warning shrink-0 mt-0.5" />
          <p className="text-sm font-medium text-warning-foreground">
            این خرید از طرح شرکت پشتیبان استفاده می‌کند — حتماً فرم کاغذی روی میز را امضا بگیرید.
          </p>
        </div>
      )}
    </Card>
  )
}
