import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'
import { getSocialAdministrator } from '@/lib/governance/social-admin'
import { governanceResponse } from '@/lib/governance/errors'

const headers = { 'Cache-Control': 'private, no-store' }

export async function GET(request: Request) {
  try {
    if (!(await getSocialAdministrator())?.canAuditPush) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403, headers })
    const period = Number(new URL(request.url).searchParams.get('days') ?? 7)
    if (!Number.isInteger(period) || period < 1 || period > 90) {
      return NextResponse.json({ error: 'بازهٔ گزارش معتبر نیست.' }, { status: 422, headers })
    }
    const since = new Date(Date.now() - period * 86400000)

    const groups = await db.pushJob.groupBy({ by: ['status'], where: { createdAt: { gte: since } }, _count: { _all: true } })
    const report: Record<string, number> = { pending: 0, processing: 0, sent: 0, failed: 0 }
    for (const group of groups) report[group.status] = group._count._all
    const total = Object.values(report).reduce((a, b) => a + b, 0)
    return NextResponse.json({ days: period, total, ...report }, { headers })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'گزارش موقتاً در دسترس نیست.' }, { status: 503, headers })
  }
}
