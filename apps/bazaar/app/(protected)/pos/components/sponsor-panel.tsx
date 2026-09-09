// کارت «مشتری» صفحهٔ فروش — پیوست ۱ بند ۱-۴: کد ملی اختیاری → تفکیک اقلام مشمول/سایر،
// تخفیف فروشگاه، سهم شرکت، و باقیماندهٔ اعتبار — پیش از تأیید و به‌محض واردکردن کد ملی،
// نه فقط موقع تأیید.
//
// ۱۴۰۵/۰۶/۰۹: خودِ محاسبه از این‌جا به `hooks/use-sponsor-split.ts` منتقل شد تا کارت جمع
// فاکتور هم به همان اعداد دسترسی داشته باشد. این کامپوننت حالا فقط نمایشی است. عدد نهایی
// و مصرف واقعی سقف همچنان فقط داخل تراکنش ثبت فاکتور، زیر قفل هم‌زمانی، دوباره محاسبه می‌شود.
//
// ۱۴۰۵/۰۶/۱۲ — سه تغییر، همه از بازخورد سعید:
//  ۱) «هر کاراکتری که در کد ملی می‌زنی کل UI تکان می‌خورد»: استعلام فقط با کد ۱۰رقمیِ
//     کامل انجام می‌شود (`use-pos.ts`)، پس بلوک‌های شرطی سر هر کلید ظاهر/ناپدید نمی‌شوند.
//  ۲) «فهمش مشکله»: عبارت‌های کارت اعتبار ساده شدند و ردیف پررنگ حالا سهم شرکت در همین
//     فاکتور است — نه درصدی از باقیماندهٔ سقف، که عدد بی‌مصرفی بود و گیج می‌کرد.
//  ۳) «در حالت عادی این عدد و رقم‌ها اذیت‌کننده است»: کارت اعتبار و تفکیک اقلام رفتند
//     داخل یک بازشوی بستهٔ پیش‌فرض. فقط هشدار رقم کنترلی بیرون ماند، چون اپراتور باید
//     بدون بازکردن چیزی بفهمد کد را اشتباه زده.
//  ۴) انتخابگر نمایشگاه کلاً حذف شد: «بدون کد ملی عادی می‌شود، با کد ملی نمایشگاهی» —
//     پس دورهٔ جاری فقط از تنظیمات فروشگاه می‌آید و اپراتور سر صندوق چیزی انتخاب نمی‌کند.
//     مدیریت خودِ نمایشگاه‌ها رفت به `/exhibitions`. کد ملی آمد بالا و زیرش شمارهٔ موبایل
//     مشتری اضافه شد (`Invoice.customerPhone` از قبل در اسکیما و API بود، فقط UI نداشت).
'use client'

import { useEffect, useState } from 'react'
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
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
import { parseMemberKey } from '@/lib/sponsor/member-key'

// Radix Select آیتم با value="" را نمی‌پذیرد — پس گزینهٔ «بدون شرکت پشتیبان» یک مقدار
// نگهبان (sentinel) دارد و در onChange دوباره به null نگاشت می‌شود
const NONE_SPONSOR = '__none__'
import { formatToman } from '../../products/lib/format'
import type { CartTotals } from '@/lib/pricing/compute-cart-totals'
import type { SponsorSplitPreview } from '../hooks/use-sponsor-split'

interface SponsorPanelProps {
  totals: CartTotals
  split: SponsorSplitPreview
  /** برای افکتِ انتخاب خودکار شرکت پشتیبان — از تنظیمات فروشگاه می‌آید، نه از انتخاب اپراتور */
  exhibitionId: string | null
  sponsorCompanyId: string | null
  onSponsorCompanyChange: (id: string | null) => void
  nationalId: string
  onNationalIdChange: (value: string) => void
  customerName: string
  onCustomerNameChange: (value: string) => void
  customerPhone: string
  onCustomerPhoneChange: (value: string) => void
}

/** ردیف «برچسب … عدد» — تکرارش در چند جای این پنل بود، یک بار نوشته شد */
function DetailRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className={strong ? 'text-sm text-mono font-medium' : 'text-sm text-secondary-foreground'}>
        {label}
      </span>
      <span className={`font-mono text-sm ${strong ? 'font-semibold text-mono' : 'text-foreground'}`}>
        {value}
      </span>
    </div>
  )
}

export function SponsorPanel({
  totals,
  split,
  exhibitionId,
  sponsorCompanyId,
  onSponsorCompanyChange,
  nationalId,
  onNationalIdChange,
  customerName,
  onCustomerNameChange,
  customerPhone,
  onCustomerPhoneChange,
}: SponsorPanelProps) {
  const { active, selected, lookup } = split
  const [detailsOpen, setDetailsOpen] = useState(false)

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
  // ⚠️ اعتبارسنجی فقط روی کلید کامل — با کد نیمه‌تمام همیشه «نامعتبر» است و هشدارش
  // بی‌خود سر هر کلید بالا و پایین می‌رفت.
  // ۱۴۰۵/۰۶/۱۳: رقم کنترلی فقط برای کد ملی ۱۰رقمی معنی دارد؛ شمارهٔ پرسنلی ۶رقمی
  // چنین قاعده‌ای ندارد و هشدار روی آن همیشه اشتباه بود.
  const parsedKey = parseMemberKey(trimmedNationalId)
  const showChecksumWarning =
    parsedKey?.kind === 'NATIONAL_ID' && !isValidIranianNationalId(parsedKey.value)
  const planUsed = split.sponsorAmount > 0
  const member = lookup.data?.member ?? null
  const hasDetails = Boolean(selected) || totals.subtotal > 0

  return (
    <Card>
      <CardHeader className="px-5">
        <CardTitle>مشتری</CardTitle>
      </CardHeader>

      <CardContent className="px-5 py-4 space-y-4">
        {selected && (
          <div className="space-y-1.5">
            {/* TODO: نشان نام شرکت پشتیبان کنار این برچسب بود؛ به درخواست سعید
                (۱۴۰۵/۰۶/۱۲) برداشته شد — نامش در همان کارت جمع فاکتور، روی ردیف
                «سهم …»، دیده می‌شود:
                <Badge variant="info" appearance="light" size="sm">{selected.sponsorCompanyName}</Badge> */}
            <Label htmlFor="pos-national-id" className="text-xs text-secondary-foreground">
              کد ملی یا شمارهٔ پرسنلی (اختیاری)
            </Label>
            <Input
              id="pos-national-id"
              dir="ltr"
              inputMode="numeric"
              className="font-mono"
              placeholder="۱۰ رقم کد ملی یا ۶ رقم پرسنلی — بدون آن فاکتور عادی است"
              value={nationalId}
              onChange={(e) => onNationalIdChange(e.target.value)}
            />
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="pos-customer-name" className="text-xs text-secondary-foreground">
            نام و نام خانوادگی مشتری (اختیاری)
          </Label>
          <Input
            id="pos-customer-name"
            autoComplete="off"
            placeholder="نام و نام خانوادگی"
            value={customerName}
            onChange={(e) => onCustomerNameChange(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pos-customer-phone" className="text-xs text-secondary-foreground">
            شمارهٔ موبایل مشتری (اختیاری)
          </Label>
          <Input
            id="pos-customer-phone"
            dir="ltr"
            type="tel"
            inputMode="numeric"
            autoComplete="off"
            className="font-mono"
            placeholder="۰۹…"
            value={customerPhone}
            onChange={(e) => onCustomerPhoneChange(e.target.value)}
          />
        </div>

        {exhibitionId && active.length > 1 && (
          <div className="space-y-1.5">
            <Label className="text-xs text-secondary-foreground">شرکت پشتیبان</Label>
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

        {/* ─── نتیجهٔ سفیدلیست (۱۴۰۵/۰۶/۱۳) ────────────────────────────────────────
            عمداً بیرون از بازشو و بالای همه‌چیز: خواستهٔ صریح سعید این بود که «بعد از
            زدن کد ملی یا پرسنلی، اطلاعات شخص زیرش نمایش داده بشه برای تایید». اگر
            داخل بازشو بود، اپراتور بدون بازکردنش نمی‌فهمید طرف اصلاً مشمول هست یا نه. */}
        {selected && parsedKey && lookup.isLoading && (
          <div className="flex items-center gap-2 rounded-lg border border-border p-3">
            <span
              aria-hidden
              className="size-3.5 rounded-full border-2 border-muted-foreground/30 border-t-primary animate-spin"
            />
            <span className="text-xs text-secondary-foreground">در حال بررسی فهرست شرکت…</span>
          </div>
        )}

        {selected && !lookup.isLoading && member && (
          <div className="rounded-lg border-2 border-success bg-success/10 p-3 space-y-2">
            <div className="flex items-start gap-2">
              <KeenIcon icon="check-circle" className="size-5 shrink-0 mt-0.5 text-success" />
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-semibold text-mono truncate">{member.fullName}</p>
                <p className="text-xs text-secondary-foreground">{member.groupLabel}</p>
              </div>
            </div>
            <div className="space-y-1 border-t border-success/30 pt-2">
              {member.nationalId && <DetailRow label="کد ملی" value={member.nationalId} />}
              {member.personnelNo && (
                <DetailRow label="شمارهٔ پرسنلی" value={member.personnelNo} />
              )}
              <DetailRow label="سقف باقیمانده" value={formatToman(lookup.data!.remainingCeiling)} />
            </div>
            <p className="text-xs text-success">
              مشمول تخفیف شرکت — کد ملی بالا را با کارت شخص تطبیق دهید و امضا بگیرید
            </p>
          </div>
        )}

        {/* ⚠️ پیام «مشمول نیست» باید صریح باشد، نه سکوت: پیش از این، کد ملیِ غیرعضو
            هیچ فرقی با عضو نداشت و اپراتور تصور می‌کرد تخفیف اعمال شده. */}
        {selected && !lookup.isLoading && split.isIneligible && (
          <div className="rounded-lg border-2 border-destructive bg-destructive/10 p-3 flex items-start gap-2">
            <KeenIcon icon="cross-circle" className="size-5 shrink-0 mt-0.5 text-destructive" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-destructive">
                به این {parsedKey?.kind === 'PERSONNEL_NO' ? 'شمارهٔ پرسنلی' : 'کد ملی'} تخفیف شرکت
                تعلق نمی‌گیرد
              </p>
              <p className="text-xs text-destructive/90">
                {lookup.data?.reason === 'INVALID_KEY'
                  ? 'شناسه باید ۱۰ رقم کد ملی یا ۶ رقم شمارهٔ پرسنلی باشد.'
                  : 'این شخص در فهرست پرسنل شرکت پشتیبان نیست. فروش عادی ادامه دارد و تخفیف کالا سر جایش هست.'}
              </p>
            </div>
          </div>
        )}

        {/* بیرون از بازشو: اپراتور باید بی‌آنکه چیزی باز کند بفهمد کد را اشتباه زده */}
        {showChecksumWarning && (
          <div className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/5 p-3">
            <KeenIcon icon="information-2" className="size-4 shrink-0 mt-0.5 text-warning" />
            <p className="text-xs text-warning">
              رقم کنترلی این کد ملی درست به‌نظر نمی‌رسد — دوباره بررسی کنید
            </p>
          </div>
        )}

        {hasDetails && (
          <Collapsible open={detailsOpen} onOpenChange={setDetailsOpen}>
            <CollapsibleTrigger className="flex w-full items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-start transition-colors hover:bg-accent/50">
              <span className="text-xs font-medium text-secondary-foreground">
                مانده اعتبار و تفکیک اقلام
              </span>
              <KeenIcon
                icon={detailsOpen ? 'up' : 'down'}
                className="size-3 shrink-0 text-muted-foreground"
              />
            </CollapsibleTrigger>

            <CollapsibleContent className="space-y-3 pt-3">
              {/* اعتبار این کد ملی — بند ۱-۴: هم به‌محض واردکردن کد ملی، هم پیش از تأیید */}
              {selected &&
                (lookup.isLoading ? (
                  <div className="flex items-center gap-2 rounded-lg border border-border p-3">
                    <span
                      aria-hidden
                      className="size-3.5 rounded-full border-2 border-muted-foreground/30 border-t-primary animate-spin"
                    />
                    <span className="text-xs text-secondary-foreground">در حال بررسی سقف…</span>
                  </div>
                ) : lookup.data?.eligible ? (
                  <div className="rounded-lg border border-border bg-card p-3 space-y-2">
                    <p className="text-xs font-medium text-secondary-foreground">
                      سقف این مشتری {lookup.data.fullName && `· ${lookup.data.fullName}`}
                    </p>
                    <DetailRow label="سقف کل" value={formatToman(lookup.data.terms.ceilingPerPerson)} />
                    <DetailRow label="قبلاً خرج شده" value={formatToman(lookup.data.usedCeiling)} />
                    <DetailRow label="این خرید" value={formatToman(split.eligibleAmount)} />
                    <DetailRow
                      label="از این خرید، شرکت می‌دهد"
                      value={formatToman(split.sponsorAmount)}
                      strong
                    />
                    <DetailRow label="سقف باقیمانده" value={formatToman(split.remainingCeiling)} />
                    {split.excessAmount > 0 && (
                      <p className="flex items-center gap-1 pt-1 text-xs text-warning">
                        <KeenIcon icon="information-2" className="size-3.5 shrink-0" />
                        {formatToman(split.excessAmount)} از سقف بیشتر است — این مقدار را مشتری خودش
                        می‌پردازد
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-border p-3">
                    <p className="text-xs text-secondary-foreground text-center">
                      با واردکردن کد ملی ۱۰رقمی یا شمارهٔ پرسنلی ۶رقمی، سقف و سهم شرکت
                      همین‌جا نشان داده می‌شود
                    </p>
                  </div>
                ))}

              {/* تفکیک اقلام — بند ۱-۴، مستقل از انتخاب شرکت پشتیبان */}
              {totals.subtotal > 0 && (
                <div className="rounded-lg border border-border p-3 space-y-2">
                  <DetailRow label="اقلام مشمول طرح تخفیف" value={formatToman(totals.planEligibleBase)} />
                  <DetailRow label="سایر اقلام" value={formatToman(totals.otherItemsTotal)} />
                </div>
              )}
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* یادآوری امضای فرم — بند ۱-۵: واضح، نه کم‌رنگ. عمداً بیرون از بازشو. */}
        {planUsed && (
          <div className="rounded-lg border-2 border-warning bg-warning/10 p-3 flex items-start gap-2">
            <KeenIcon icon="information-5" className="size-5 text-warning shrink-0 mt-0.5" />
            <p className="text-sm font-medium text-warning-foreground">
              حتماً فرم کاغذی روی میز را امضا بگیرید.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
