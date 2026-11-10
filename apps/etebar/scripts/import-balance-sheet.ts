/**
 * ETB-M20 card 1 — ترازنامه‌ی ۳ سال (۱۴۰۲/۱۴۰۳/۱۴۰۴) را از فایل اکسل تراز می‌خواند و برای
 * کارت «نمودار رشد ترازنامه» در داشبورد اعتبار آماده می‌کند. هیچ عددی در این فایل
 * hardcode نیست — هر مقدار مستقیماً از سلول مشخص‌شده‌ی شیت خوانده می‌شود؛ برچسب هر سلول
 * قبل از خواندن مقدار بررسی می‌شود تا اگر ساختار شیت تغییر کند، اسکریپت خطا بدهد نه
 * یک عدد غلط بسازد.
 *
 * اجرا (dev — فقط خواندن + نوشتن فایل JSON):
 *   cd apps/etebar && npx tsx scripts/import-balance-sheet.ts \
 *     --file "/path/to/تراز.xlsx" \
 *     --year 1402="تراز 1402" --year 1403="تراز1403 " --year 1404="تراز 1404" \
 *     --out /home/saeed/داده/etebar/balance-sheet-growth-1402-1404.json
 *
 * اجرا (+ نوشتن در دیتابیس dev — نیاز به postgres در دسترس روی localhost:5432):
 *   ETEBAR_DATABASE_URL=postgresql://atlas:atlas@localhost:5432/etebar_db \
 *     npx tsx scripts/import-balance-sheet.ts ...همان آرگومان‌های بالا... --write-db
 *
 * برای prod، همان JSON خروجی را با یک psql ساده جایگزین کن — بدون نیاز به این اسکریپت
 * یا تغییر docker-compose؛ دستور دقیق: `docs/etebar/finance-balance-sheet-growth.md`.
 */
import * as fs from 'node:fs'
import * as path from 'node:path'
// 'xlsx' از پیش در workspace هست (وابستگی @atlas/excel-import، هوییست‌شده در
// node_modules ریشه) — طبق کارت وابستگی npm تازه اضافه نشده، نه در package.json این اپ.
import * as XLSX from 'xlsx'
import { balanceSheetGrowthDatasetSchema, type BalanceSheetYearEntry } from '../lib/finance/balance-sheet-growth-shared'

interface FieldSpec {
  key: Exclude<keyof BalanceSheetYearEntry, 'year' | 'sourceCells' | 'sourceSheet'>
  valueCell: string
  labelCell: string
  expectedLabelSubstring: string
}

// محل هر فیلد در سه شیت پایه (تراز 1402 / تراز1403  / تراز 1404) یکسان است — با دست
// تک‌تک سه شیت بررسی و تطبیق داده شد (گزارش کارت). اگر ساختار یک شیت فرق کند، بررسی
// برچسب زیر همان‌جا با پیام خطا متوقف می‌شود.
// شیت‌ها از ستون B شروع می‌شوند (ws['!ref'] = "B1:L35"/"B1:P37"، نه A1) — ستون شرح/برچسب
// سمت دارایی B، مقدار C؛ سمت بدهی/حقوق مالکانه برچسب E، مقدار F. با `ws['C33']` و
// فرمول واقعی سلول (`C14+C30`) تأیید شد، نه صرفاً حدس چیدمان.
const FIELD_SPECS: FieldSpec[] = [
  { key: 'totalAssets', valueCell: 'C33', labelCell: 'B33', expectedLabelSubstring: 'جمع دارایی' },
  { key: 'nonCurrentAssets', valueCell: 'C14', labelCell: 'B14', expectedLabelSubstring: 'جمع داراییهای غیر جاری' },
  { key: 'currentAssets', valueCell: 'C30', labelCell: 'B30', expectedLabelSubstring: 'جمع داراییهای جاری' },
  { key: 'totalLiabilities', valueCell: 'F32', labelCell: 'E32', expectedLabelSubstring: 'جمع بدهی' },
  { key: 'totalEquity', valueCell: 'F15', labelCell: 'E15', expectedLabelSubstring: 'جمع حقوق مالکانه' },
  { key: 'capital', valueCell: 'F6', labelCell: 'E6', expectedLabelSubstring: 'سرمایه' },
  { key: 'retainedEarnings', valueCell: 'F13', labelCell: 'E13', expectedLabelSubstring: 'سود و زیان انباشته' },
  { key: 'cash', valueCell: 'C22', labelCell: 'B22', expectedLabelSubstring: 'موجودی نقد' },
]

// بررسی جمع‌ها — فقط هشدار، مانع نوشتن داده نمی‌شود، چون ممکن است گرد کردن اعشاری در خودِ
// فایل منبع باشد (در سه شیت واقعی زیر ۱ ریال اختلاف دیده شد).
const BALANCE_TOLERANCE_RIAL = 2

interface CliArgs {
  file: string
  out?: string
  sqlOut?: string
  writeDb: boolean
  years: Record<string, string>
  unitYear?: string
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { file: '', writeDb: false, years: {} }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--file') args.file = argv[++i]
    else if (a === '--out') args.out = argv[++i]
    else if (a === '--sql-out') args.sqlOut = argv[++i]
    else if (a === '--write-db') args.writeDb = true
    else if (a === '--unit-year') args.unitYear = argv[++i]
    else if (a === '--year') {
      const pair = argv[++i]
      const eq = pair?.indexOf('=') ?? -1
      if (!pair || eq === -1) throw new Error(`--year باید به شکل 1402=نام‌شیت باشد، نه: ${pair}`)
      args.years[pair.slice(0, eq)] = pair.slice(eq + 1)
    } else {
      throw new Error(`آرگومان ناشناخته: ${a}`)
    }
  }
  if (!args.file) throw new Error('--file لازم است')
  if (Object.keys(args.years).length === 0) throw new Error('حداقل یک --year=شیت لازم است')
  return args
}

/**
 * فایل SQL می‌سازد که با `psql` روی prod اجرا می‌شود و ردیف SystemSetting را upsert می‌کند.
 *
 * - مقدار JSON با dollar-quoting ($body$…$body$) ایمن است — هیچ کاراکتری نیاز به escape ندارد.
 * - id جدید با gen_random_uuid() ساخته می‌شود فقط در INSERT؛ UPDATE آن را دست نمی‌زند.
 * - updatedAt در UPDATE به NOW() تنظیم می‌شود (Prisma در اپ همین کار را می‌کند).
 * - تراکنش با COMMIT؛ قبل از اجرای واقعی می‌توان COMMIT را با ROLLBACK جایگزین کرد.
 */
function buildSqlContent(datasetJson: string): string {
  const key = 'finance.balanceSheetGrowth'
  const label = 'داده‌ی رشد ترازنامه (۳ سال)'
  const group = 'finance'
  const type = 'json'

  // dollar-quoting: از $body$ به عنوان delimiter استفاده می‌کنیم — احتمال تداخل با JSON ندارد
  return `-- SystemSetting upsert — کلید: ${key}
-- ساخته‌شده توسط: apps/etebar/scripts/import-balance-sheet.ts --sql-out
-- اجرا: psql -U atlas -d etebar_db < this-file.sql
-- بکاپ پیش از اجرا: pg_dump -U atlas -d etebar_db -t "SystemSetting" > backup.sql

BEGIN;

INSERT INTO "SystemSetting" (id, key, value, label, "group", type, "updatedAt", "updatedBy")
VALUES (
  gen_random_uuid(),
  '${key}',
  $body$${datasetJson}$body$,
  '${label}',
  '${group}',
  '${type}',
  NOW(),
  NULL
)
ON CONFLICT (key) DO UPDATE SET
  value     = EXCLUDED.value,
  label     = EXCLUDED.label,
  "group"   = EXCLUDED.group,
  type      = EXCLUDED.type,
  "updatedAt" = NOW();

COMMIT;
`
}

function writeSqlFile(sqlOutPath: string, datasetJson: string): void {
  const content = buildSqlContent(datasetJson)
  fs.mkdirSync(path.dirname(sqlOutPath), { recursive: true })
  fs.writeFileSync(sqlOutPath, content, 'utf-8')
  console.log(`🗄️  SQL نوشته شد: ${sqlOutPath}`)
}

function getCellValue(sheet: XLSX.WorkSheet, addr: string): unknown {
  return sheet[addr]?.v
}

function getCellText(sheet: XLSX.WorkSheet, addr: string): string {
  const v = getCellValue(sheet, addr)
  return v === undefined || v === null ? '' : String(v).trim()
}

function readYearEntry(sheet: XLSX.WorkSheet, sheetName: string, year: number): BalanceSheetYearEntry {
  const sourceCells: Record<string, string> = {}
  const values: Record<string, number> = {}

  for (const spec of FIELD_SPECS) {
    const label = getCellText(sheet, spec.labelCell)
    if (!label.includes(spec.expectedLabelSubstring)) {
      throw new Error(
        `شیت «${sheetName}» سلول ${spec.labelCell} انتظار برچسب شامل «${spec.expectedLabelSubstring}» داشت، ` +
          `اما «${label}» پیدا شد — ساختار شیت فرق کرده، اسکریپت متوقف شد.`
      )
    }
    const raw = getCellValue(sheet, spec.valueCell)
    if (typeof raw !== 'number') {
      throw new Error(`شیت «${sheetName}» سلول ${spec.valueCell} (${spec.key}) عدد نیست: ${JSON.stringify(raw)}`)
    }
    values[spec.key] = raw
    sourceCells[spec.key] = spec.valueCell
  }

  // بررسی تراز — فقط هشدار در stderr
  const assetsSum = values.currentAssets + values.nonCurrentAssets
  if (Math.abs(assetsSum - values.totalAssets) > BALANCE_TOLERANCE_RIAL) {
    console.warn(
      `⚠️  ${sheetName}: جاری(${values.currentAssets}) + غیرجاری(${values.nonCurrentAssets}) = ${assetsSum} ≠ جمع داراییها(${values.totalAssets})`
    )
  }
  const liabEquitySum = values.totalLiabilities + values.totalEquity
  if (Math.abs(liabEquitySum - values.totalAssets) > BALANCE_TOLERANCE_RIAL) {
    console.warn(
      `⚠️  ${sheetName}: بدهی(${values.totalLiabilities}) + حقوق مالکانه(${values.totalEquity}) = ${liabEquitySum} ≠ جمع داراییها(${values.totalAssets})`
    )
  }

  return {
    year,
    totalAssets: values.totalAssets,
    nonCurrentAssets: values.nonCurrentAssets,
    currentAssets: values.currentAssets,
    totalLiabilities: values.totalLiabilities,
    totalEquity: values.totalEquity,
    capital: values.capital,
    retainedEarnings: values.retainedEarnings,
    cash: values.cash,
    sourceCells,
    sourceSheet: sheetName,
  }
}

/** واحد مبلغ را از سربرگ ستون «ارزش تقریبی(ریال)» شیت مرجع می‌خواند — عدد نیست، فقط متن سربرگ. */
function detectUnit(sheet: XLSX.WorkSheet, sheetName: string): { unit: 'IRR' | 'UNKNOWN'; unitSource: string } {
  const header = getCellText(sheet, 'P2')
  if (header.includes('ریال')) {
    return { unit: 'IRR', unitSource: `${sheetName}!P2 = "${header}"` }
  }
  console.warn(`⚠️  واحد مبلغ از ${sheetName}!P2 قابل تشخیص نبود (متن: "${header}") — unit=UNKNOWN ثبت می‌شود.`)
  return { unit: 'UNKNOWN', unitSource: `${sheetName}!P2 (نامشخص)` }
}

async function writeToDb(datasetJson: string): Promise<void> {
  // import دینامیک: فقط وقتی --write-db داده شده، این اسکریپت به دیتابیس وصل می‌شود.
  const { PrismaPg } = await import('@prisma/adapter-pg')
  const { PrismaClient } = await import('@prisma/etebar-client')
  if (!process.env.ETEBAR_DATABASE_URL) {
    throw new Error('ETEBAR_DATABASE_URL تنظیم نشده — برای dev از localhost:5432 به‌جای db:5432 استفاده کن (مستند در docs/etebar).')
  }
  const adapter = new PrismaPg({ connectionString: process.env.ETEBAR_DATABASE_URL })
  const db = new PrismaClient({ adapter })
  try {
    await db.systemSetting.upsert({
      where: { key: 'finance.balanceSheetGrowth' },
      create: {
        key: 'finance.balanceSheetGrowth',
        value: datasetJson,
        label: 'داده‌ی رشد ترازنامه (۳ سال)',
        group: 'finance',
        type: 'json',
      },
      update: { value: datasetJson },
    })
    console.log('✅ در SystemSetting (key=finance.balanceSheetGrowth) نوشته شد.')
  } finally {
    await db.$disconnect()
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const wb = XLSX.readFile(args.file)

  const yearEntries = Object.entries(args.years)
    .map(([yearStr, sheetName]) => ({ year: Number(yearStr), sheetName }))
    .sort((a, b) => a.year - b.year)

  const entries: BalanceSheetYearEntry[] = []
  for (const { year, sheetName } of yearEntries) {
    const sheet = wb.Sheets[sheetName]
    if (!sheet) {
      throw new Error(`شیت «${sheetName}» در فایل نیست. شیت‌های موجود: ${wb.SheetNames.join(' | ')}`)
    }
    entries.push(readYearEntry(sheet, sheetName, year))
  }

  const unitYearStr = args.unitYear ?? String(Math.max(...yearEntries.map((y) => y.year)))
  const unitSheetName = args.years[unitYearStr]
  const { unit, unitSource } = detectUnit(wb.Sheets[unitSheetName], unitSheetName)

  const dataset = balanceSheetGrowthDatasetSchema.parse({
    unit,
    unitSource,
    sourceFile: path.basename(args.file),
    generatedAt: new Date().toISOString(),
    years: entries,
  })

  const json = JSON.stringify(dataset, null, 2) + '\n'

  if (args.out) {
    fs.mkdirSync(path.dirname(args.out), { recursive: true })
    fs.writeFileSync(args.out, json, 'utf-8')
    console.log(`📝 نوشته شد: ${args.out}`)
  } else {
    console.log(json)
  }

  if (args.sqlOut) {
    writeSqlFile(args.sqlOut, JSON.stringify(dataset))
  }

  if (args.writeDb) {
    await writeToDb(JSON.stringify(dataset))
  }
}

main().catch((error) => {
  console.error('❌', error instanceof Error ? error.message : error)
  process.exitCode = 1
})
