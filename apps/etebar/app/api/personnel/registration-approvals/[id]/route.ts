import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'
import { getTenantName } from '@/lib/organization/tenant-name'
import { sendRegistrationRejectedSMS, sendRegistrationApprovedSMS } from '@/lib/registration/approval-sms'

const patchSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT']),
  note: z.string().optional(),
})

/**
 * PATCH /api/personnel/registration-approvals/[id]
 * تأیید یا رد ثبت‌نام خارج از فهرست پرسنل.
 *
 * قواعد وضعیت (PACK.md پاسخ سعید سؤال ۱):
 *  - APPROVE: مجاز از PENDING یا REJECTED (REJECTED ⇒ APPROVED مجاز است)
 *  - REJECT: مجاز فقط از PENDING (نمی‌توان رکورد APPROVED را رد کرد؛ رد مجدد REJECTED هم 409)
 *  - APPROVED + APPROVE ⇒ 409
 *
 * پس از هر action دو پیامک آتش‌و‌فراموش ارسال می‌شود:
 *  - REJECT: ETEBAR_SMS_REGISTRATION_REJECTED_TEMPLATE_ID (خالی → فقط لاگ)
 *  - APPROVE: ETEBAR_SMS_REGISTRATION_APPROVED_TEMPLATE_ID (خالی → فقط لاگ)
 *
 * registration-v2 کارت ۰۷.
 */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)) {
    return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)
  }

  const body = await req.json().catch(() => null)
  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)
  }
  const { action, note } = parsed.data

  // REJECT بدون یادداشت مجاز نیست
  if (action === 'REJECT' && (!note || note.trim() === '')) {
    return jsonError('یادداشت رد ثبت‌نام الزامی است', 422)
  }

  const orgFilter = getOrgFilter(user)
  const { id } = await params

  const personnel = await db.personnel.findFirst({
    where: {
      id,
      deletedAt: null,
      ...(orgFilter ? { organizationId: orgFilter } : {}),
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      mobile: true,
      mobileVerifiedNumber: true,
      organizationId: true,
      registrationApprovalStatus: true,
    },
  })
  if (!personnel) return jsonError('پرسنل یافت نشد', 404)

  const { registrationApprovalStatus } = personnel

  // بررسی تداخل وضعیت
  if (action === 'APPROVE' && registrationApprovalStatus === 'APPROVED') {
    return jsonError('این ثبت‌نام قبلاً تأیید شده است', 409)
  }
  if (action === 'REJECT' && registrationApprovalStatus !== 'PENDING') {
    return jsonError('فقط ثبت‌نام‌های در انتظار تأیید قابل رد هستند', 409)
  }
  // حالت نرمال NONE — این رکورد مسیر ثبت‌نام خارج از فهرست را طی نکرده
  if (registrationApprovalStatus === 'NONE') {
    return jsonError('این پرسنل درخواست ثبت‌نام خارج از فهرست ندارد', 409)
  }

  const newStatus = action === 'APPROVE' ? 'APPROVED' : 'REJECTED'
  const description =
    action === 'APPROVE'
      ? `تأیید ثبت‌نام خارج از فهرست پرسنل${note ? ` — یادداشت: ${note}` : ''}`
      : `رد ثبت‌نام خارج از فهرست پرسنل — یادداشت: ${note}`

  await db.$transaction([
    db.personnel.update({
      where: { id },
      data: {
        registrationApprovalStatus: newStatus,
        registrationReviewedAt: new Date(),
        registrationReviewedById: user.id,
        registrationReviewNote: note?.trim() ?? null,
      },
    }),
    db.activityLog.create({
      data: {
        userId: user.id,
        userEmail: user.email ?? '',
        action: 'UPDATE',
        entity: 'Personnel',
        entityId: id,
        description,
      },
    }),
  ])

  // آتش‌و‌فراموش — خطای SMS به پاسخ API برنمی‌گردد
  const mobileTarget = personnel.mobileVerifiedNumber ?? personnel.mobile ?? ''
  const fullName = `${personnel.firstName} ${personnel.lastName}`
  void getTenantName(personnel.organizationId)
    .then((tenantName) => {
      if (action === 'REJECT') {
        return sendRegistrationRejectedSMS(mobileTarget, fullName, tenantName)
      } else {
        return sendRegistrationApprovedSMS(mobileTarget, fullName, tenantName)
      }
    })
    .catch((e: unknown) => console.error('[approval-sms] SMS after registration review failed:', e))

  return NextResponse.json({ success: true, data: { id, status: newStatus } })
}
