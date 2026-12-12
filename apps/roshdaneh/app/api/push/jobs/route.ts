import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/bonyad/lib/db'
import { db as roshdanehDb } from '@/lib/db'

function hostOf(endpoint: string): string {
  try { return new URL(endpoint).hostname } catch { return 'invalid' }
}

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const actor = await roshdanehDb.user.findUnique({ where: { id: session.user.id }, select: { isSuperuser: true, role: true } })
  if (!actor || (!actor.isSuperuser && actor.role !== 'admin')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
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
    })
  } catch (error) {
    console.error('[push] jobs fetch failed', error instanceof Error ? error.message : error)
    return NextResponse.json({ error: 'unavailable' }, { status: 503 })
  }
}
