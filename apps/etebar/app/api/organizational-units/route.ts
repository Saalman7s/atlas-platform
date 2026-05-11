import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.organizationId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const parentId = searchParams.get('parentId')

    const units = await db.organizationalUnit.findMany({
      where: {
        organizationId: session.user.organizationId,
        parentId: parentId || null,
        isActive: true,
      },
      orderBy: { code: 'asc' },
      select: {
        id: true,
        code: true,
        title: true,
        level: true,
        parentId: true,
        _count: {
          select: { children: true }
        }
      }
    })

    return NextResponse.json({ units })
  } catch (error) {
    console.error('Error fetching organizational units:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
