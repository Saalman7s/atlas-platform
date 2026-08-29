import { toJalaliDateTime } from '@atlas/persian-date'
import { formatToman } from '../../../products/lib/format'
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
  organizationName: string
  columnWidthMm: number | null
}

export function ReceiptContent({ invoice, organizationName, columnWidthMm }: Props) {
  const width = `${columnWidthMm ?? DEFAULT_COLUMN_WIDTH_MM}mm`

  return (
    <div
      className="receipt-content mx-auto bg-white text-black text-xs leading-relaxed"
      style={{ width, overflowWrap: 'break-word' }}
    >
      <div className="border-y-2 border-double border-black py-2 text-center space-y-0.5">
        <div className="font-semibold">{organizationName}</div>
        <div>فیش فروش — شمارهٔ {invoice.number}</div>
        <div>{toJalaliDateTime(invoice.confirmedAt)}</div>
      </div>

      <div className="border-b border-dashed border-black py-2 space-y-2">
        {invoice.items.map((item) => (
          <div key={item.id}>
            <div>{item.productName}</div>
            <div className="flex justify-between font-mono">
              <span>{item.qty} × {formatToman(item.unitPrice)}</span>
              <span>{formatToman(item.lineTotal)}</span>
            </div>
            {item.discountAmount > 0 && (
              <div className="flex justify-between">
                <span>(تخفیف: {formatToman(item.discountAmount)})</span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="border-b border-dashed border-black py-2 space-y-1">
        <div className="flex justify-between">
          <span>جمع کل:</span>
          <span className="font-mono">{formatToman(invoice.subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span>تخفیف:</span>
          <span className="font-mono">{formatToman(invoice.discount)}</span>
        </div>
        {invoice.sponsorAmount > 0 && (
          <div className="flex justify-between">
            <span>سهم شرکت پشتیبان:</span>
            <span className="font-mono">{formatToman(invoice.sponsorAmount)}</span>
          </div>
        )}
      </div>

      <div className="border-b border-dashed border-black py-2">
        <div className="flex justify-between text-sm font-bold">
          <span>سهم مشتری (قابل‌پرداخت):</span>
          <span className="font-mono">{formatToman(invoice.customerAmount)}</span>
        </div>
      </div>

      <div className="border-b border-dashed border-black py-2 space-y-2">
        {invoice.payments.length === 0 ? (
          <div className="text-center">بدون پرداخت ثبت‌شده</div>
        ) : (
          invoice.payments.map((payment) => (
            <div key={payment.id}>
              <div className="flex justify-between">
                <span>{METHOD_LABEL[payment.method]}</span>
                <span className="font-mono">{formatToman(payment.amount)}</span>
              </div>
              {payment.terminalRef && <div>پیگیری: {payment.terminalRef}</div>}
              {payment.cardMask && <div>کارت: ****{payment.cardMask}</div>}
            </div>
          ))
        )}
      </div>

      <div className="border-t-2 border-double border-black py-2 text-center space-y-0.5">
        <div>این فیش داخلی است.</div>
        <div>نگه‌دارید — برای مرجوعی لازم است.</div>
      </div>
    </div>
  )
}
