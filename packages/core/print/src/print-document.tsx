import * as React from 'react'

export interface PrintDocumentProps {
  /** عنوان پیش‌فرض سند — اگر `header` داده نشود همین‌جا در یک هدر وسط‌چین ساده نمایش داده می‌شود. */
  title?: string
  subtitle?: string
  /**
   * هدر اختصاصی — اگر داده شود کامل جای هدر وسط‌چین پیش‌فرض را می‌گیرد (مثلاً نوار
   * برندشده‌ی سربرگ با لوگو و مشخصات صادرکننده). محتوایش کامل به عهده‌ی مصرف‌کننده است.
   */
  header?: React.ReactNode
  /** نوار پایانی سند (مثلاً نوار تماس در فوتر سربرگ). اختیاری — پیش‌فرض چیزی رندر نمی‌شود. */
  footer?: React.ReactNode
  /** نوار تزئینی روی یک لبه‌ی سند (برای سربرگ: نوار رنگی باریک لبه‌ی راست در RTL). */
  sideBar?: React.ReactNode
  /** کلاس اضافه روی wrapper بیرونی سند. */
  className?: string
  /** کلاس اضافه روی ناحیه‌ی بدنه (بین header و footer). */
  bodyClassName?: string
  children: React.ReactNode
}

/**
 * قاب پایه‌ی هر سند چاپی (فاکتور، معرفی‌نامه، سربرگ و مانند آن). `@page`/`.print-hidden`
 * و نیز پنهان‌سازی شل داشبورد (نوار کناری/هدر/فوتر اپ) موقع چاپ همین‌جا تعریف شده —
 * صفحات مصرف‌کننده نباید این CSS را دوباره بنویسند.
 *
 * ⚠️ چون قانون چاپ پایین تگ‌های `header`/`footer`/`.sidebar` را کامل مخفی می‌کند، خودِ
 * محتوای اسلات‌های `header`/`footer`/`children` این کامپوننت (و هر جایی که از
 * PrintDocument استفاده می‌کند) نباید از تگ معنایی `<header>`/`<footer>` استفاده کند —
 * از `<div>` استفاده کنید، وگرنه محتوای خودِ سند هم موقع چاپ ناپدید می‌شود.
 */
export function PrintDocument({
  title,
  subtitle,
  header,
  footer,
  sideBar,
  className = '',
  bodyClassName = '',
  children,
}: PrintDocumentProps) {
  return (
    <div
      dir="rtl"
      className={`relative mx-auto w-full max-w-4xl overflow-hidden bg-white text-black print:max-w-none ${className}`}
    >
      <style>{`
        @media print {
          @page { size: A4; margin: 12mm; }
          .print-hidden { display: none !important; }
          header, .sidebar, footer { display: none !important; }
          .wrapper, main, body { margin: 0 !important; padding: 0 !important; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>
      {sideBar}
      {header ?? (title ? (
        <div className="border-b border-black/20 px-6 pb-4 pt-6 text-center">
          <h1 className="text-2xl font-bold">{title}</h1>
          {subtitle ? <p className="mt-2 text-sm text-black/70">{subtitle}</p> : null}
        </div>
      ) : null)}
      <div className={`px-6 py-6 ${bodyClassName}`}>{children}</div>
      {footer}
    </div>
  )
}

export function PrintSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="mb-6">
      <h2 className="mb-3 text-base font-semibold">{title}</h2>
      <div className="rounded-lg border border-black/15 p-4">{children}</div>
    </section>
  )
}
