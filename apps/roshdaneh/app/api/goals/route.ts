import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const goal = await db.readingGoal.findUnique({ where: { userId: session.user.id } })
  return NextResponse.json({ goals: goal ? [goal] : [] })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  const goal = await db.readingGoal.upsert({
    where: { userId: session.user.id },
    create: { userId: session.user.id, daysPerMonth: Number(body.daysPerMonth ?? 10) },
    update: { daysPerMonth: Number(body.daysPerMonth ?? 10) },
  })
  return NextResponse.json({ goal }, { status: 201 })
}
