'use client'

import * as React from 'react'
import { PrintButton, PrintDocument } from '@atlas/print'
import { exportColumnHeader, type ExportTable } from './types'

export interface ReportPrintViewProps {
  table: ExportTable
  className?: string
}

/**
 * نیمهٔ PDF ت۳۳: بدون هیچ کتابخانهٔ PDF، فقط قابِ چاپی `@atlas/print` را دور یک جدول
 * `ExportTable` می‌گیرد و به چاپ-به-PDF خودِ مرورگر می‌سپارد. هر خط `subtitle` (ت۳۹) و
 * عنوان هر ستون با واحدش (ت۳۱) دقیقاً به همان شکلی که نویسندهٔ اکسل می‌نویسد، اینجا هم
 * رندر می‌شود — یک منبع مشترک (`exportColumnHeader`) برای هر دو خروجی.
 */
export function ReportPrintView({ table, className = '' }: ReportPrintViewProps) {
  return (
    <PrintDocument title={table.title} className={className}>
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
