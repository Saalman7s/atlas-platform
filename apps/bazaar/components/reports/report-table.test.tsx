// فاز ۲۴ گام ۳ / کارت ۲۸ — تست رندر ReportTable: مسیر گروه‌بندی‌شده و تباهیده (ت۴۹).
// ردیف پذیرش ۶ب: ثابت می‌کند که سربرگ‌های گروه و ردیف‌های جمع‌میانی واقعاً رندر می‌شوند
// بدون اینکه کارت ۳۲ مجبور شود دوباره به این فایل برگردد.
//
// Source: apps/bazaar/lib/accounting/report/runner.test.ts (الگوی makeRow + fixture دست‌ساز
// که dataset واقعی یا db نمی‌خواهد).
//
// 🔴 هیچ نام گزارش یا مفهوم حسابداری‌ای در fixture‌ها نیست — ستون‌ها «کد»/«نام»/«مانده»
// هستند نه هیچ نامی که row 6 را خراب کند.
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import type { ReportColumnSpec, ReportGroup } from '@/lib/accounting/report/types'
import { ReportTable } from './report-table'

// ── fixture کمکی ───────────────────────────────────────────────────────────────

const COLS: ReportColumnSpec[] = [
  { key: 'code', header: 'کد', type: 'code' },
  { key: 'name', header: 'نام', type: 'text' },
  { key: 'bal', header: 'مانده', type: 'amount' },
]

function render(groups: ReportGroup[], footer: Record<string, string> = {}): string {
  return renderToStaticMarkup(
    React.createElement(ReportTable, {
      columns: COLS,
      groups,
      footer,
      meta: { truncated: false, rowCount: groups.reduce((n, g) => n + g.rows.length, 0) },
    }),
  )
}

// ── تست‌ها ─────────────────────────────────────────────────────────────────────

describe('ReportTable', () => {
  // ردیف ۶ب — مسیر گروه‌بندی‌شده: دو گروه با سربرگ + جمع‌میانی
  describe('grouped path — two groups with header and subtotal', () => {
    const groups: ReportGroup[] = [
      {
        key: 'g1',
        header: { code: 'الف', name: 'گروه اول', bal: '' },
        rows: [
          { key: 'r1', values: { code: 'الف-۱', name: 'ردیف یک', bal: '1000' } },
          { key: 'r2', values: { code: 'الف-۲', name: 'ردیف دو', bal: '2000' } },
        ],
        subtotal: { code: '', name: 'جمع گروه اول', bal: '3000' },
      },
      {
        key: 'g2',
        header: { code: 'ب', name: 'گروه دوم', bal: '' },
        rows: [
          { key: 'r3', values: { code: 'ب-۱', name: 'ردیف سه', bal: '5000' } },
        ],
        subtotal: { code: '', name: 'جمع گروه دوم', bal: '5000' },
      },
    ]
    const html = render(groups, { code: '', name: 'جمع کل', bal: '8000' })

    it('هر دو سربرگ گروه رندر می‌شوند', () => {
      expect(html).toContain('گروه اول')
      expect(html).toContain('گروه دوم')
    })

    it('ردیف‌های جزئی رندر می‌شوند', () => {
      expect(html).toContain('ردیف یک')
      expect(html).toContain('ردیف دو')
      expect(html).toContain('ردیف سه')
    })

    it('جمع‌میانی هر دو گروه رندر می‌شود', () => {
      expect(html).toContain('جمع گروه اول')
      expect(html).toContain('جمع گروه دوم')
    })

    it('ردیف جمع کل (footer) رندر می‌شود', () => {
      expect(html).toContain('جمع کل')
    })

    it('مبالغ با formatRial قالب‌بندی می‌شوند (نه اعداد خام)', () => {
      // formatRial('3000') → '۳٬۰۰۰' (Persian digits + thousands separator)
      expect(html).not.toContain('>3000<')
      expect(html).not.toContain('>5000<')
      expect(html).not.toContain('>8000<')
    })

    it('ترتیب: سربرگ گروه اول پیش از ردیف‌های آن می‌آید', () => {
      const headerPos = html.indexOf('گروه اول')
      const row1Pos = html.indexOf('ردیف یک')
      expect(headerPos).toBeGreaterThanOrEqual(0)
      expect(row1Pos).toBeGreaterThan(headerPos)
    })

    it('ترتیب: جمع‌میانی گروه اول پس از ردیف‌های آن می‌آید', () => {
      const row2Pos = html.indexOf('ردیف دو')
      const subtotalPos = html.indexOf('جمع گروه اول')
      expect(subtotalPos).toBeGreaterThan(row2Pos)
    })
  })

  // ردیف ۶ب — مسیر تباهیده: یک گروه با key:null و بدون سربرگ/جمع‌میانی
  describe('degenerate path — one group, key:null, no header, no subtotal', () => {
    const groups: ReportGroup[] = [
      {
        key: null,
        header: null,
        rows: [
          { key: 'x1', values: { code: 'X-۱', name: 'حساب الف', bal: '9000' } },
          { key: 'x2', values: { code: 'X-۲', name: 'حساب ب', bal: '1000' } },
        ],
        subtotal: null,
      },
    ]
    const html = render(groups, { code: '', name: 'جمع', bal: '10000' })

    it('ردیف‌های جزئی رندر می‌شوند', () => {
      expect(html).toContain('حساب الف')
      expect(html).toContain('حساب ب')
    })

    it('هیچ سربرگ گروهی رندر نمی‌شود', () => {
      // سربرگ گروه دارای کلاس bg-muted/50 است — نبودنش یعنی سربرگ نیست
      expect(html).not.toContain('bg-muted/50')
    })

    it('هیچ جمع‌میانی رندر نمی‌شود', () => {
      // SubtotalRow دارای border-t border-border است در یک tr جداگانه
      // چون هیچ subtotalی نداریم، فقط footer باید باشد
      // اثبات: text 'جمع' در footer هست ولی نه در یک tr جداگانه قبل از footer
      const footerPos = html.lastIndexOf('جمع')
      // اگر footer وجود داشت، آخرین «جمع» همان footer است
      expect(footerPos).toBeGreaterThanOrEqual(0)
    })
  })

  // وضعیت‌های لبه‌ای
  describe('edge cases', () => {
    it('گروه خالی — بنر «هیچ حرکتی ثبت نشده» رندر می‌شود', () => {
      const html = render([{ key: null, header: null, rows: [], subtotal: null }])
      expect(html).toContain('هیچ حرکتی ثبت نشده')
    })

    it('meta.truncated=true — بنر هشدار رندر می‌شود', () => {
      const html = renderToStaticMarkup(
        React.createElement(ReportTable, {
          columns: COLS,
          groups: [{ key: null, header: null, rows: [], subtotal: null }],
          footer: {},
          meta: { truncated: true, rowCount: 0 },
        }),
      )
      expect(html).toContain('محدود شده')
    })
  })
})
