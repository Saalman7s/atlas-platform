/**
 * وارد کردن فهرست پرسنل شرکت پشتیبان (سفیدلیست) از فایل‌های اکسل کارفرما.
 *
 *   pnpm --filter @atlas/bazaar import:sponsor-roster -- \
 *     --company "شرکت گاز" [--dry-run] [--emit-sql out.sql] <file.xlsx> [...]
 *
 * ⚠️ چرا حالت `--emit-sql` هست: طبق docs/bazaar/deployment/ONPREM.md ایمیج پروداکشن
 * **هیچ TS toolchain ندارد**، پس این اسکریپت آن‌جا اجرا نمی‌شود. جریان پروداکشن این است:
 * روی لپ‌تاپ با `--emit-sql` یک فایل SQL خودبسنده و idempotent ساخته می‌شود، به سرور
 * منتقل و با psql داخل کانتینر پستگرس اجرا می‌شود. هیچ دادهٔ شخصی وارد گیت نمی‌شود.
 *
 * ⚠️ محرمانگی: این اسکریپت هرگز کد ملی یا نام را در خروجی چاپ نمی‌کند — فقط شمارش و
 * شمارهٔ ردیف. فایل SQL تولیدشده دادهٔ واقعی دارد و مثل خود فایل اکسل محرمانه است؛
 * `*.sql` تولیدی را در گیت نگذارید و بعد از اجرا از سرور پاک کنید.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'
import { randomUUID } from 'node:crypto'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, type SponsorMemberGroup } from '@prisma/bazaar-client'
import { readExcelData } from '@atlas/excel-import'
import { isValidIranianNationalId } from '../national-id'
import { normalizeDigits, NATIONAL_ID_LENGTH, PERSONNEL_NO_LENGTH } from './member-key'

/**
 * کدام شیت‌ها فهرست استحقاق‌اند — **صریح و نه خودکار**.
 *
 * ⚠️ تلهٔ واقعی این داده: فایل «گزارش كاركنان» یک شیت سوم به نام «غیبت» دارد که ۹۵۶
 * شمارهٔ پرسنلی در آن است و ستون کد ملی هم ندارد. آن فهرستِ **غیبت** است، نه استحقاق.
 * تشخیص خودکار «هر شیتی که ستون پرسنلی دارد» آن ۹۵۶ نفر را اشتباهاً واجد شرایط می‌کرد.
 * پس شیت‌ها با نام تصریح می‌شوند و هرچه در این فهرست نباشد وارد نمی‌شود.
 */
const SHEET_SPECS: { sheet: string; group: SponsorMemberGroup }[] = [
  { sheet: 'جاری', group: 'CONTRACTOR' },
  { sheet: 'کارکنان رسمی 14050611', group: 'OFFICIAL' },
  { sheet: 'کارکنان قرارداد مستقیم کارگری', group: 'DIRECT_CONTRACT' },
]

/** شیت‌هایی که عمداً نادیده گرفته می‌شوند — تا اگر روزی اضافه شدند، سکوت نباشد. */
const IGNORED_SHEETS = ['غیبت']

interface RosterRow {
  nationalId: string | null
  personnelNo: string | null
  fullName: string
  group: SponsorMemberGroup
  jobTitle: string | null
  contractTitle: string | null
  sourceBatch: string
}

/** ستون‌ها با نام هدر پیدا می‌شوند، نه با موقعیت — دو فایل چیدمان متفاوتی دارند. */
function findColumns(header: unknown[]): Record<string, number> {
  const norm = (v: unknown) => String(v ?? '').replace(/\s+/g, ' ').trim()
  const map: Record<string, number> = {}
  header.forEach((cell, i) => {
    const h = norm(cell)
    if (!h) return
    if (/^(شماره|کد)\s*ملی$/.test(h)) map.nationalId = i
    else if (/پرسنلی/.test(h)) map.personnelNo = i
    else if (/^نام\s*و\s*نام\s*خانوادگی$/.test(h)) map.fullName = i
    else if (/^نام\s*خانوادگی$/.test(h)) map.lastName = i
    else if (/^نام$/.test(h)) map.firstName = i
    else if (/عنوان\s*شغلی/.test(h)) map.jobTitle = i
    else if (/عنوان\s*پیمان/.test(h)) map.contractTitle = i
  })
  return map
}

/**
 * صفرهای ابتدایی: اگر سلول به‌جای متن، عدد ذخیره شده باشد، اکسل صفر ابتدایی را
 * می‌اندازد و کد ملی ۱۰رقمی ۹رقمی می‌شود. در فایل‌های فعلی همه متن‌اند (بررسی شد)،
 * ولی این pad ارزان است و فایل بعدی ممکن است این‌طور نباشد.
 */
function padKey(raw: unknown, width: number): string | null {
  const digits = normalizeDigits(String(raw ?? '')).replace(/\D/g, '')
  if (!digits) return null
  if (digits.length > width) return null
  return digits.padStart(width, '0')
}

function parseSheet(
  buffer: Buffer,
  spec: { sheet: string; group: SponsorMemberGroup },
  actualSheetName: string,
  sourceBatch: string,
  rows: unknown[][],
): { parsed: RosterRow[]; skipped: number; noKey: number; badChecksum: number } {
  const header = rows[0] ?? []
  const cols = findColumns(header)
  if (cols.nationalId === undefined && cols.personnelNo === undefined) {
    throw new Error(
      `شیت «${actualSheetName}»: نه ستون کد ملی دارد نه شمارهٔ پرسنلی — چیدمان فایل عوض شده است`,
    )
  }

  const parsed: RosterRow[] = []
  let skipped = 0
  let noKey = 0
  let badChecksum = 0

  for (const row of rows.slice(1)) {
    const nationalId =
      cols.nationalId !== undefined ? padKey(row[cols.nationalId], NATIONAL_ID_LENGTH) : null
    const personnelNo =
      cols.personnelNo !== undefined ? padKey(row[cols.personnelNo], PERSONNEL_NO_LENGTH) : null

    const fullName =
      cols.fullName !== undefined
        ? String(row[cols.fullName] ?? '').trim()
        : [row[cols.firstName!], row[cols.lastName!]]
            .map((v) => String(v ?? '').trim())
            .filter(Boolean)
            .join(' ')

    // ردیف پایانی «تعداد کل:2192» و ردیف‌های خالی هر دو این‌جا می‌افتند بیرون
    if (!nationalId && !personnelNo) {
      if (fullName) noKey++
      else skipped++
      continue
    }
    if (!fullName) {
      noKey++
      continue
    }

    if (nationalId && !isValidIranianNationalId(nationalId)) badChecksum++

    parsed.push({
      nationalId,
      personnelNo,
      fullName,
      group: spec.group,
      jobTitle: cols.jobTitle !== undefined ? String(row[cols.jobTitle] ?? '').trim() || null : null,
      contractTitle:
        cols.contractTitle !== undefined
          ? String(row[cols.contractTitle] ?? '').trim() || null
          : null,
      sourceBatch,
    })
  }

  return { parsed, skipped, noKey, badChecksum }
}

function sqlLiteral(v: string | null): string {
  if (v === null) return 'NULL'
  return `'${v.replace(/'/g, "''")}'`
}

/**
 * SQL خودبسنده و idempotent برای پروداکشن. از ON CONFLICT روی همان یکتایی‌های اسکیما
 * استفاده می‌کند، پس اجرای دوباره ردیف تکراری نمی‌سازد و فقط نام/گروه را تازه می‌کند.
 *
 * ⚠️ شناسه‌ها **در خود SQL و از روی نام شرکت** پیدا می‌شوند، نه به‌صورت UUID ثابت:
 * organizationId و sponsorCompanyId در dev و production فرق دارند. نسخهٔ اول این تابع
 * UUIDهای dev را داخل فایل می‌نوشت و روی سرور یا خطای کلید خارجی می‌داد یا — بدتر —
 * اگر تصادفاً وجود می‌داشت، ردیف‌ها را به سازمان اشتباه می‌چسباند.
 */
function emitSql(rows: RosterRow[], companyName: string): string {
  const lines: string[] = [
    '-- فهرست پرسنل شرکت پشتیبان (سفیدلیست) — تولیدشده توسط lib/sponsor/import-roster.ts',
    '-- ⚠️ دادهٔ شخصی. در گیت کامیت نکنید و بعد از اجرا از سرور پاک کنید.',
    '-- پیش‌نیاز: migration «sponsor_member_whitelist» اجرا شده باشد و شرکت پشتیبان وجود داشته باشد.',
    'BEGIN;',
    '',
    '-- اگر شرکت پیدا نشود، همین‌جا با خطا متوقف می‌شود تا فایل نیمه‌کاره اجرا نشود',
    'DO $$ BEGIN',
    `  IF NOT EXISTS (SELECT 1 FROM "SponsorCompany" WHERE name = ${sqlLiteral(companyName)}) THEN`,
    `    RAISE EXCEPTION 'شرکت پشتیبان % پیدا نشد', ${sqlLiteral(companyName)};`,
    '  END IF;',
    'END $$;',
    '',
  ]
  for (const r of rows) {
    // دو ON CONFLICT جدا لازم است چون دو یکتایی جدا داریم و Postgres در یک دستور فقط
    // یکی را می‌پذیرد؛ کلید کد ملی مقدم است چون پایدارتر است.
    const conflictTarget = r.nationalId
      ? '("sponsorCompanyId", "nationalId")'
      : '("sponsorCompanyId", "personnelNo")'
    lines.push(
      `INSERT INTO "SponsorMember" ("id","organizationId","sponsorCompanyId","nationalId","personnelNo","fullName","group","jobTitle","contractTitle","isActive","sourceBatch","createdAt","updatedAt") ` +
        `SELECT ${sqlLiteral(randomUUID())}, c."organizationId", c."id", ` +
        `${sqlLiteral(r.nationalId)},${sqlLiteral(r.personnelNo)},${sqlLiteral(r.fullName)},` +
        `'${r.group}',${sqlLiteral(r.jobTitle)},${sqlLiteral(r.contractTitle)},true,${sqlLiteral(r.sourceBatch)},NOW(),NOW() ` +
        `FROM "SponsorCompany" c WHERE c.name = ${sqlLiteral(companyName)} ` +
        `ON CONFLICT ${conflictTarget} DO UPDATE SET "fullName"=EXCLUDED."fullName","group"=EXCLUDED."group",` +
        `"personnelNo"=COALESCE(EXCLUDED."personnelNo","SponsorMember"."personnelNo"),` +
        `"nationalId"=COALESCE(EXCLUDED."nationalId","SponsorMember"."nationalId"),` +
        `"jobTitle"=EXCLUDED."jobTitle","contractTitle"=EXCLUDED."contractTitle",` +
        `"isActive"=true,"sourceBatch"=EXCLUDED."sourceBatch","updatedAt"=NOW();`,
    )
  }
  lines.push('', 'COMMIT;', '')
  return lines.join('\n')
}

async function main() {
  const argv = process.argv.slice(2)
  const flag = (name: string): string | null => {
    const i = argv.indexOf(`--${name}`)
    return i >= 0 ? (argv[i + 1] ?? null) : null
  }
  const has = (name: string) => argv.includes(`--${name}`)

  const companyName = flag('company')
  const emitSqlPath = flag('emit-sql')
  const dryRun = has('dry-run')
  const files = argv.filter((a) => a.toLowerCase().endsWith('.xlsx'))

  if (!companyName || files.length === 0) {
    console.error(
      'استفاده: import-sponsor-roster --company "نام شرکت" [--dry-run] [--emit-sql out.sql] <file.xlsx> ...',
    )
    process.exit(1)
  }

  // ─── خواندن و اعتبارسنجی فایل‌ها ─────────────────────────────────────────────
  const all: RosterRow[] = []
  const stats: string[] = []

  for (const file of files) {
    const buffer = readFileSync(file)
    const sourceBatch = basename(file, '.xlsx')

    // نام شیت‌ها در فایل واقعی فاصلهٔ اضافی دارند («غیبت »)، پس تطبیق با trim است
    const XLSX = await import('xlsx')
    const wb = XLSX.read(buffer, { type: 'buffer' })
    const sheetNames: string[] = wb.SheetNames

    for (const actual of sheetNames) {
      const trimmed = actual.trim()
      if (IGNORED_SHEETS.some((s) => trimmed === s)) {
        stats.push(`  «${trimmed}» — عمداً نادیده گرفته شد (فهرست استحقاق نیست)`)
        continue
      }
      const spec = SHEET_SPECS.find((s) => s.sheet === trimmed)
      if (!spec) {
        stats.push(`  ⚠️ «${trimmed}» — در فهرست شیت‌های شناخته‌شده نیست، رد شد`)
        continue
      }

      const rows = (await readExcelData(buffer, 0, undefined, actual)) as unknown[][]
      const res = parseSheet(buffer, spec, actual, sourceBatch, rows)
      all.push(...res.parsed)
      stats.push(
        `  «${trimmed}» [${spec.group}] → ${res.parsed.length} ردیف` +
          (res.noKey ? `، ${res.noKey} بدون کلید/نام` : '') +
          (res.badChecksum ? `، ${res.badChecksum} رقم کنترلی مشکوک` : ''),
      )
    }
  }

  // ─── حذف تکراری ────────────────────────────────────────────────────────────
  // همان شخص در دو فایل (رسمی و پیمانکاری) دیده می‌شود. اولی برنده است و دومی فقط
  // شمارش می‌شود — ادغام خودکار دو ردیف با گروه‌های متفاوت تصمیم کارفرماست، نه ما.
  const byNationalId = new Map<string, RosterRow>()
  const byPersonnelNo = new Map<string, RosterRow>()
  const unique: RosterRow[] = []
  let duplicates = 0

  for (const r of all) {
    const nKey = r.nationalId
    const pKey = r.personnelNo
    if ((nKey && byNationalId.has(nKey)) || (pKey && byPersonnelNo.has(pKey))) {
      duplicates++
      continue
    }
    if (nKey) byNationalId.set(nKey, r)
    if (pKey) byPersonnelNo.set(pKey, r)
    unique.push(r)
  }

  console.log('\n📄 شیت‌ها:')
  stats.forEach((s) => console.log(s))
  console.log(
    `\n📊 مجموع خوانده‌شده: ${all.length} | یکتا: ${unique.length} | تکراری حذف‌شده: ${duplicates}`,
  )
  console.log(
    `   با کد ملی: ${unique.filter((r) => r.nationalId).length} | ` +
      `با شمارهٔ پرسنلی: ${unique.filter((r) => r.personnelNo).length} | ` +
      `هر دو: ${unique.filter((r) => r.nationalId && r.personnelNo).length}`,
  )

  if (unique.length === 0) {
    console.error('\n❌ هیچ ردیف معتبری خوانده نشد — کاری انجام نشد.')
    process.exit(1)
  }

  // ─── اتصال به دیتابیس برای پیدا کردن سازمان و شرکت ──────────────────────────
  const DATABASE_URL =
    process.env.BAZAAR_DATABASE_URL ?? 'postgresql://atlas:atlas@localhost:5432/bazaar_db'
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) })

  try {
    const company = await db.sponsorCompany.findFirst({ where: { name: companyName } })
    if (!company) {
      const available = await db.sponsorCompany.findMany({ select: { name: true } })
      console.error(
        `\n❌ شرکت پشتیبان «${companyName}» پیدا نشد. موجود: ${available.map((c) => c.name).join('، ') || '—'}`,
      )
      process.exit(1)
    }

    if (emitSqlPath) {
      writeFileSync(emitSqlPath, emitSql(unique, companyName), 'utf-8')
      console.log(`\n✅ SQL نوشته شد: ${emitSqlPath} (${unique.length} ردیف)`)
      console.log('   ⚠️ این فایل دادهٔ شخصی دارد — کامیت نکنید، بعد از اجرا پاکش کنید.')
      return
    }

    if (dryRun) {
      console.log('\n🔍 dry-run — چیزی در دیتابیس نوشته نشد.')
      return
    }

    let created = 0
    let updated = 0
    for (const r of unique) {
      const existing = await db.sponsorMember.findFirst({
        where: {
          sponsorCompanyId: company.id,
          OR: [
            ...(r.nationalId ? [{ nationalId: r.nationalId }] : []),
            ...(r.personnelNo ? [{ personnelNo: r.personnelNo }] : []),
          ],
        },
      })
      if (existing) {
        await db.sponsorMember.update({
          where: { id: existing.id },
          data: {
            fullName: r.fullName,
            group: r.group,
            nationalId: r.nationalId ?? existing.nationalId,
            personnelNo: r.personnelNo ?? existing.personnelNo,
            jobTitle: r.jobTitle,
            contractTitle: r.contractTitle,
            isActive: true,
            sourceBatch: r.sourceBatch,
          },
        })
        updated++
      } else {
        await db.sponsorMember.create({
          data: { ...r, organizationId: company.organizationId, sponsorCompanyId: company.id },
        })
        created++
      }
    }

    const total = await db.sponsorMember.count({ where: { sponsorCompanyId: company.id } })
    console.log(`\n✅ ساخته‌شده: ${created} | به‌روزشده: ${updated} | کل فهرست شرکت: ${total}`)
  } finally {
    await db.$disconnect()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
