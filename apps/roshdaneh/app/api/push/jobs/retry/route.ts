import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/bonyad/lib/db'
import { db as roshdanehDb } from '@/lib/db'

export async function POST(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const actor = await roshdanehDb.user.findUnique({ where: { id: session.user.id }, select: { isSuperuser: true, role: true } })
  if (!actor || (!actor.isSuperuser && actor.role !== 'admin')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const { count } = await db.pushJob.updateMany({
      where: { status: 'failed' },
      data: { status: 'pending', attempts: 0, lastError: null, lockedAt: null, lockToken: null },
    })
    return NextResponse.json({ ok: true, retried: count })
  } catch (error) {
    console.error('[push] retry failed', error instanceof Error ? error.message : error)
    return NextResponse.json({ error: 'unavailable' }, { status: 503 })
  }
}
