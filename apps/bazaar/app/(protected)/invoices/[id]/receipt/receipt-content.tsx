import { toJalaliDateTime } from '@atlas/persian-date'
import { Badge, KeenIcon } from '@atlas/ui'
import { DEFAULT_RECEIPT_FOOTER, storeTitle, type StoreSettings } from '@/lib/store-settings'
import { formatMoney, resolveMoneyDisplay } from '@/lib/money/display'
import type { ReceiptInvoice, ReceiptPaymentMethod } from './use-receipt-invoice'

const METHOD_LABEL: Record<ReceiptPaymentMethod, string> = {
  CASH:          'نقدی',
  CARD_READER:   'کارتخوان',
  CARD_TRANSFER: 'کارت به کارت',
}

// عرض پیش‌فرض وقتی قالب عرض رول ندارد (A5/A4) — همان چیدمان ستون باریک روی صفحهٔ
// بزرگ‌تر هم کافی است (docs/bazaar/features/receipt-printing.md بند ۳)، فقط وسط
// صفحه با فاصلهٔ سفید اطرافش می‌افتد.
const DEFAULT_COLUMN_WIDTH_MM = 80

interface Props {
  invoice: ReceiptInvoice
  settings: StoreSettings
  columnWidthMm: number | null
}

export function ReceiptContent({ invoice, settings, columnWidthMm }: Props) {
  const width = `${columnWidthMm ?? DEFAULT_COLUMN_WIDTH_MM}mm`
  // 🔴 سطح `'PRINT'` — فیش فروش یکی از همان دو سطح چاپیِ کل برنامه است (OQ-5 = الف؛
  // دیگری برگهٔ چاپ لیبل). این فایل `'use client'` ندارد و `StoreSettings` را از
  // قبل به‌عنوان prop می‌گیرد، پس شکلِ صریحِ بند ۴ قرارداد جاروب را می‌گیرد، نه hook.
  const money = resolveMoneyDisplay(settings, 'PRINT')
  const fmt = (rial: number | null | undefined) => formatMoney(rial, money)

  // ⚠️ باگ تا ۱۴۰۵/۰۶/۰۹: این بلاک فقط `invoice.discount` (تخفیف دستی، که عملاً همیشه
  // صفر بود) را چاپ می‌کرد و `discountAmount` (تخفیف کالاها، تنها تخفیفی که واقعاً
  // اعمال می‌شد) را نه. نتیجه فیشی بود که جمعش درنمی‌آمد: «جمع کل ۷۳۰,۰۰۰ / تخفیف ۰ /
  // قابل پرداخت ۵۸۴,۰۰۰». برای فروشگاهی که کل مدل فروشش تخفیف کالاست، این یعنی مشتری
  // اصلاً نمی‌دید چقدر تخفیف گرفته.
  const totalDiscount = invoice.discountAmount + invoice.discount
  const footer = settings.receiptFooter?.trim() || DEFAULT_RECEIPT_FOOTER
  // مجموع پرداخت‌های ثبت‌شده می‌تواند به‌خاطر گرد کردن نقدی با «قابل پرداخت» فرق کند
  const paidTotal = invoice.payments.reduce((sum, p) => sum + p.amount, 0)
  const roundingDelta = invoice.payments.length > 0 ? paidTotal - invoice.customerAmount : 0
  const printedAt = invoice.confirmedAt ?? invoice.createdAt

  return (
    <div
      className="receipt-content mx-auto bg-white text-black text-xs leading-relaxed"
      style={{ width, overflowWrap: 'break-word' }}
    >
      <div className="border-y-2 border-double border-black py-2 text-center space-y-0.5">
        {settings.receiptLogoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={settings.receiptLogoUrl}
            alt=""
            className="mx-auto mb-1 max-h-16 object-contain"
          />
        )}
        <div className="text-sm font-bold">{storeTitle(settings)}</div>
        {settings.storeAddress && <div>{settings.storeAddress}</div>}
        {settings.storePhone && <div dir="ltr">{settings.storePhone}</div>}
        <div className="pt-1">
          {invoice.status === 'DRAFT' ? 'پیش‌فاکتور' : 'فیش فروش'} — شمارهٔ {invoice.number}
        </div>
        <div>{toJalaliDateTime(printedAt)}</div>
        {invoice.status === 'CANCELLED' && (
          <div className="font-bold">— این فاکتور ابطال شده است —</div>
        )}
      </div>

      {(invoice.customerName || invoice.customerPhone) && (
        <div className="border-b border-dashed border-black py-2">
          {invoice.customerName && <div>مشتری: {invoice.customerName}</div>}
          {invoice.customerPhone && <div dir="ltr">{invoice.customerPhone}</div>}
        </div>
      )}

      <div className="border-b border-dashed border-black py-2 space-y-2">
        {invoice.items.map((item) => (
          <div key={item.id}>
            {/* نام کالا + برچسب اشانتیون (روی صفحه: نشان آیکون‌دار؛ در چاپ: متن ساده) */}
            <div className="flex flex-wrap items-center gap-1">
              <span>{item.productName}</span>
              {item.isFreebie && (
                <>
                  {/* روی صفحه (نمایش جزئیات فاکتور): Badge با آیکون هدیه */}
                  <Badge size="sm" variant="info" appearance="light" className="print:hidden shrink-0">
                    <KeenIcon icon="gift" className="size-3" />
                    اشانتیون
                  </Badge>
                  {/* در چاپ حرارتی: متن ساده کنار نام کالا */}
                  <span className="hidden print:inline">(اشانتیون)</span>
                </>
              )}
            </div>
            {/* مقدار و مبلغ — اشانتیون: به‌جای «qty × 0 ریال» یک خط ساده */}
            {item.isFreebie ? (
              <div className="flex justify-between font-mono">
                <span>{item.qty}</span>
                <span>—</span>
              </div>
            ) : (
              <div className="flex justify-between font-mono">
                <span>{item.qty} × {fmt(item.unitPrice)}</span>
                <span>{fmt(item.lineTotal)}</span>
              </div>
            )}
            {!item.isFreebie && item.discountAmount > 0 && (
              <div className="flex justify-between">
                <span>{item.discountLabel ?? 'تخفیف'}</span>
                <span className="font-mono">−{fmt(item.discountAmount)}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="border-b border-dashed border-black py-2 space-y-1">
        <div className="flex justify-between">
          <span>جمع کل:</span>
          <span className="font-mono">{fmt(invoice.subtotal)}</span>
        </div>
        {invoice.discountAmount > 0 && (
          <div className="flex justify-between">
            <span>تخفیف کالاها:</span>
            <span className="font-mono">−{fmt(invoice.discountAmount)}</span>
          </div>
        )}
        {invoice.discount > 0 && (
          <div className="flex justify-between">
            <span>تخفیف فاکتور:</span>
            <span className="font-mono">−{fmt(invoice.discount)}</span>
          </div>
        )}
        {invoice.sponsorAmount > 0 && (
          <div className="flex justify-between">
            <span>سهم شرکت پشتیبان:</span>
            <span className="font-mono">−{fmt(invoice.sponsorAmount)}</span>
          </div>
        )}
      </div>

      <div className="border-b border-dashed border-black py-2">
        <div className="flex justify-between text-sm font-bold">
          <span>قابل پرداخت:</span>
          <span className="font-mono">{fmt(invoice.customerAmount)}</span>
        </div>
        {totalDiscount > 0 && (
          <div className="flex justify-between pt-1">
            <span>مجموع تخفیف شما:</span>
            <span className="font-mono">{fmt(totalDiscount)}</span>
          </div>
        )}
      </div>

      <div className="border-b border-dashed border-black py-2 space-y-2">
        {/* اختلاف گرد کردن نقدی (فاز ۱۵). بدون این خط، فیش «قابل پرداخت ۲۱۲,۵۰۰» و
            «نقدی ۲۱۳,۰۰۰» را کنار هم نشان می‌داد و مشتری دلیلش را نمی‌فهمید. */}
        {roundingDelta !== 0 && (
          <div className="flex justify-between">
            <span>گرد کردن:</span>
            <span className="font-mono">
              {roundingDelta > 0 ? '+' : '−'}{fmt(Math.abs(roundingDelta))}
            </span>
          </div>
        )}
        {invoice.payments.length === 0 ? (
          <div className="text-center">بدون پرداخت ثبت‌شده</div>
        ) : (
          invoice.payments.map((payment) => (
            <div key={payment.id}>
              <div className="flex justify-between">
                <span>{METHOD_LABEL[payment.method]}</span>
                <span className="font-mono">{fmt(payment.amount)}</span>
              </div>
              {payment.terminalRef && <div>پیگیری: {payment.terminalRef}</div>}
              {payment.cardMask && <div>کارت: ****{payment.cardMask}</div>}
            </div>
          ))
        )}
      </div>

      <div className="border-t-2 border-double border-black py-2 text-center space-y-0.5">
        <div>{footer}</div>
      </div>
    </div>
  )
}
