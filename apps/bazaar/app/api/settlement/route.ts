// گزارش تسویه با شرکت پشتیبان (فاز ۳ بند ب-۶): «باید بشود دید شرکت در مجموع چقدر بدهکار
// است» — تفکیک به کد ملی/پرسنلی و فاکتور، فیلتر نمایشگاه/بازهٔ تاریخ، فقط فاکتورهای CONFIRMED.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const sp = req.nextUrl.searchParams
  const sponsorCompanyId = sp.get('sponsorCompanyId')
  const exhibitionId = sp.get('exhibitionId')
  const from = sp.get('from')
  const to = sp.get('to')

  const confirmedAtFilter: Record<string, Date> = {}
  if (from) {
    const d = new Date(from)
    if (!Number.isNaN(d.getTime())) confirmedAtFilter.gte = d
  }
  if (to) {
    const d = new Date(to)
    if (!Number.isNaN(d.getTime())) confirmedAtFilter.lte = d
  }

  const invoices = await db.invoice.findMany({
    where: {
      organizationId,
      status: 'CONFIRMED',
      beneficiaryId: { not: null },
      sponsorAmount: { gt: 0 },
      ...(exhibitionId ? { exhibitionId } : {}),
      ...(Object.keys(confirmedAtFilter).length ? { confirmedAt: confirmedAtFilter } : {}),
      ...(sponsorCompanyId ? { beneficiary: { sponsorCompanyId } } : {}),
    },
    include: {
      beneficiary: { include: { sponsorCompany: { select: { id: true, name: true } } } },
      exhibition: { select: { id: true, title: true } },
    },
    orderBy: { confirmedAt: 'desc' },
  })

  type PersonGroup = {
    nationalId: string
    fullName: string | null
    sponsorCompanyName: string
    invoiceCount: number
    totalSponsorAmount: number
    invoices: Array<{ id: string; number: string; total: number; sponsorAmount: number; confirmedAt: string | null; exhibitionTitle: string | null }>
  }

  const byPerson = new Map<string, PersonGroup>()
  let totalSponsorAmount = 0

  for (const invoice of invoices) {
    if (!invoice.beneficiary) continue
    totalSponsorAmount += invoice.sponsorAmount
    const key = invoice.beneficiary.id
    let group = byPerson.get(key)
    if (!group) {
      group = {
        nationalId: invoice.beneficiary.nationalId,
        fullName: invoice.beneficiary.fullName,
        sponsorCompanyName: invoice.beneficiary.sponsorCompany.name,
        invoiceCount: 0,
        totalSponsorAmount: 0,
        invoices: [],
      }
      byPerson.set(key, group)
    }
    group.invoiceCount += 1
    group.totalSponsorAmount += invoice.sponsorAmount
    group.invoices.push({
      id: invoice.id,
      number: invoice.number,
      total: invoice.total,
      sponsorAmount: invoice.sponsorAmount,
      confirmedAt: invoice.confirmedAt ? invoice.confirmedAt.toISOString() : null,
      exhibitionTitle: invoice.exhibition?.title ?? null,
    })
  }

  return NextResponse.json({
    success: true,
    data: {
      totalSponsorAmount,
      invoiceCount: invoices.length,
      people: Array.from(byPerson.values()).sort((a, b) => b.totalSponsorAmount - a.totalSponsorAmount),
    },
  })
}
