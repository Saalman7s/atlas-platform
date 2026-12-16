import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { membershipKind, gender, orgUnit, gradeLevel, arkanDepartment, arkanRole, teachingGrades, positionTitle, intro, joinReason, eitaaId, nationalCode, isForeignNational, foreignNationalCode, nationalityCountry, clubs, children, documentPath } = body
    if (!nationalCode || (typeof nationalCode === 'string' && !nationalCode.trim())) {
      return NextResponse.json({ error: 'کد ملی الزامی است.' }, { status: 422 })
    }
    if (!joinReason || (typeof joinReason === 'string' && !joinReason.trim())) {
      return NextResponse.json({ error: 'دلیل عضویت الزامی است.' }, { status: 422 })
    }

    const user = await db.user.update({
      where: { id: session.user.id },
      data: {
        requestedRole: 'level2',
        approvalStatus: 'pending',
        profileData: {
          membershipKind: membershipKind ?? 'personal',
          gender: gender ?? null,
          orgUnit: orgUnit ?? null,
          gradeLevel: gradeLevel ?? null,
          arkanDepartment: arkanDepartment ?? null,
          arkanRole: arkanRole ?? null,
          teachingGrades: teachingGrades ?? [],
          nationalCode: nationalCode ?? null,
          positionTitle: positionTitle ?? null,
          intro: intro ?? null,
          joinReason: joinReason ?? null,
          eitaaId: eitaaId ?? null,
          isForeignNational: isForeignNational ?? false,
          foreignNationalCode: foreignNationalCode ?? null,
          nationalityCountry: nationalityCountry ?? null,
          clubs: clubs ?? [],
          children: children ?? [],
          documentPath: documentPath ?? null,
          submittedAt: new Date().toISOString(),
        },
      },
    })

    return NextResponse.json({ ok: true, userId: user.id })
  } catch (e) {
    console.error('Level2 register error:', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const user = await db.user.findUnique({ where: { id: session.user.id } })
    return NextResponse.json({
      approvalStatus: user?.approvalStatus ?? 'pending',
      profileData: user?.profileData ?? {},
    })
  } catch (e) {
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
