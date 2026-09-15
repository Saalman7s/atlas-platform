/**
 * اسکریپت یک‌باره: هم‌سان‌سازی دادهٔ فعلی production با فایل مرجع سهامداران
 * (SHAREHOLDER_REGISTER.md §۷). پیش‌فرض **dry-run** (فقط گزارش CSV، هیچ نوشتنی)؛ `--apply` برای
 * نوشتن؛ idempotent (اجرای دوباره صفر تغییر اضافه می‌کند)؛ یک تراکنش.
 *
 * ⚠️ فایل واقعی `docs/etebar/file-samples/اطلاعات سهامداران جهت سامانه اعتبار.xlsx` حاوی اطلاعات
 * شخصی است — این اسکریپت هیچ داده‌ای از آن را لاگ/کامیت نمی‌کند؛ فقط شمارنده و شمارهٔ ردیف.
 * `--apply` را فقط روی دیتابیس dev اجرا کنید، هرگز production بدون بک‌آپ (§۷/فاز R3).
 *
 * اجرا (از apps/etebar):
 *   npx tsx scripts/reconcile-shareholder-register.ts <path-to.xlsx> [--sheet="سهامداران"] --org=<organizationId> [--apply]
 */
import fs from 'node:fs'
import path from 'node:path'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/etebar-client'
import {
  detectShareholderColumns,
  findShareholderHeaderRow,
  parseShareholderRows,
  planReconciliation,
  type ExistingPersonnelForReconcile,
  type ExistingShareForReconcile,
} from '../lib/shares/reconcile'
import { readWorkbook } from '../lib/personnel/roster-import/read-workbook'
import { jalaliBirthDateToGregorian } from '../lib/identity/jalali-birth-date'

const DEFAULT_SHEET = 'سهامداران'

function parseArgs(argv: string[]) {
  const positional = argv.filter((a) => !a.startsWith('--'))
  const flags = new Map(
    argv
      .filter((a) => a.startsWith('--'))
      .map((a) => {
        const [key, ...rest] = a.slice(2).split('=')
        return [key, rest.join('=') || 'true']
      }),
  )
  return {
    filePath: positional[0],
    sheetName: flags.get('sheet') ?? DEFAULT_SHEET,
    organizationId: flags.get('org') ?? null,
    apply: flags.get('apply') === 'true',
  }
}

function toCsvRow(cells: (string | number | null)[]): string {
  return cells
    .map((c) => {
      const s = c == null ? '' : String(c)
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
    })
    .join(',')
}

async function main() {
  const { filePath, sheetName, organizationId, apply } = parseArgs(process.argv.slice(2))
  if (!filePath) {
    console.error('استفاده: npx tsx scripts/reconcile-shareholder-register.ts <file.xlsx> --org=<organizationId> [--sheet="سهامداران"] [--apply]')
    process.exitCode = 1
    return
  }
  if (!organizationId) {
    console.error('--org=<organizationId> الزامی است')
    process.exitCode = 1
    return
  }

  const adapter = new PrismaPg({ connectionString: process.env.ETEBAR_DATABASE_URL })
  const db = new PrismaClient({ adapter })

  try {
    console.log(`🔎 خواندن ${path.basename(filePath)} — برگهٔ «${sheetName}»`)
    const buffer = fs.readFileSync(filePath)
    const sheets = await readWorkbook(buffer)
    const sheet = sheets.find((s) => s.name.trim() === sheetName.trim())
    if (!sheet) {
      console.error(`برگهٔ «${sheetName}» یافت نشد. برگه‌های موجود: ${sheets.map((s) => s.name).join('، ')}`)
      process.exitCode = 1
      return
    }

    const headerRowIndex = findShareholderHeaderRow(sheet.rows)
    const mapping = detectShareholderColumns(sheet.rows, headerRowIndex)
    const rows = parseShareholderRows(sheet.rows, headerRowIndex, mapping)
    console.log(`📄 ${rows.length} ردیف داده خوانده شد (سرستون ردیف ${headerRowIndex + 1})`)

    const [personnelRows, shareRows] = await Promise.all([
      db.personnel.findMany({
        where: { organizationId, deletedAt: null },
        select: {
          id: true, nationalCode: true, membershipNumber: true, mobile: true, birthDate: true, fatherName: true,
          idBookletNumber: true, identityVerifiedAt: true, idIssuePlace: true, workPlace: true, userId: true,
        },
      }),
      db.share.findMany({ where: { organizationId }, select: { personnelId: true, membershipNumber: true, quantity: true, workPlace: true, initialQuantity: true } }),
    ])
    const personnelById = new Map(personnelRows.map((p) => [p.id, p]))
    const shareByPersonnelId = new Map(shareRows.map((s) => [s.personnelId, s]))

    const plan = planReconciliation(
      rows,
      personnelRows as ExistingPersonnelForReconcile[],
      shareRows as ExistingShareForReconcile[],
    )

    const errorCount = plan.report.filter((r) => r.severity === 'error').length
    const warningCount = plan.report.filter((r) => r.severity === 'warning').length
    console.log(`📊 ${plan.items.length} ردیف قابل اعمال — ${errorCount} خطا، ${warningCount} هشدار`)
    console.log(`🔢 بیشینهٔ شمارهٔ عضویت در فایل: ${plan.maxMembershipNumber}`)

    const reportPath = path.join(path.dirname(filePath), `reconcile-report-${Date.now()}.csv`)
    const csvLines = [toCsvRow(['row', 'kind', 'severity', 'membershipNumber', 'detail'])]
    for (const entry of plan.report) {
      // بدون کد ملی/نام در گزارش — فقط شمارهٔ ردیف و نوع مشکل (حریم خصوصی، سند §۷)
      csvLines.push(toCsvRow([entry.row, entry.kind, entry.severity, entry.membershipNumber, entry.detail ?? '']))
    }
    fs.writeFileSync(reportPath, csvLines.join('\n'), 'utf-8')
    console.log(`📝 گزارش نوشته شد: ${reportPath}`)

    if (!apply) {
      console.log('✅ dry-run تمام شد — چیزی نوشته نشد. برای اعمال، --apply بدهید.')
      return
    }

    console.log('✍️  در حال اعمال تغییرات...')
    let sharesCreated = 0
    let sharesUpdated = 0
    let personnelUpdated = 0
    let conflicts = 0
    let mobileSkipped = 0

    // موبایل در Personnel یکتا (organizationId, mobile) و در User.phone یکتاست — بدون این چک، یک برخورد
    // کل تراکنش را با P2002 می‌خواباند. شماره‌های گرفته‌شده در همین اجرا هم ثبت می‌شوند.
    const [takenPersonnelMobiles, takenUserPhones] = await Promise.all([
      db.personnel.findMany({ where: { organizationId, mobile: { not: null }, deletedAt: null }, select: { id: true, mobile: true } }),
      db.user.findMany({ where: { phone: { not: null } }, select: { phone: true } }),
    ])
    const mobileOwner = new Map(takenPersonnelMobiles.map((p) => [p.mobile as string, p.id]))
    const userPhones = new Set(takenUserPhones.map((u) => u.phone as string))

    await db.$transaction(async (tx) => {
      // شمارهٔ عضویت → صاحب فعلی (برای رد ردیفی که می‌خواهد شماره‌ای متعلق به پرسنل دیگر را بگیرد —
      // بدون این چک، تراکنش با خطای خام P2002 روی قید یکتای (organizationId, membershipNumber) کرش می‌کند)
      const membershipOwner = new Map(
        shareRows.filter((s) => s.membershipNumber != null).map((s) => [s.membershipNumber as number, s.personnelId]),
      )

      for (const item of plan.items) {
        const existingShare = shareByPersonnelId.get(item.personnelId)

        if (existingShare?.membershipNumber != null && existingShare.membershipNumber !== item.membershipNumber) {
          console.warn(`  ⚠️  ردیف ${item.row.rowNumber}: Share این پرسنل قبلاً شمارهٔ عضویت دیگری دارد — رد شد`)
          conflicts++
          continue
        }

        const currentOwner = membershipOwner.get(item.membershipNumber)
        if (currentOwner && currentOwner !== item.personnelId) {
          console.warn(`  ⚠️  ردیف ${item.row.rowNumber}: شمارهٔ عضویت ${item.membershipNumber} قبلاً به پرسنل دیگری اختصاص دارد — رد شد`)
          conflicts++
          continue
        }

        if (existingShare) {
          const initialQuantityChanged = Number(existingShare.initialQuantity ?? NaN) !== item.initialQuantity
          const workPlaceChanged = (existingShare.workPlace ?? null) !== (item.workPlace ?? null)
          if (existingShare.membershipNumber !== item.membershipNumber || initialQuantityChanged || workPlaceChanged) {
            await tx.share.update({
              where: { personnelId: item.personnelId },
              data: { membershipNumber: item.membershipNumber, initialQuantity: item.initialQuantity, workPlace: item.workPlace },
            })
            sharesUpdated++
          }
        } else {
          // سهامدار فایل که در DB سهم ندارد — موجودی بدون ردیف تاریخچه ساخته نشود (تراکنش‌ها و
          // جمع سهام با SharePurchase هم‌خوان بماند؛ الگوی setShareQuantity در lib/utils/shares.ts)
          const quantity = Math.round(item.row.totalQuantity ?? item.initialQuantity)
          const created = await tx.share.create({
            data: {
              organizationId,
              personnelId: item.personnelId,
              quantity,
              membershipNumber: item.membershipNumber,
              initialQuantity: item.initialQuantity,
              workPlace: item.workPlace,
            },
          })
          if (quantity > 0) {
            await tx.sharePurchase.create({
              data: { shareId: created.id, quantity, unitPrice: 0, totalAmount: 0, status: 'PAID', paymentMethod: 'MANUAL_ADMIN', paidAt: new Date() },
            })
          }
          console.warn(`  ⚠️  ردیف ${item.row.rowNumber}: سهم در دیتابیس نبود — با ${quantity} سهم (تراکنش MANUAL_ADMIN) ساخته شد`)
          sharesCreated++
        }

        const currentPersonnel = personnelById.get(item.personnelId)
        const personnelData: Record<string, unknown> = {}
        if (item.idIssuePlace && item.idIssuePlace !== currentPersonnel?.idIssuePlace) personnelData.idIssuePlace = item.idIssuePlace
        if (item.workPlace && item.workPlace !== currentPersonnel?.workPlace) personnelData.workPlace = item.workPlace
        if (item.personnelUpdate.idBookletNumber) personnelData.idBookletNumber = item.personnelUpdate.idBookletNumber
        if (item.personnelUpdate.fatherName) personnelData.fatherName = item.personnelUpdate.fatherName
        if (item.personnelUpdate.mobile) {
          const mobile = item.personnelUpdate.mobile
          const owner = mobileOwner.get(mobile)
          if ((owner && owner !== item.personnelId) || userPhones.has(mobile) || currentPersonnel?.userId) {
            console.warn(`  ⚠️  ردیف ${item.row.rowNumber}: موبایل فایل نوشته نشد (متعلق به رکورد/حساب دیگری است یا این پرسنل حساب کاربری دارد)`)
            mobileSkipped++
          } else {
            personnelData.mobile = mobile
            mobileOwner.set(mobile, item.personnelId)
          }
        }
        if (item.personnelUpdate.birthDate) personnelData.birthDate = jalaliBirthDateToGregorian(item.personnelUpdate.birthDate)

        if (Object.keys(personnelData).length > 0) {
          await tx.personnel.update({ where: { id: item.personnelId }, data: personnelData })
          personnelUpdated++
        }
      }
    }, { timeout: 5 * 60 * 1000, maxWait: 30 * 1000 }) // پیش‌فرض ۵ ثانیهٔ Prisma برای ۳۵۲ ردیف کافی نیست

    console.log(`✅ اعمال شد — Share جدید: ${sharesCreated}، Share به‌روزشده: ${sharesUpdated}، Personnel به‌روزشده: ${personnelUpdated}، تداخل شمارهٔ عضویت: ${conflicts}، موبایل نوشته‌نشده: ${mobileSkipped}`)

    const maxRow = await db.share.aggregate({ where: { organizationId }, _max: { membershipNumber: true } })
    console.log(`🔢 بیشینهٔ شمارهٔ عضویت دیتابیس بعد از اجرا: ${maxRow._max.membershipNumber ?? 0}`)
  } finally {
    await db.$disconnect()
  }
}

main().catch((err) => {
  console.error('❌ خطا:', err)
  process.exitCode = 1
})
