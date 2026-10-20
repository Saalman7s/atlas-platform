// seed جدول مادهٔ ۱۴۹ (استهلاکات ق.م.م) — کارت ۲۸.
//
// می‌خواند: docs/bazaar/features/data/article-149/table.csv (منبع کارت ۲۶، تأییدشدهٔ
// کارت ۲۷ — ۱۷۰/۱۷۰ مطابق بخشنامهٔ 200/95/78). CSV را دست نمی‌زند (کارت 27 تأیید کرده).
//
// چاپ می‌کند: یک بلوک `INSERT … ON CONFLICT DO NOTHING` روی stdout که عیناً داخل
// migrations/20261021000000_phase21_article149_table/migration.sql نشسته — پس این
// اسکریپت و خودِ migration همیشه قابل diff‌اند:
//
//   npx tsx prisma/bazaar/scripts/article149-to-sql.ts | diff - <(بلوک INSERT را از
//     migration.sql جدا کن)
//
// 🔴 ردیف‌های placeholder (هر دو ستون عددی CSV خالی — SOURCE.md «تفسیر ۱»: تمام‌هزینهٔ
// سال اول، سقف، نسبت قرارداد/تولید، …؛ قاعدهٔ واقعی در `note` است، نه در
// method/rate/years) seed می‌شوند با method هم NULL، نه فقط rate/years — CSV برای هر
// ردیف یک method می‌گذارد چون اسکیمای CSV آن را الزامی کرده (SOURCE.md «تست پذیرش»)،
// ولی اینجا یک رقم ساختگی STRAIGHT_LINE نباید وارد دیتابیس شود.
//
// id با `gen_random_uuid()::text` در خودِ SQL تولید می‌شود (نه اینجا) — همان idiom
// migrations/20260829130000_phase4_category_supplier_settlement/migration.sql —
// چون ستون id در migration پایهٔ فاز (20261019000000) هیچ DEFAULT ندارد.
import fs from 'node:fs'
import path from 'node:path'

const CSV_PATH = path.resolve(
  __dirname,
  '../../../../../../docs/bazaar/features/data/article-149/table.csv',
)

const TABLE_VERSION = '1394-04-31' // بر خودِ دو PDF رسمی چاپ شده — SOURCE.md
const SOURCE_REF = 'بخشنامه 200/95/78'
const EXPECTED_ROW_COUNT = 170

const CSV_COLUMNS = [
  'groupNo',
  'groupTitle',
  'rowNo',
  'assetTitle',
  'method',
  'ratePercent',
  'usefulLifeYears',
  'note',
] as const

type CsvRow = Record<(typeof CSV_COLUMNS)[number], string>

// CSV بدون quoting است (تأییدشده: هیچ‌کدام از ۱۷۰ ردیف کاما یا نقل‌قول داخل متن
// فارسی‌اش ندارد — کاماهای فارسی «،» با کاماهای جداکننده‌ی ستون یکی نیستند) — پس split
// ساده کافی است؛ سخت‌گیری با شمارش ستون جای یک CSV parser کامل را می‌گیرد.
function parseCsv(text: string): CsvRow[] {
  const lines = text.split('\n').filter((line) => line.length > 0)
  const header = lines[0]!.split(',')
  if (header.length !== CSV_COLUMNS.length || CSV_COLUMNS.some((c, i) => header[i] !== c)) {
    throw new Error(`سرستون CSV غیرمنتظره: ${lines[0]}`)
  }
  return lines.slice(1).map((line, i) => {
    const cols = line.split(',')
    if (cols.length !== CSV_COLUMNS.length) {
      throw new Error(
        `ردیف ${i + 2}: ${cols.length} ستون به‌جای ${CSV_COLUMNS.length}: ${line}`,
      )
    }
    const row = {} as CsvRow
    CSV_COLUMNS.forEach((key, idx) => {
      row[key] = cols[idx]!
    })
    return row
  })
}

function sqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`
}

function sqlNullableString(value: string): string {
  return value === '' ? 'NULL' : sqlString(value)
}

function sqlInt(value: string): string {
  if (!/^-?\d+$/.test(value)) throw new Error(`عدد نامعتبر: «${value}»`)
  return value
}

function sqlNullableInt(value: string): string {
  return value === '' ? 'NULL' : sqlInt(value)
}

function buildInsert(rows: CsvRow[]): string {
  const values = rows.map((r) => {
    // placeholder: هر دو ستون عددی خالی‌اند (تعریف دقیق SOURCE.md «تفسیر ۱»، بالا را
    // ببینید) — در این حالت method هم NULL می‌شود، نه مقدار STRAIGHT_LINE خودِ CSV.
    const isPlaceholder = r.ratePercent === '' && r.usefulLifeYears === ''
    if (isPlaceholder && r.note === '') {
      throw new Error(
        `ردیف ${r.groupNo}/${r.rowNo}: placeholder بی note — قاعدهٔ متنی گم است`,
      )
    }
    const method = isPlaceholder ? 'NULL' : sqlString(r.method)
    const ratePercent = isPlaceholder ? 'NULL' : sqlNullableInt(r.ratePercent)
    const usefulLifeYears = isPlaceholder ? 'NULL' : sqlNullableInt(r.usefulLifeYears)
    return (
      `  (gen_random_uuid()::text, '${TABLE_VERSION}', ${sqlString(SOURCE_REF)}, ` +
      `${sqlInt(r.groupNo)}, ${sqlString(r.groupTitle)}, ${sqlString(r.rowNo)}, ` +
      `${sqlString(r.assetTitle)}, ${method}, ${ratePercent}, ${usefulLifeYears}, ` +
      `${sqlNullableString(r.note)})`
    )
  })

  return (
    `INSERT INTO "TaxDepreciationRate"\n` +
    `  ("id", "tableVersion", "sourceRef", "groupNo", "groupTitle", "rowNo", "assetTitle", "method", "ratePercent", "usefulLifeYears", "note")\n` +
    `VALUES\n` +
    values.join(',\n') +
    `\n` +
    `ON CONFLICT ("tableVersion", "groupNo", "rowNo") DO NOTHING;\n`
  )
}

function main() {
  const csv = fs.readFileSync(CSV_PATH, 'utf8')
  const rows = parseCsv(csv)
  if (rows.length !== EXPECTED_ROW_COUNT) {
    throw new Error(`انتظار ${EXPECTED_ROW_COUNT} ردیف بود، ${rows.length} خوانده شد`)
  }
  process.stdout.write(buildInsert(rows))
}

main()
