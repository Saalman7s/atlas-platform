/**
 * تست پذیرش خودکار استخراج PDF فاکتور (بند «معیار پذیرش» در سند فاز ۲):
 * روی هر دو فایل نمونه، در دست‌کم ۱۵۸ ردیف رابطهٔ مقدار × قیمت واحد = مبلغ باید
 * دقیقاً برقرار باشد. اجرا: `pnpm --filter @atlas/bazaar verify:pdf-import`
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { parseInvoicePdf } from './parse-invoice'

const SAMPLE_FILES = ['شرکت گاز.pdf', 'شرکت گاز2.pdf']
const MIN_MATCHING_ROWS = 158

async function main() {
  let totalRows = 0
  let totalMatch = 0
  const failures: string[] = []

  for (const fileName of SAMPLE_FILES) {
    const filePath = path.join(process.cwd(), '..', '..', 'docs', 'bazaar', 'file-samples', fileName)
    const bytes = await readFile(filePath)
    const { invoiceDate, rows } = await parseInvoicePdf(bytes)

    const matching = rows.filter((r) => r.problem === null && r.qty * r.unitPrice === r.amount)
    console.log(`${fileName}: ${rows.length} ردیف، ${matching.length} مطابق، تاریخ فاکتور=${invoiceDate}`)

    const problems = rows.filter((r) => r.problem !== null)
    for (const p of problems.slice(0, 10)) {
      console.log(`  مشکل‌دار: ردیف ${p.rowIndex} — ${p.rawName} — ${p.problem}`)
    }

    totalRows += rows.length
    totalMatch += matching.length
  }

  console.log(`جمع کل: ${totalRows} ردیف، ${totalMatch} مطابق (حداقل لازم: ${MIN_MATCHING_ROWS})`)

  if (totalMatch < MIN_MATCHING_ROWS) {
    failures.push(`فقط ${totalMatch} ردیف با رابطهٔ مقدار×قیمت=مبلغ مطابقت داشت، حداقل لازم ${MIN_MATCHING_ROWS} است`)
  }

  // نام‌های کلیدی نمونه که باید سالم دربیایند (سند: اگر «شرکت» به «شرت» تبدیل شد یعنی جدول GID ناقص است)
  const allRows = (
    await Promise.all(
      SAMPLE_FILES.map(async (fileName) => {
        const filePath = path.join(process.cwd(), '..', '..', 'docs', 'bazaar', 'file-samples', fileName)
        const bytes = await readFile(filePath)
        return (await parseInvoicePdf(bytes)).rows
      })
    )
  ).flat()
  const expectedNames = ['چسب پهن 90 یارد کروم - سوپر کریستال', 'کیف کوله بزرگ مسافرتی کد 38']
  for (const expected of expectedNames) {
    if (!allRows.some((r) => r.rawName === expected)) {
      failures.push(`نام مورد انتظار پیدا نشد: «${expected}»`)
    }
  }

  if (failures.length > 0) {
    console.error('\nشکست تست پذیرش:')
    for (const f of failures) console.error(`  - ${f}`)
    process.exit(1)
  }

  console.log('\nتست پذیرش موفق بود.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
