// فاز ۱۲ بند ۱ (docs/bazaar/features/receipt-printing.md): رجیستری قالب‌های چاپ فیش —
// اضافه‌کردن قالب پنجم بعداً فقط یک ردیف جدید در این فایل است، نه بازنویسی صفحه.
export type ReceiptTemplateId = 'thermal-8in' | 'thermal-6in' | 'a5' | 'a4'

export interface ReceiptTemplateConfig {
  id: ReceiptTemplateId
  label: string // برای انتخابگر روی صفحه
  pageCss: string // مقدار @page — @page { size: ...; margin: ...; }
  columnWidthMm: number | null // عرض ستون محتوا برای قالب‌های رول؛ null یعنی صفحهٔ کامل (A5/A4)
  status: 'ready' | 'placeholder' // ready = طراحی‌شده و تست‌شده روی این قالب، placeholder = فقط CSS آماده، محتوا تست نشده
}

// عرض ۸ و ۶ اینچی از خودِ واحد اینچ محاسبه شده (۱ اینچ = ۲۵.۴ میلی‌متر) — تبدیل دقیق واحد است، نه حدس.
export const RECEIPT_TEMPLATES: Record<ReceiptTemplateId, ReceiptTemplateConfig> = {
  'thermal-8in': { id: 'thermal-8in', label: 'حرارتی ۸ اینچی (۲۰۳ میلی‌متر)', pageCss: '@page { size: 203.2mm auto; margin: 4mm; }', columnWidthMm: 195, status: 'ready' },
  'thermal-6in': { id: 'thermal-6in', label: 'حرارتی ۶ اینچی (۱۵۲ میلی‌متر)', pageCss: '@page { size: 152.4mm auto; margin: 4mm; }', columnWidthMm: 144, status: 'placeholder' },
  'a5':          { id: 'a5',          label: 'A5 (پرینتر معمولی)',          pageCss: '@page { size: A5; margin: 8mm; }',            columnWidthMm: null, status: 'placeholder' },
  'a4':          { id: 'a4',          label: 'A4 (پرینتر معمولی)',          pageCss: '@page { size: A4; margin: 12mm; }',           columnWidthMm: null, status: 'placeholder' },
}
