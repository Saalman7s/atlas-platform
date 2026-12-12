import { getServerSession } from 'next-auth'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })
  const jobs = await db.pushJob.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: { id: true, title: true, status: true, attempts: true, lastError: true, createdAt: true, updatedAt: true },
  })
  return NextResponse.json({ jobs })
}
