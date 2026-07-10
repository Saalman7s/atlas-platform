import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { personnelRegisterSchema } from '@/lib/validations/personnel-auth'
import { verifyOTP } from '@/lib/otp'

/**
 * POST /api/auth/personnel/register
 * مرحله‌ی ۳ ثبت‌نام پرسنل: تایید OTP + تعیین رمز عبور + ایجاد User و اتصال به Personnel
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = personnelRegisterSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { personnelId, mobile, otpCode, password } = parsed.data

  const personnel = await db.personnel.findUnique({ where: { id: personnelId } })
  if (!personnel || personnel.mobile !== mobile || personnel.deletedAt) {
    return jsonError('اطلاعات پرسنل مطابقت ندارد', 400)
  }
  if (personnel.userId) return jsonError('این پرسنل قبلاً ثبت‌نام کرده است', 409)

  const otpResult = await verifyOTP(mobile, otpCode)
  if (!otpResult.ok) return jsonError(otpResult.error, 400)

  const existingUser = await db.user.findFirst({ where: { phone: mobile } })
  if (existingUser) return jsonError('این شماره موبایل قبلاً در سامانه ثبت شده است', 409)

  const hashedPassword = await bcrypt.hash(password, 12)

  const user = await db.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        phone: mobile,
        email: `personnel-${personnel.id}@placeholder.etebar`,
        password: hashedPassword,
        name: `${personnel.firstName} ${personnel.lastName}`,
        role: 'PERSONNEL',
        organizationId: personnel.organizationId,
      },
    })
    await tx.personnel.update({ where: { id: personnel.id }, data: { userId: created.id } })
    return created
  })

  return NextResponse.json({
    success: true,
    user: { id: user.id, name: user.name, role: user.role },
  }, { status: 201 })
}
