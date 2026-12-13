import { NextRequest, NextResponse } from 'next/server'
import { governanceResponse } from '@/lib/governance/errors'
import { Role } from '@/bonyad/lib/hosting/db'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { updateUserStatusSchema, updateUserSchema, updateUserNameSchema, updateUserPasswordSchema } from '@/bonyad/lib/hosting/validations/user'
import { setUserActive, updateUserAccess, updateUserName, updateUserPassword, deleteUser, assertCanManageUser, ManageUserForbiddenError } from '@/bonyad/lib/hosting/services/user-service'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  if (id === user.id) {
    return NextResponse.json({ success: false, error: 'نمی‌توانید حساب خودتان را ویرایش کنید' }, { status: 400 })
  }

  try {
    await assertCanManageUser(tenantId, user.id, id)

    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') return NextResponse.json({ success: false, error: 'درخواست نامعتبر است.' }, { status: 422 })

    if ('active' in body) {
      const parsed = updateUserStatusSchema.safeParse(body)
      if (!parsed.success) {
        return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
      }
      const updated = await setUserActive(tenantId, id, parsed.data.active, user.id, body.reauthPassword)
      return NextResponse.json({ success: true, data: updated })
    }

    if ('fullName' in body) {
      const parsed = updateUserNameSchema.safeParse(body)
      if (!parsed.success) {
        return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
      }
      const updated = await updateUserName(tenantId, id, parsed.data.fullName, user.id, body.reauthPassword)
      return NextResponse.json({ success: true, data: updated })
    }

    if ('password' in body) {
      const parsed = updateUserPasswordSchema.safeParse(body)
      if (!parsed.success) {
        return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
      }
      const updated = await updateUserPassword(tenantId, id, parsed.data.password)
      return NextResponse.json({ success: true, data: updated })
    }

    const parsed = updateUserSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
    }
    const updated = await updateUserAccess(tenantId, id, parsed.data, user.id, body.reauthPassword)
    return NextResponse.json({ success: true, data: updated })
  } catch (e) {
    const denied = governanceResponse(e)
    if (denied) return denied
    if (e instanceof ManageUserForbiddenError) {
      return NextResponse.json({ success: false, error: e.message }, { status: 403 })
    }
    return NextResponse.json({ success: false, error: 'کاربر یافت نشد' }, { status: 404 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  if (id === user.id) {
    return NextResponse.json({ success: false, error: 'نمی‌توانید حساب خودتان را حذف کنید' }, { status: 400 })
  }

  try {
    await assertCanManageUser(tenantId, user.id, id)
    const body = await req.json().catch(() => null)
    await deleteUser(tenantId, id, user.id, body?.reauthPassword)
    return NextResponse.json({ success: true })
  } catch (e) {
    const denied = governanceResponse(e)
    if (denied) return denied
    if (e instanceof ManageUserForbiddenError) {
      return NextResponse.json({ success: false, error: e.message }, { status: 403 })
    }
    return NextResponse.json({ success: false, error: 'کاربر یافت نشد' }, { status: 404 })
  }
}
