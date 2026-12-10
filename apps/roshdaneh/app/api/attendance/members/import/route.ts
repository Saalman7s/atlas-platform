import { getClubScope, canManageClub } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })

  const body = await request.json().catch(() => null)
  const clubId = body?.clubId
  const csv = (body?.csv ?? '').toString()
  if (!clubId || !csv.trim()) return NextResponse.json({ error: 'باشگاه و فایل CSV لازم است.' }, { status: 422 })

  const club = await db.growthClub.findFirst({ where: { id: clubId, organizationId: scope.organizationId }, select: { id: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه پیدا نشد.' }, { status: 404 })
  if (!await canManageClub(scope.userId, scope.organizationId, club.id, scope.role)) {
    return NextResponse.json({ error: 'فقط مدیر یا مالک باشگاه می‌تواند اعضا را وارد کند.' }, { status: 403 })
  }

  const lines = csv.trim().split(/\r?\n/).filter(Boolean)
  let imported = 0
  let skipped = 0
  const errors: string[] = []
  for (const line of lines) {
    const parts = line.split(',').map((p: string) => p.trim())
    const name = parts[0]
    const email = parts[1] || null
    const phone = parts[2] || null
    if (!name) { errors.push(`سطر نامعتبر: ${line}`); continue }
    try {
      let user = email ? await db.user.findUnique({ where: { email } }) : (phone ? await db.user.findFirst({ where: { phone } }) : null)
      if (!user) {
        user = await db.user.create({
          data: { name, email: email ?? undefined, phone: phone ?? undefined, password: '!', role: 'PERSONNEL', organizationId: scope.organizationId, isActive: true },
        })
      }
      const existing = await db.growthClubMember.findUnique({ where: { clubId_userId: { clubId, userId: user.id } } })
      if (existing) { skipped += 1; continue }
      await db.growthClubMember.create({ data: { clubId, userId: user.id, role: 'MEMBER', status: 'ACTIVE' } })
      imported += 1
    } catch (e) {
      errors.push(`${name}: ${e instanceof Error ? e.message : 'خطا'}`)
    }
  }
  return NextResponse.json({ ok: true, imported, skipped, errors })
}
