import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSession } from '@/lib/api-helpers'
import { SUPER_ADMIN_ONLY_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 401 })
  if (!SUPER_ADMIN_ONLY_ROLES.includes(user.role as AtlasRole)) return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 })
  const { id } = await params
  const body = await req.json()
  const org = await db.organization.update({
    where: { id },
    data: { name: body.name, code: body.code, type: body.type, registrationNo: body.registrationNo || null, nationalId: body.nationalId || null, address: body.address || null, phone: body.phone || null, ceoName: body.ceoName || null },
  })
  return NextResponse.json(org)
}
