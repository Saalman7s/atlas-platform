import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { getTenantName } from '@/lib/organization/tenant-name'

/** نام سازمان جاری برای متن‌های رو به کاربر (کارت‌های سهام، بنر احراز هویت) */
export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'غیرمجاز' }, { status: 401 })
  }

  const name = await getTenantName(session.user.organizationId)
  return NextResponse.json({ success: true, data: { name } })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'غیرمجاز' }, { status: 401 })
  }

  if (session.user.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'فقط SUPER_ADMIN می‌تواند سازمان را تغییر دهد' }, { status: 403 })
  }

  const { organizationId } = await req.json()
  if (!organizationId) {
    return NextResponse.json({ error: 'organizationId الزامی است' }, { status: 400 })
  }

  const org = await db.organization.findUnique({ where: { id: organizationId } })
  if (!org) {
    return NextResponse.json({ error: 'سازمان یافت نشد' }, { status: 404 })
  }

  await db.user.update({
    where: { id: session.user.id },
    data: { organizationId },
  })

  return NextResponse.json({ success: true })
}
