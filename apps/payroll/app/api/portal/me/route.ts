import { NextRequest, NextResponse } from 'next/server'
import { db as prisma } from '@/lib/db'
import { getPersonnelSession } from '@/lib/auth-personnel'

export async function GET(req: NextRequest) {
  const session = await getPersonnelSession(req)
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const personnel = await prisma.payrollPersonnel.findUnique({
      where: { id: session.personnelId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        nationalCode: true,
        personnelCode: true,
        mobile: true,
      },
    })

    if (!personnel) {
      return NextResponse.json({ error: 'Personnel not found' }, { status: 404 })
    }

    return NextResponse.json({ data: personnel })
  } catch (error) {
    console.error('Error fetching personnel info:', error)
    return NextResponse.json({ error: 'Failed to fetch' }, { status: 500 })
  }
}
