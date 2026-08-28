// جریان کاربر بند ب-۵ فاز ۳: انتخاب نمایشگاه → (اگر قرارداد فعالی داشت) کد ملی/پرسنلی
// اختیاری → باقیماندهٔ سقف و تقسیم سه‌گانه پیش از تأیید. محاسبهٔ پیش‌نمایش کاملاً سمت
// کلاینت و با همان تابع خالص lib/pricing/compute-sponsor-split.ts انجام می‌شود — عدد نهایی
// و مصرف واقعی سقف فقط داخل تراکنش ثبت فاکتور، زیر قفل هم‌زمانی، دوباره محاسبه می‌شود.
'use client'

import { useEffect } from 'react'
import { Badge, Card, Input, KeenIcon, Label } from '@atlas/ui'
import { computeSplitWithoutSponsor, computeSponsorSplit } from '../../../../lib/pricing/compute-sponsor-split'
import { isValidIranianNationalId } from '../../../../lib/national-id'
import { formatToman } from '../../products/lib/format'
import { useActiveSponsors, useBeneficiaryLookup } from '../hooks/use-pos'
import { ExhibitionPicker } from './exhibition-picker'

interface SponsorPanelProps {
  cartTotal: number
  exhibitionId: string | null
  onExhibitionChange: (id: string | null) => void
  sponsorCompanyId: string | null
  onSponsorCompanyChange: (id: string | null) => void
  nationalId: string
  onNationalIdChange: (value: string) => void
}

export function SponsorPanel({
  cartTotal,
  exhibitionId,
  onExhibitionChange,
  sponsorCompanyId,
  onSponsorCompanyChange,
  nationalId,
  onNationalIdChange,
}: SponsorPanelProps) {
  const activeSponsors = useActiveSponsors(exhibitionId)
  const items = activeSponsors.data?.data.items ?? []

  // اگر دقیقاً یک شرکت پشتیبان فعال برای این نمایشگاه بود، خودکار انتخاب شود — اپراتور
  // معمولاً نیازی به انتخاب دستی ندارد چون در عمل یک نمایشگاه معمولاً یک اسپانسر دارد
  useEffect(() => {
    if (items.length === 1 && sponsorCompanyId !== items[0].sponsorCompanyId) {
      onSponsorCompanyChange(items[0].sponsorCompanyId)
    }
    if (items.length === 0 && sponsorCompanyId !== null) {
      onSponsorCompanyChange(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length, exhibitionId])

  const selected = items.find((i) => i.sponsorCompanyId === sponsorCompanyId) ?? null
  const trimmedNationalId = nationalId.trim()
  const lookup = useBeneficiaryLookup(exhibitionId, sponsorCompanyId, trimmedNationalId)

  const nationalIdLooksValid = trimmedNationalId === '' || isValidIranianNationalId(trimmedNationalId)

  let preview: { discountAmount: number; sponsorAmount: number; customerAmount: number; remainingCeiling: number | null } | null = null
  if (selected) {
    if (trimmedNationalId && lookup.data) {
      const split = computeSponsorSplit(cartTotal, lookup.data.data.usedCeiling, selected)
      preview = { ...split, remainingCeiling: split.remainingCeiling }
    } else if (!trimmedNationalId) {
      const split = computeSplitWithoutSponsor(cartTotal, true, selected)
      preview = { ...split, sponsorAmount: 0, remainingCeiling: null }
    }
  }

  return (
    <Card className="p-4 space-y-3">
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">نمایشگاه</Label>
        <ExhibitionPicker value={exhibitionId} onChange={onExhibitionChange} />
      </div>

      {exhibitionId && items.length > 1 && (
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">شرکت پشتیبان</Label>
          <select
            className="border-input bg-background flex h-9 w-full rounded-md border px-3 text-sm"
            value={sponsorCompanyId ?? ''}
            onChange={(e) => onSponsorCompanyChange(e.target.value || null)}
          >
            <option value="">بدون شرکت پشتیبان</option>
            {items.map((i) => (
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
            <Badge variant="success" appearance="light" size="sm">تخفیف {selected.discountPercent}٪</Badge>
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
          {trimmedNationalId && lookup.data && (
            <p className="text-xs text-muted-foreground">
              باقیماندهٔ سقف این شخص: <span className="font-mono">{formatToman(lookup.data.data.remainingCeiling)}</span>
              {lookup.data.data.fullName && ` · ${lookup.data.data.fullName}`}
            </p>
          )}

          {preview && (
            <div className="rounded-md border border-border p-3 space-y-1 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">تخفیف ما</span>
                <span className="font-mono">{formatToman(preview.discountAmount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">سهم شرکت</span>
                <span className="font-mono">{formatToman(preview.sponsorAmount)}</span>
              </div>
              <div className="flex items-center justify-between font-medium">
                <span>سهم مشتری (پرداختی)</span>
                <span className="font-mono">{formatToman(preview.customerAmount)}</span>
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  )
}
