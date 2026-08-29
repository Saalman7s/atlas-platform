// جریان کاربر بند ب-۵ فاز ۳ + پیوست ۱ بند ۱-۴ (بازنویسی ۱۴۰۵/۰۶/۰۷): انتخاب نمایشگاه →
// (اگر قرارداد فعالی داشت) کد ملی/پرسنلی اختیاری → تفکیک اقلام مشمول/سایر، تخفیف فروشگاه،
// سهم شرکت، و باقیماندهٔ اعتبار — پیش از تأیید و به‌محض واردکردن کد ملی، نه فقط موقع تأیید.
// محاسبهٔ پیش‌نمایش کاملاً سمت کلاینت و با همان توابع خالص lib/pricing/compute-sponsor-split.ts
// انجام می‌شود — عدد نهایی و مصرف واقعی سقف فقط داخل تراکنش ثبت فاکتور، زیر قفل هم‌زمانی،
// دوباره محاسبه می‌شود.
'use client'

import { useEffect, useMemo } from 'react'
import { Badge, Card, Input, KeenIcon, Label } from '@atlas/ui'
import { computeCategoryDiscount, computeSplitWithoutSponsor, computeSponsorSplit } from '../../../../lib/pricing/compute-sponsor-split'
import { isValidIranianNationalId } from '../../../../lib/national-id'
import { formatToman } from '../../products/lib/format'
import { useActiveSponsors, useBeneficiaryLookup } from '../hooks/use-pos'
import { ExhibitionPicker } from './exhibition-picker'
import type { CartItem } from '../types'

interface SponsorPanelProps {
  items: CartItem[]
  exhibitionId: string | null
  onExhibitionChange: (id: string | null) => void
  sponsorCompanyId: string | null
  onSponsorCompanyChange: (id: string | null) => void
  nationalId: string
  onNationalIdChange: (value: string) => void
}

export function SponsorPanel({
  items,
  exhibitionId,
  onExhibitionChange,
  sponsorCompanyId,
  onSponsorCompanyChange,
  nationalId,
  onNationalIdChange,
}: SponsorPanelProps) {
  const activeSponsors = useActiveSponsors(exhibitionId)
  const active = activeSponsors.data?.data.items ?? []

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

  const selected = active.find((i) => i.sponsorCompanyId === sponsorCompanyId) ?? null
  const trimmedNationalId = nationalId.trim()
  const lookup = useBeneficiaryLookup(exhibitionId, sponsorCompanyId, trimmedNationalId)

  const nationalIdLooksValid = trimmedNationalId === '' || isValidIranianNationalId(trimmedNationalId)

  // گام ۱-۲ پیوست ۱: تخفیف و پایهٔ مشمول طرح، از دستهٔ خود هر قلم — مستقل از این‌که
  // نمایشگاه/شرکت پشتیبانی انتخاب شده یا نه؛ تخفیف فروشگاهی همیشه اعمال می‌شود
  const breakdown = useMemo(() => {
    let planEligibleBase = 0
    let otherItemsTotal = 0
    let discountAmount = 0
    for (const item of items) {
      const lineTotal = item.unitPrice * item.qty
      discountAmount += computeCategoryDiscount(lineTotal, item.discountPercent)
      if (item.discountPercent > 0) planEligibleBase += lineTotal
      else otherItemsTotal += lineTotal
    }
    const total = planEligibleBase + otherItemsTotal
    return { planEligibleBase, otherItemsTotal, discountAmount, total }
  }, [items])

  let split:
    | { discountAmount: number; sponsorAmount: number; customerAmount: number; eligibleAmount: number; excessAmount: number; remainingCeiling: number }
    | null = null
  if (selected && trimmedNationalId && lookup.data) {
    const s = computeSponsorSplit(
      { total: breakdown.total, discountAmount: breakdown.discountAmount, planEligibleBase: breakdown.planEligibleBase },
      lookup.data.data.usedCeiling,
      selected,
    )
    split = s
  } else if (items.length > 0) {
    const s = computeSplitWithoutSponsor({ total: breakdown.total, discountAmount: breakdown.discountAmount })
    split = { ...s, sponsorAmount: 0, eligibleAmount: 0, excessAmount: 0, remainingCeiling: 0 }
  }

  const planUsed = Boolean(split && split.sponsorAmount > 0)

  return (
    <Card className="p-4 space-y-3">
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">نمایشگاه</Label>
        <ExhibitionPicker value={exhibitionId} onChange={onExhibitionChange} />
      </div>

      {exhibitionId && active.length > 1 && (
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">شرکت پشتیبان</Label>
          <select
            className="border-input bg-background flex h-9 w-full rounded-md border px-3 text-sm"
            value={sponsorCompanyId ?? ''}
            onChange={(e) => onSponsorCompanyChange(e.target.value || null)}
          >
            <option value="">بدون شرکت پشتیبان</option>
            {active.map((i) => (
              <option key={i.sponsorCompanyId} value={i.sponsorCompanyId}>
                {i.sponsorCompanyName}
              </option>
            ))}
          </select>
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
                اعتبار این کد ملی {lookup.data.data.fullName && `· ${lookup.data.data.fullName}`}
              </p>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">مصرف‌شده تا کنون</span>
                <span className="font-mono">
                  {formatToman(lookup.data.data.usedCeiling)} از {formatToman(lookup.data.data.terms.ceilingPerPerson)}
                </span>
              </div>
              {split && (
                <>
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
                </>
              )}
            </div>
          )}
        </>
      )}

      {/* تفکیک اقلام — بند ۱-۴، مستقل از انتخاب شرکت پشتیبان */}
      {items.length > 0 && split && (
        <div className="rounded-md border border-border p-3 space-y-1 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">اقلام مشمول طرح تخفیف</span>
            <span className="font-mono">{formatToman(breakdown.planEligibleBase)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">سایر اقلام</span>
            <span className="font-mono">{formatToman(breakdown.otherItemsTotal)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">تخفیف فروشگاه</span>
            <span className="font-mono">−{formatToman(split.discountAmount)}</span>
          </div>
          {split.sponsorAmount > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">سهم {selected?.sponsorCompanyName}</span>
              <span className="font-mono">−{formatToman(split.sponsorAmount)}</span>
            </div>
          )}
          <div className="flex items-center justify-between font-medium pt-1 border-t border-border mt-1">
            <span>پرداختی مشتری</span>
            <span className="font-mono">{formatToman(split.customerAmount)}</span>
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
