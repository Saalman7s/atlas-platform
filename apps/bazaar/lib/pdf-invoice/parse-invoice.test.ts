import { describe, expect, it, vi } from 'vitest'
import type { InvoiceCell } from './extract-cells'

// extractInvoiceCells رمزگشایی باینری PDF است — برای تست تبدیل واحد لازم نیست از آن عبور
// کنیم؛ همین مرز را mock می‌کنیم و سلول‌های یک ردیف ساختگی (با مبلغ موردنظر) را برمی‌گردانیم.
const extractInvoiceCells = vi.fn<(bytes: Uint8Array | Buffer) => Promise<InvoiceCell[]>>()

vi.mock('./extract-cells', () => ({
  extractInvoiceCells: (bytes: Uint8Array | Buffer) => extractInvoiceCells(bytes),
}))

const { parseInvoicePdf } = await import('./parse-invoice')

function buildCells(amount: number): InvoiceCell[] {
  const header = (x: number, text: string): InvoiceCell => ({ page: 1, x, y: 100, w: 0, h: 0, text })
  const data = (x: number, text: string): InvoiceCell => ({ page: 1, x, y: 90, w: 0, h: 0, text })
  return [
    header(0, 'شرح کالا'),
    header(10, 'مقدار'),
    header(20, 'واحد'),
    header(30, 'قیمت'),
    header(40, 'مبلغ'),
    data(0, '1001:کالای تست'),
    data(10, '1'),
    data(20, 'عدد'),
    data(30, String(amount)),
    data(40, String(amount)),
  ]
}

describe('parseInvoicePdf — تبدیل واحد فاکتور ورودی به ریال (کارت ۱۴)', () => {
  it('ریال: ردیف ۱۲٬۳۴۵ بدون تغییر ۱۲۳۴۵ می‌ماند (نه ۱۲۳۵ رندشده)', async () => {
    extractInvoiceCells.mockResolvedValueOnce(buildCells(12345))
    const { rows } = await parseInvoicePdf(Buffer.from(''), 'RIAL')
    expect(rows).toHaveLength(1)
    expect(rows[0].problem).toBeNull()
    expect(rows[0].amount).toBe(12345)
    expect(rows[0].unitPrice).toBe(12345)
  })

  it('تومان: ردیف ۱۲۳۵ دقیقاً ×۱۰ به ۱۲۳۵۰ ریال تبدیل می‌شود', async () => {
    extractInvoiceCells.mockResolvedValueOnce(buildCells(1235))
    const { rows } = await parseInvoicePdf(Buffer.from(''), 'TOMAN')
    expect(rows).toHaveLength(1)
    expect(rows[0].problem).toBeNull()
    expect(rows[0].amount).toBe(12350)
    expect(rows[0].unitPrice).toBe(12350)
  })
})
