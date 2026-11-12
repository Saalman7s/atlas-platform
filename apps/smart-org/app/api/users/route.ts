// app/api/users — list (GET) and create (POST) workspace memberships.
// Auth gate is proxy.ts — unauthenticated requests never reach here (401).
// currentUser() is checked as defence in depth and to get workspaceId/role.
// workspaceId in body/query is IGNORED — always sourced from the session.
import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { currentUser } from '@/lib/current-user'
import { db, WorkspaceRole } from '@/lib/db'

export const dynamic = 'force-dynamic'

const MANAGER_ROLES: WorkspaceRole[] = [WorkspaceRole.OWNER, WorkspaceRole.ADMIN]

function err(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status })
}

// GET /api/users — list memberships of the viewer's workspace
export async function GET(req: NextRequest) {
  const user = await currentUser()
  if (!user?.id) return err('احراز هویت نشدید', 401)
  if (!user.workspaceId) return err('محیط کاری مشخص نشده', 400)
  if (!user.role || !MANAGER_ROLES.includes(user.role)) {
    return err('فقط مالک یا ادمین محیط کاری دسترسی به این بخش دارند', 403)
  }

  const { searchParams } = new URL(req.url)
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1)
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') ?? '20', 10) || 20))
  const search = searchParams.get('search')?.trim() ?? ''

  const where = {
    workspaceId: user.workspaceId,
    ...(search
      ? {
          user: {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' as const } },
              { mobile: { contains: search } },
            ],
          },
        }
      : {}),
  }

  const [items, total] = await Promise.all([
    db.membership.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { joinedAt: 'asc' },
      select: {
        id: true,
        role: true,
        isActive: true,
        staffCode: true,
        jobTitle: true,
        joinedAt: true,
        pmManager: true,
        user: { select: { id: true, fullName: true, mobile: true } },
      },
    }),
    db.membership.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      items,
      total,
      viewerRole: user.role,
      viewerMembershipId: user.membershipId,
    },
  })
}

// POST /api/users — add a user to the workspace.
// If a User with that mobile already exists, add a Membership instead of failing.
export async function POST(req: NextRequest) {
  const viewer = await currentUser()
  if (!viewer?.id) return err('احراز هویت نشدید', 401)
  if (!viewer.workspaceId) return err('محیط کاری مشخص نشده', 400)
  if (!viewer.role || !MANAGER_ROLES.includes(viewer.role)) {
    return err('فقط مالک یا ادمین محیط کاری می‌توانند کاربر اضافه کنند', 403)
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return err('داده نامعتبر', 422)
  }

  const b = body as Record<string, unknown>
  const mobile = (b.mobile as string | undefined)?.trim() ?? ''
  const fullName = (b.fullName as string | undefined)?.trim() ?? ''
  const password = (b.password as string | undefined) ?? ''
  const role = b.role as WorkspaceRole | undefined
  const jobTitle = (b.jobTitle as string | undefined)?.trim() || null
  const staffCode = (b.staffCode as string | undefined)?.trim() || null

  if (!/^09[0-9]{9}$/.test(mobile)) return err('شماره موبایل معتبر نیست (مثال: ۰۹۱۲۱۲۳۴۵۶۷)', 422)
  if (fullName.length < 2) return err('نام و نام‌خانوادگی الزامی است', 422)
  if (password.length < 6) return err('رمز عبور باید حداقل ۶ کاراکتر باشد', 422)
  if (!role || !Object.values(WorkspaceRole).includes(role)) return err('نقش نامعتبر است', 422)

  // ADMIN guard: cannot assign OWNER role
  if (viewer.role === WorkspaceRole.ADMIN && role === WorkspaceRole.OWNER) {
    return err('ادمین نمی‌تواند نقش مالک را به کسی بدهد', 403)
  }

  // staffCode uniqueness check within workspace
  if (staffCode) {
    const existing = await db.membership.findFirst({
      where: { workspaceId: viewer.workspaceId, staffCode },
    })
    if (existing) return err('این کد پرسنلی قبلاً استفاده شده است', 409)
  }

  // Find or create the User record
  let dbUser = await db.user.findUnique({ where: { mobile } })

  if (!dbUser) {
    const hash = await bcrypt.hash(password, 10)
    dbUser = await db.user.create({
      data: { mobile, fullName, passwordHash: hash },
    })
  }

  // Check if already a member
  const existingMembership = await db.membership.findFirst({
    where: { workspaceId: viewer.workspaceId, userId: dbUser.id },
  })
  if (existingMembership) {
    return err('این کاربر قبلاً عضو این محیط کاری است', 409)
  }

  // If user already existed, still set the new password for this workspace addition
  if (dbUser) {
    const hash = await bcrypt.hash(password, 10)
    await db.user.update({ where: { id: dbUser.id }, data: { passwordHash: hash } })
  }

  const membership = await db.membership.create({
    data: {
      workspaceId: viewer.workspaceId,
      userId: dbUser.id,
      role,
      jobTitle,
      staffCode,
    },
    select: {
      id: true,
      role: true,
      isActive: true,
      staffCode: true,
      jobTitle: true,
      joinedAt: true,
      user: { select: { id: true, fullName: true, mobile: true } },
    },
  })

  return NextResponse.json({ success: true, data: membership }, { status: 201 })
}
