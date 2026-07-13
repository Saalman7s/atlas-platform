import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'

const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

/**
 * GET /api/auth/personnel-link
 * برای سوییچر «پنل مدیریت / پنل شخصی» در هدر: آیا شماره موبایل خودِ این
 * مدیر با یک رکورد Personnel مطابقت داره؟ اگر آره، یعنی خودش هم پرسنل
 * سازمانه و می‌تونه پنل شخصی‌اش رو هم ببینه.
 */
export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const actualRole = (user as { actualRole?: string }).actualRole ?? user.role
  if (!ADMIN_ROLES.includes(actualRole) || !user.phone) {
    return NextResponse.json({ success: true, hasPersonnelLink: false })
  }

  const personnel = await db.personnel.findFirst({
    where: { mobile: user.phone, deletedAt: null },
    select: { id: true, firstName: true, lastName: true },
  })

  return NextResponse.json({
    success: true,
    hasPersonnelLink: !!personnel,
    personnelName: personnel ? `${personnel.firstName} ${personnel.lastName}` : null,
  })
}
