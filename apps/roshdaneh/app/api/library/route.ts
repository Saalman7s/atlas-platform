import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')

  const where: Record<string, unknown> = { userId: session.user.id }
  if (status) where.status = status

  try {
    const entries = await db.shelfEntry.findMany({
      where,
      include: { book: true },
      orderBy: { updatedAt: 'desc' },
    })
    return NextResponse.json({ entries })
  } catch (e) {
    console.error('library GET error', e)
    return NextResponse.json({ error: 'خطا در بارگذاری کتابخانه' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { bookId, status, pagesRead } = body

  if (!bookId || !status) {
    return NextResponse.json({ error: 'bookId and status are required' }, { status: 400 })
  }

  try {
    const entry = await db.shelfEntry.upsert({
      where: { userId_bookId: { userId: session.user.id, bookId } },
      create: {
        userId: session.user.id,
        bookId,
        status,
        pagesRead: pagesRead ?? 0,
      },
      update: {
        status,
        pagesRead: pagesRead ?? undefined,
      },
      include: { book: true },
    })
    return NextResponse.json({ entry }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'unavailable' }, { status: 503 })
  }
}
