import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { z } from 'zod'
import { readingCalendar } from '@/lib/reading-calendar'
import { db } from '@/lib/db'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userId = session.user.id
  const { today, start } = readingCalendar()
  const [goal, recordedDays] = await Promise.all([
    db.readingGoal.findUnique({ where: { userId } }),
    db.readingDay.count({ where: { userId, day: { gte: start, lte: today } } }),
  ])
  return NextResponse.json({ goals: goal ? [goal] : [], recordedDays }, { headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const parsed = z.object({ daysPerMonth: z.number().int().min(1).max(31) }).safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'تعداد روزها باید عدد صحیحی از ۱ تا ۳۱ باشد.' }, { status: 422 })
  const { daysPerMonth } = parsed.data
  const goal = await db.readingGoal.upsert({
    where: { userId: session.user.id },
    create: { userId: session.user.id, daysPerMonth },
    update: { daysPerMonth },
  })
  return NextResponse.json({ goal }, { status: 201 })
}
