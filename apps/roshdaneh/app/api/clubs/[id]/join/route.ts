import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  try {
    const club = await db.club.findUnique({ where: { id } })
    if (!club) return NextResponse.json({ error: 'Club not found' }, { status: 404 })

    const existing = await db.clubMembership.findUnique({
      where: { userId_clubId: { userId: session.user.id, clubId: id } },
    })

    if (existing) {
      // Leave club
      await db.clubMembership.delete({
        where: { userId_clubId: { userId: session.user.id, clubId: id } },
      })
      return NextResponse.json({ status: null, action: 'left' })
    }

    // Join club
    const membership = await db.clubMembership.create({
      data: { userId: session.user.id, clubId: id, status: 'pending' },
    })
    return NextResponse.json({ status: membership.status, action: 'joined' })
  } catch {
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
