// سند چاپی سربرگ (S1-J) — روی PrintDocument جنریک (@atlas/print) سوار است؛ فقط
// چیدمان و محتوای مخصوص «سربرگ وکالت ایرانی» اینجاست (بند ۳ spec letterhead.md):
// نوار هدر برندشده + نوار باریک لبه‌ی راست + سه‌گانه‌ی تاریخ/شماره/پیوست + جای
// مهر و امضا + نوار فوتر تماس. همین کامپوننت هم پیش‌نمایش زنده‌ی روی صفحه است و هم
// خروجی واقعی چاپ — چیز دیگری «فقط برای پرینت» ساخته نشده.
//
// ⚠️ به‌عمد هیچ‌جا از تگ <header>/<footer> استفاده نشده — قانون چاپ PrintDocument این
// تگ‌ها را با display:none مخفی می‌کند (برای پنهان‌کردن شل داشبورد)، پس محتوای خودِ
// سند باید <div> باشد وگرنه موقع چاپ خودش را هم مخفی می‌کند.
import { PrintDocument } from '@atlas/print'
import { toJalali } from '@atlas/persian-date'
import { branding } from '@/config/branding'

export type LetterheadTemplateMode = 'default' | 'custom'

export interface LetterheadDocumentProps {
  mode: LetterheadTemplateMode
  fullName: string
  roleLabel: string
  licenseNumber: string | null
  barAssociation: string | null
  officeAddress: string | null
  contactPhone: string | null
  contactEmail: string | null
  customFileUrl: string | null
  stampUrl: string | null
  dateIso: string
  referenceNumber: string
  attachment: string
  title: string
  body: string
}

export function LetterheadDocument({
  mode,
  fullName,
  roleLabel,
  licenseNumber,
  barAssociation,
  officeAddress,
  contactPhone,
  contactEmail,
  customFileUrl,
  stampUrl,
  dateIso,
  referenceNumber,
  attachment,
  title,
  body,
}: LetterheadDocumentProps) {
  const isCustom = mode === 'custom' && !!customFileUrl
  const identityLine = [
    licenseNumber ? `شماره پروانه ${licenseNumber}` : null,
    barAssociation ? `کانون ${barAssociation}` : null,
  ].filter(Boolean).join(' · ')

  // نوار تماس فوتر — بند ۳ spec: اگر پروفایل ناقص بود آن خط حذف شود، نه جای خالی.
  const contactParts = [officeAddress, contactPhone, contactEmail].filter(Boolean) as string[]

  return (
    <PrintDocument
      className="rounded-xl border border-border shadow-sm print:rounded-none print:border-0 print:shadow-none"
      // نوار باریک رنگی لبه‌ی راست سند (در RTL) — پرتکرارترین عنصر بصری سربرگ وکالت.
      // فقط در قالب پیش‌فرض سیستم — سربرگ سفارشی هویت بصری خودش را دارد و نباید با
      // نوار برند پلتفرم قاطی شود.
      sideBar={!isCustom ? <div className="absolute inset-y-0 end-0 w-1.5 bg-primary" aria-hidden /> : null}
      header={
        isCustom ? (
          <div className="border-b border-border">
            {/* سربرگ اختصاصی: تصویر آپلودشده‌ی کاربر به‌عنوان نوار هدر — نه بیش از حدود
                ۲۵٪ ارتفاع صفحه (بند ۳ spec) */}
            <img
              src={customFileUrl ?? ''}
              alt="سربرگ اختصاصی"
              className="max-h-40 w-full object-contain object-center print:max-h-40"
            />
          </div>
        ) : (
          <div className="border-b-2 border-primary bg-primary/10">
            <div className="flex flex-wrap items-start justify-between gap-3 px-6 py-4">
              <div>
                <p className="text-lg font-bold text-primary">{branding.name}</p>
                <p className="text-xs text-muted-foreground">{branding.tagline}</p>
              </div>
              <div className="text-end">
                <p className="text-sm font-bold text-foreground">{fullName}</p>
                {roleLabel ? <p className="text-xs text-muted-foreground">{roleLabel}</p> : null}
                {identityLine ? <p className="text-xs text-muted-foreground">{identityLine}</p> : null}
              </div>
            </div>
          </div>
        )
      }
      footer={
        contactParts.length > 0 ? (
          <div className="border-t-2 border-primary bg-primary/10 px-6 py-3 text-center text-[11px] text-muted-foreground">
            {contactParts.join(' · ')}
          </div>
        ) : null
      }
    >
      {/* سه‌گانه‌ی ثبت سابقه‌ی مکاتبه — تاریخ جلالی */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 text-xs text-muted-foreground">
        <span>تاریخ: {toJalali(dateIso)}</span>
        <span>شماره: {referenceNumber || '—'}</span>
        <span>پیوست: {attachment || 'ندارد'}</span>
      </div>

      <h2 className="mb-4 text-center text-base font-bold text-foreground">
        {title || 'بدون عنوان'}
      </h2>

      <p className="min-h-40 whitespace-pre-line text-justify text-sm leading-7 text-foreground">
        {body || '—'}
      </p>

      {/* جای مهر و امضا — پایین‌سمت‌چپ بدنه (بند ۳ spec) */}
      <div className="mt-10 flex justify-start">
        {stampUrl ? (
          <img src={stampUrl} alt="مهر و امضا" className="h-24 w-24 object-contain" />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-dashed border-muted-foreground/40 text-center text-[10px] leading-4 text-muted-foreground">
            مهر و امضا
          </div>
        )}
      </div>
    </PrintDocument>
  )
}
