'use client'

import * as React from 'react'
import { PrintButton, PrintDocument } from '@atlas/print'
import { exportColumnHeader, type ExportTable } from './types'

export interface ReportPrintViewProps {
  table: ExportTable
  className?: string
}

export interface ExportWatermarkProps {
  /** متن نشان آب — رشته‌ای عمومی که فراخوان می‌دهد؛ این بسته معنایش را نمی‌داند (ت۳۳، ت۵۴). */
  text: string
}

/**
 * نشان آب چاپی، به‌عنوان یک کامپوننت مستقل صادرشده — نه صرفاً جوش‌خورده داخل
 * `ReportPrintView` — چون یک مصرف‌کنندهٔ دوم هست که خودش `<ReportTable>` را مستقیماً دور
 * `PrintDocument` می‌پیچد و هیچ‌وقت از `ReportPrintView` عبور نمی‌کند (ت۵۴). این‌جوری هر دو
 * مسیر می‌توانند از همان یک نشان استفاده کنند.
 *
 * `position: fixed` عمدی است: در چاپ/چاپ‌به‌PDF مرورگر، یک عنصر با موقعیت ثابت روی **هر**
 * صفحهٔ چاپی تکرار می‌شود — «تکرار در هر صفحه، اگر ارزان باشد» را همین یک خط بدون شمارش
 * صفحه یا هیچ منطق اضافه‌ای می‌دهد. `print-color-adjust: exact` روی خودِ عنصر تکرار شده تا
 * مرورگر رنگ کم‌رنگ نشان را موقع چاپ حذف نکند — همان قاعده‌ای که `PrintDocument` برای کل
 * سند به کار می‌برد.
 */
export function ExportWatermark({ text }: ExportWatermarkProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 flex select-none items-center justify-center overflow-hidden"
      style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
    >
      <span
        className="whitespace-nowrap font-extrabold text-black/15"
        style={{
          fontSize: '7rem',
          transform: 'rotate(-30deg)',
          WebkitPrintColorAdjust: 'exact',
          printColorAdjust: 'exact',
        }}
      >
        {text}
      </span>
    </div>
  )
}

/**
 * نیمهٔ PDF ت۳۳: بدون هیچ کتابخانهٔ PDF، فقط قابِ چاپی `@atlas/print` را دور یک جدول
 * `ExportTable` می‌گیرد و به چاپ-به-PDF خودِ مرورگر می‌سپارد. هر خط `subtitle` (ت۳۹) و
 * عنوان هر ستون با واحدش (ت۳۱) دقیقاً به همان شکلی که نویسندهٔ اکسل می‌نویسد، اینجا هم
 * رندر می‌شود — یک منبع مشترک (`exportColumnHeader`) برای هر دو خروجی. `watermark` (ت۵۴)
 * هم روی صفحه‌نمایش و هم روی خروجی چاپ/PDF دیده می‌شود.
 */
export function ReportPrintView({ table, className = '' }: ReportPrintViewProps) {
  return (
    <PrintDocument title={table.title} className={className}>
      {table.watermark ? <ExportWatermark text={table.watermark} /> : null}
      {table.subtitle && table.subtitle.length > 0 ? (
        <div className="mb-4 space-y-1 text-center text-sm text-black/70">
          {table.subtitle.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </div>
      ) : null}
      <table className="w-full border-collapse text-sm" dir="rtl">
        <thead>
          <tr>
            {table.columns.map((column) => (
              <th
                key={column.key}
                className={`border border-black/20 px-2 py-1 ${column.type === 'amount' ? 'text-left' : 'text-right'}`}
              >
                {exportColumnHeader(column)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {table.columns.map((column) => (
                <td
                  key={column.key}
                  className={`border border-black/20 px-2 py-1 ${column.type === 'amount' ? 'text-left' : 'text-right'}`}
                >
                  {row[column.key] ?? ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {table.footer ? (
          <tfoot>
            <tr>
              {table.columns.map((column) => (
                <td
                  key={column.key}
                  className={`border border-black/20 px-2 py-1 font-semibold ${column.type === 'amount' ? 'text-left' : 'text-right'}`}
                >
                  {table.footer?.[column.key] ?? ''}
                </td>
              ))}
            </tr>
          </tfoot>
        ) : null}
      </table>
    </PrintDocument>
  )
}

/** دکمهٔ چاپ گزارش — نازک‌ترین لفاف ممکن روی `PrintButton` مشترک، بدون منطق اضافه. */
export function ReportPrintButton({ className }: { className?: string }) {
  return <PrintButton className={className}>چاپ گزارش</PrintButton>
}
