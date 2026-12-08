import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { mizbanDb } from '@/lib/mizban-db'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  try {
    const deposit = await mizbanDb.deposit.update({
      where: { id },
      data: {
        status: 'RETURNED',
        returnedAt: new Date(),
        returnedById: session.user.id,
      },
      include: { items: true },
    })
    return NextResponse.json({ deposit })
  } catch (e) {
    console.error('Deposit return error:', e)
    return NextResponse.json({ error: 'failed to return deposit' }, { status: 500 })
  }
}
