import { NextResponse } from 'next/server'
import { db } from '@/bonyad/lib/db'
import { getSocialAdministrator } from '@/lib/governance/social-admin'
import { governanceResponse } from '@/lib/governance/errors'

const headers = { 'Cache-Control': 'private, no-store' }

function hostOf(endpoint: string): string {
  try { return new URL(endpoint).hostname } catch { return 'invalid' }
}

export async function GET() {
  try {
    if (!(await getSocialAdministrator())?.canAuditPush) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403, headers })
    const [counts, recent] = await Promise.all([
      db.pushJob.groupBy({ by: ['status'], _count: { _all: true } }),
      db.pushJob.findMany({
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: { id: true, status: true, attempts: true, lastError: true, endpoint: true, createdAt: true, userId: true },
      }),
    ])

    const summary = counts.reduce<Record<string, number>>((acc, row) => {
      acc[row.status] = row._count._all
      return acc
    }, {})

    return NextResponse.json({
      summary,
      recent: recent.map((j) => ({
        id: j.id,
        status: j.status,
        attempts: j.attempts,
        lastError: j.lastError,
        host: hostOf(j.endpoint),
        createdAt: j.createdAt,
        userId: j.userId,
      })),
    }, { headers })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'unavailable' }, { status: 503, headers })
  }
}
