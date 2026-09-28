// فاز ۲۴ گام ۳ / کارت ۲۸ — جدول عمومی گزارش (ت۴۶، ت۴۹، ت۵۰، ت۱۸).
// 🔴 این فایل نباید هیچ نام گزارشی یا مفهوم حسابداری‌ای داشته باشد — همه چیز از
//    columns/groups/footer می‌آید.
// ت۴۹: گروه با key:null = جدول ساده (بدون سربرگ). گروه با header/subtotal = سربرگ+جمع‌میانی.
// ت۵۰: meta.truncated → بنر هشدار مرئی، هرگز بی‌صدا.
// ت۱۸: مبالغ string هستند — هرگز Number() روی آن‌ها زده نمی‌شود. formatRial نگهبان.
'use client'

import * as React from 'react'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { formatRial } from '@/lib/accounting/format'
import type { ReportColumnSpec, ReportGroup, ReportMeta } from '@/lib/accounting/report/types'

export interface ReportTableProps {
  columns: ReportColumnSpec[]
  groups: ReportGroup[]
  footer: Record<string, string>
  meta: Pick<ReportMeta, 'truncated' | 'rowCount'>
}

/** کلاس هم‌راستایی و قلم بر اساس نوع ستون — بدون نام مفهوم حسابداری. */
function cellClass(type: ReportColumnSpec['type']): string {
  switch (type) {
    case 'amount':
    case 'runningBalance':
      return 'font-mono tabular-nums text-end ps-4 pe-3'
    case 'code':
      return 'font-mono text-start pe-4 ps-3'
    default:
      return 'text-start pe-4 ps-3'
  }
}

/** قالب‌بندی یک مقدار سلول بر اساس نوع ستون. */
function formatCell(value: string | undefined, type: ReportColumnSpec['type']): string {
  if (value === undefined || value === '') return '—'
  if (type === 'amount' || type === 'runningBalance') return formatRial(value)
  return value
}

/** یک ردیف سربرگ گروه — پس‌زمینهٔ متفاوت برای جدا شدن بصری از ردیف‌های معمولی. */
function GroupHeaderRow({
  columns,
  header,
}: {
  columns: ReportColumnSpec[]
  header: Record<string, string>
}) {
  return (
    <tr className="bg-muted/50 font-semibold text-foreground">
      {columns.map((col) => (
        <td
          key={col.key}
          className={`py-1.5 text-sm border-b border-border ${cellClass(col.type)}`}
        >
          {header[col.key] ?? ''}
        </td>
      ))}
    </tr>
  )
}

/** یک ردیف جمع‌میانی گروه — پس‌زمینه‌ای کمی تیره‌تر از سربرگ. */
function SubtotalRow({
  columns,
  subtotal,
}: {
  columns: ReportColumnSpec[]
  subtotal: Record<string, string>
}) {
  return (
    <tr className="bg-muted/30 font-medium text-foreground border-t border-border">
      {columns.map((col) => (
        <td
          key={col.key}
          className={`py-1.5 text-sm ${cellClass(col.type)}`}
        >
          {subtotal[col.key] !== undefined ? formatCell(subtotal[col.key], col.type) : ''}
        </td>
      ))}
    </tr>
  )
}

export function ReportTable({ columns, groups, footer, meta }: ReportTableProps) {
  const hasRows = groups.some((g) => g.rows.length > 0)

  return (
    <div className="space-y-2">
      {/* ت۵۰: بنر برش مرئی */}
      {meta.truncated && (
        <div
          role="alert"
          className="mx-4 mt-3 rounded border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-300"
          dir="rtl"
        >
          نتایج به {meta.rowCount.toLocaleString('fa-IR')} ردیف محدود شده‌اند — برای داده‌های کامل فایل اکسل را دریافت کنید.
        </div>
      )}

      <ScrollArea>
        <table
          className="w-full border-collapse text-sm"
          dir="rtl"
        >
          <thead>
            <tr className="border-b border-border bg-muted/30">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`py-2 text-xs font-semibold text-muted-foreground ${cellClass(col.type)}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {!hasRows && (
              <tr>
                <td
                  colSpan={columns.length}
                  className="py-12 text-center text-sm text-muted-foreground"
                >
                  در این بازه هیچ حرکتی ثبت نشده است
                </td>
              </tr>
            )}

            {groups.map((group, gi) => (
              <React.Fragment key={group.key ?? `g-${gi}`}>
                {/* ت۴۹: گروه با سربرگ — یک سربرگ + ردیف‌ها + جمع‌میانی */}
                {group.header && (
                  <GroupHeaderRow columns={columns} header={group.header} />
                )}

                {group.rows.map((row, ri) => (
                  <tr
                    key={row.key ?? `r-${ri}`}
                    className={`border-b border-border/40 hover:bg-muted/20 transition-colors ${
                      row.aboveRequestedLevel ? 'italic text-muted-foreground' : ''
                    } ${row.warning?.severity === 'BLOCK' ? 'bg-destructive/5' : ''}`}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`py-1.5 ${cellClass(col.type)}`}
                        title={row.warning ? row.warning.message : undefined}
                      >
                        {formatCell(row.values[col.key], col.type)}
                      </td>
                    ))}
                  </tr>
                ))}

                {group.subtotal && (
                  <SubtotalRow columns={columns} subtotal={group.subtotal} />
                )}
              </React.Fragment>
            ))}
          </tbody>

          {/* ردیف جمع کل پایین جدول */}
          {Object.keys(footer).length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-border font-semibold bg-muted/20">
                {columns.map((col) => (
                  <td key={col.key} className={`py-2 text-sm ${cellClass(col.type)}`}>
                    {footer[col.key] !== undefined ? formatCell(footer[col.key], col.type) : ''}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  )
}
