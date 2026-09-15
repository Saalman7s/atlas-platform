import { NextResponse } from 'next/server'
import * as XLSX from 'xlsx'
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'
import {
  buildAwaitingApprovalRows,
  buildCooperativeExport,
  type CooperativeExportEntry,
} from '@/lib/shares/cooperative-export'

const EXPORT_ROLES: AtlasRole[] = [...IDENTITY_ADMIN_ROLES]

/**
 * GET /api/shares/export/cooperative-chamber — خروجی اکسل سه‌برگه برای اتاق تعاون
 * (SHAREHOLDER_REGISTER.md §۸): «سهامداران» (فقط VERIFIED با نام ثبت احوال)، «نیازمند اصلاح»،
 * «در انتظار تأیید» (فقط اطلاع).
 */
export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!EXPORT_ROLES.includes(user.role as AtlasRole)) return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)

  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('لطفاً ابتدا سازمان فعال را انتخاب کنید', 400)

  const shares = await db.share.findMany({ where: { organizationId, membershipNumber: { not: null } } })
  const personnelList = await db.personnel.findMany({ where: { id: { in: shares.map((s) => s.personnelId) }, deletedAt: null } })
  const personnelById = new Map(personnelList.map((p) => [p.id, p]))

  // آخرین نتیجهٔ هر نوع چک — برای علت دقیق «نیازمند اصلاح» (getIdentityProblems) به‌جای پیام عمومی
  const lastChecks = await db.identityCheck.findMany({
    where: { personnelId: { in: personnelList.map((p) => p.id) } },
    orderBy: { createdAt: 'desc' },
    select: { personnelId: true, type: true, outcome: true },
    distinct: ['personnelId', 'type'],
  })
  const lastIdentityOutcomeByPersonnel = new Map(
    lastChecks.filter((c) => c.type === 'NATIONAL_IDENTITY').map((c) => [c.personnelId, c.outcome]),
  )
  const lastMobileOutcomeByPersonnel = new Map(
    lastChecks.filter((c) => c.type === 'MOBILE_OWNERSHIP').map((c) => [c.personnelId, c.outcome]),
  )

  const entries: CooperativeExportEntry[] = []
  for (const share of shares) {
    const personnel = personnelById.get(share.personnelId)
    if (!personnel || share.membershipNumber == null) continue
    entries.push({
      personnel: {
        ...personnel,
        lastIdentityOutcome: lastIdentityOutcomeByPersonnel.get(personnel.id),
        lastMobileOutcome: lastMobileOutcomeByPersonnel.get(personnel.id),
      },
      share: {
        personnelId: share.personnelId,
        membershipNumber: share.membershipNumber,
        initialQuantity: Number(share.initialQuantity ?? share.quantity),
        quantity: share.quantity,
        workPlace: share.workPlace,
      },
    })
  }

  const { verified, needsCorrection } = buildCooperativeExport(entries)

  const awaitingPurchases = await db.sharePurchase.findMany({
    where: { status: 'AWAITING_APPROVAL', share: { organizationId }, quantity: { gt: 0 } },
    include: { share: true },
    orderBy: { createdAt: 'asc' },
  })
  const awaitingPersonnelIds = awaitingPurchases.map((p) => p.share.personnelId)
  const awaitingPersonnel = await db.personnel.findMany({ where: { id: { in: awaitingPersonnelIds } } })
  const awaitingPersonnelById = new Map(awaitingPersonnel.map((p) => [p.id, p]))

  const awaitingRows = buildAwaitingApprovalRows(
    awaitingPurchases
      .map((purchase) => {
        const personnel = awaitingPersonnelById.get(purchase.share.personnelId)
        if (!personnel) return null
        return { personnel, purchase: { quantity: purchase.quantity, totalAmount: Number(purchase.totalAmount), createdAt: purchase.createdAt } }
      })
      .filter((e): e is NonNullable<typeof e> => e != null),
  )

  const SHEET1_HEADERS = [
    'ردیف', 'شماره مسلسل', 'شماره عضویت', 'نام', 'نام خانوادگی', 'کد ملی', 'محل صدور', 'نام پدر',
    'ش ش', 'ت ت', 'ارزش مبلغ اسمی هر سهم(ریال)', 'تعداد سهام اولیه', 'تعداد سهام به همراه سود',
    'محل خدمت', 'تلفن همراه', 'نام (ثبت احوال)', 'نام خانوادگی (ثبت احوال)', 'نام پدر (ثبت احوال)', 'تاریخ احراز',
  ] as const

  function toSheet1Row(r: (typeof verified)[number]) {
    return {
      [SHEET1_HEADERS[0]]: r.row,
      [SHEET1_HEADERS[1]]: r.serialNumber,
      [SHEET1_HEADERS[2]]: r.membershipNumber,
      [SHEET1_HEADERS[3]]: r.firstName,
      [SHEET1_HEADERS[4]]: r.lastName,
      [SHEET1_HEADERS[5]]: r.nationalCode,
      [SHEET1_HEADERS[6]]: r.idIssuePlace,
      [SHEET1_HEADERS[7]]: r.fatherName,
      [SHEET1_HEADERS[8]]: r.idBookletNumber,
      [SHEET1_HEADERS[9]]: r.birthDate,
      [SHEET1_HEADERS[10]]: r.unitPrice,
      [SHEET1_HEADERS[11]]: r.initialQuantity,
      [SHEET1_HEADERS[12]]: r.quantity,
      [SHEET1_HEADERS[13]]: r.workPlace,
      [SHEET1_HEADERS[14]]: r.mobile,
      [SHEET1_HEADERS[15]]: r.registryFirstName,
      [SHEET1_HEADERS[16]]: r.registryLastName,
      [SHEET1_HEADERS[17]]: r.registryFatherName,
      [SHEET1_HEADERS[18]]: r.verifiedAt,
    }
  }

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(verified.map(toSheet1Row)), 'سهامداران')
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(needsCorrection.map((r) => ({ ...toSheet1Row(r), علت: r.reason }))),
    'نیازمند اصلاح',
  )
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      awaitingRows.map((r) => ({
        ردیف: r.row,
        نام: r.firstName,
        'نام خانوادگی': r.lastName,
        'کد ملی': r.nationalCode,
        'تلفن همراه': r.mobile,
        'تعداد سهم': r.quantity,
        'مبلغ (ریال)': r.amountRial,
        'تاریخ پرداخت': r.createdAt,
      })),
    ),
    'در انتظار تأیید',
  )

  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
  const filename = `cooperative-chamber-export-${new Date().toISOString().slice(0, 10)}.xlsx`

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
