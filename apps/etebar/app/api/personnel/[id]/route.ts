import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { personnelFormSchema } from '@/lib/validations/personnel'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'
import { getIdentityStatus, type IdentitySnapshotPersonnel } from '@/lib/identity/status'
import { deriveSerialNumber, formatMembershipNumber } from '@/lib/utils/shares'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'
import { syncUserPhone, PhoneConflictError } from '@/lib/personnel/sync-user-phone'
import { normalizeNationalCode, normalizeIranMobile, toLatinDigits } from '@atlas/kyc/utils'
import { getSabtAhvalLockStatus } from '@/lib/identity/sabt-ahval-lock'

/** پیام فارسی برای P2002 روی فیلدهای unique پرسنل (ETB-M15-03) */
function personnelP2002Message(err: unknown): string {
  if (err && typeof err === 'object' && 'meta' in err) {
    const target = (err as { meta?: { target?: unknown } }).meta?.target
    const fields = Array.isArray(target) ? target : typeof target === 'string' ? [target] : []
    if (fields.some((f) => String(f).includes('mobile'))) return 'این شماره موبایل برای فرد دیگری در همین سازمان ثبت شده'
    if (fields.some((f) => String(f).includes('nationalCode'))) return 'این کد ملی برای فرد دیگری در همین سازمان ثبت شده'
    if (fields.some((f) => String(f).includes('personnelCode'))) return 'این کد پرسنلی برای فرد دیگری در همین سازمان ثبت شده'
  }
  return 'اطلاعات تکراری است'
}

function isP2002(err: unknown): boolean {
  return !!(err && typeof err === 'object' && 'code' in err && (err as { code: unknown }).code === 'P2002')
}

function serialize(item: { monthlyLimit: { toString(): string }; currentDebt: { toString(): string } } & Record<string, unknown>) {
  return { ...item, monthlyLimit: toDecimalString(item.monthlyLimit), currentDebt: toDecimalString(item.currentDebt) }
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const item = await db.personnel.findFirst({
    where: { id, organizationId: organizationId ?? undefined, deletedAt: null },
    include: {
      creditRequests: {
        select: { status: true, monthlyLimit: true },
        take: 1,
        orderBy: { createdAt: 'desc' },
      },
      // تاریخچهٔ استعلام‌های احراز هویت — کارت «احراز هویت» پنل مدیر (IDENTITY_VERIFICATION.md §۷.۷)
      identityChecks: {
        orderBy: { createdAt: 'desc' },
        take: 30,
        select: {
          id: true, type: true, context: true, outcome: true, mode: true, provider: true,
          registryFirstName: true, registryLastName: true, registryFatherName: true,
          errorCode: true, errorMessage: true, providerRequestId: true, createdAt: true,
          reusedFromId: true,
        },
      },
    },
  })
  if (!item) return jsonError('پرسنل یافت نشد', 404)
  const latestCredit = item.creditRequests[0]
  const creditStatus = latestCredit?.status ?? null
  const monthlyLimit = latestCredit?.status === 'APPROVED' ? latestCredit.monthlyLimit : item.monthlyLimit
  const share = await db.share.findUnique({ where: { personnelId: id }, select: { quantity: true, membershipNumber: true, initialQuantity: true, workPlace: true } })
  const { creditRequests: _cr, membershipNumber: _legacyMembershipNumber, serialNumber: _legacySerialNumber, ...rest } = item
  // identityStatus باید سرور محاسبه شود، نه کلاینت: بعد از JSON.stringify، `birthDate` رشته
  // می‌شود و `toJalaliBirthDate` رشتهٔ غیرجلالی را دست‌نخورده برمی‌گرداند (بدون خطا)، پس
  // `isIdentityCurrent` همیشه false می‌دهد — همان الگوی `/api/personnel` (لیست) و `/api/personnel/me`.
  const identityStatus = getIdentityStatus(item as unknown as IdentitySnapshotPersonnel)
  // SHAREHOLDER_REGISTER.md §۳.۱: منبع نمایش شمارهٔ عضویت/مسلسل باید `Share.membershipNumber` باشد،
  // نه ستون منسوخ `Personnel.membershipNumber/serialNumber` (فقط از ورود دسته‌ای قدیمی، هرگز روی تأیید جدید به‌روز نمی‌شد)
  const membershipNumber = share?.membershipNumber != null ? formatMembershipNumber(share.membershipNumber) : null
  const serialNumber = share?.membershipNumber != null ? deriveSerialNumber(share.membershipNumber) : null
  // ETB-M24: وضعیت قفل تلاش‌های self-service ثبت احوال — کارت «احراز هویت» پنل مدیر نشانش می‌دهد
  const sabtAhvalLock = item.nationalCode
    ? await getSabtAhvalLockStatus({ nationalCode: item.nationalCode, personnelId: item.id })
    : null
  return NextResponse.json({
    success: true,
    data: {
      ...serialize({ ...rest, monthlyLimit }),
      creditStatus,
      shareQuantity: share?.quantity ?? 0,
      shareInitialQuantity: share?.initialQuantity != null ? toDecimalString(share.initialQuantity) : null,
      shareWorkPlace: share?.workPlace ?? null,
      identityStatus,
      membershipNumber,
      serialNumber,
      sabtAhvalLock,
    },
  })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const parsed = personnelFormSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const item = await db.personnel.findFirst({ where: { id, organizationId: organizationId ?? undefined, deletedAt: null } })
  if (!item) return jsonError('پرسنل یافت نشد', 404)

  const data = parsed.data
  // ETB-M15-03: schema preprocess نرمال‌سازی کرده؛ مقادیر falsy → null
  const newMobile: string | null = data.mobile || null
  const mobileChanged = newMobile !== item.mobile

  try {
    const updated = await db.$transaction(async (tx) => {
      const result = await tx.personnel.update({
        where: { id },
        data: {
          // ویرایش صریح مدیر، تأیید پروفایل عضو را می‌پراند (my-shares-v2 §۱.۲-ب)
          profileConfirmedAt: null,
          personnelCode: data.personnelCode || null,
          nationalCode: data.nationalCode || null,
          firstName: data.firstName,
          lastName: data.lastName,
          fatherName: data.fatherName || null,
          birthDate: data.birthDate ? new Date(data.birthDate) : null,
          gender: data.gender || null,
          mobile: newMobile,
          phone: data.phone || null,
          email: data.email || null,
          position: data.position || null,
          employmentType: data.employmentType || null,
          employmentDate: data.employmentDate ? new Date(data.employmentDate) : null,
          permanentType: data.permanentType || null,
          employmentStatus: data.employmentStatus || 'ACTIVE',
          workCity: data.workCity || null,
          pxdCode: data.pxdCode || null,
          bankName: data.bankName || null,
          bankAccount: data.bankAccount || null,
          cardNumber: data.cardNumber || null,
          shebaNumber: data.shebaNumber || null,
          address: data.address || null,
          postalCode: data.postalCode || null,
          city: data.city || null,
          province: data.province || null,
          status: data.status || 'ACTIVE',
        },
      })
      // ETB-M15-03: سینک User.phone هم‌زمان در همان transaction
      if (mobileChanged && item.userId) {
        await syncUserPhone(tx, item.userId, newMobile)
      }
      return result
    })
    return NextResponse.json({ success: true, data: serialize(updated) })
  } catch (err) {
    if (err instanceof PhoneConflictError) return jsonError('این شماره موبایل برای کاربر دیگری ثبت شده است', 409)
    if (isP2002(err)) return jsonError(personnelP2002Message(err), 409)
    throw err
  }
}

export async function DELETE(_req2: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const item = await db.personnel.findFirst({ where: { id, organizationId: organizationId ?? undefined, deletedAt: null } })
  if (!item) return jsonError('پرسنل یافت نشد', 404)
  await db.personnel.update({ where: { id }, data: { deletedAt: new Date() } })
  return NextResponse.json({ success: true })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const item = await db.personnel.findFirst({ where: { id, organizationId: organizationId ?? undefined, deletedAt: null } })
  if (!item) return jsonError('پرسنل یافت نشد', 404)

  const body = await req.json()
  const allowed = ['firstName','lastName','fatherName','birthDate','gender','mobile','phone',
    'email','organizationalUnitId','position','employmentType','permanentType','employmentDate','employmentStatus',
    'workCity','pxdCode','bankName','bankAccount','cardNumber',
    'shebaNumber','address','postalCode','city','province','status','monthlyLimit','personnelCode',
    'nationalCode',
    // «رد و یادداشت» احراز هویت پنل مدیر (IDENTITY_VERIFICATION.md §۷.۷) — endpoint اختصاصی
    // ساخته نشد (انحراف فاز ۴)؛ طبق همان یادداشت از همین PATCH عمومی پوشش داده می‌شود
    'identityReviewStatus', 'identityReviewNote']

  // ویرایش صریح مدیر، تأیید پروفایل عضو را می‌پراند (my-shares-v2 §۱.۲-ب)
  const updateData: Record<string, unknown> = { profileConfirmedAt: null }
  for (const key of allowed) {
    if (key in body) {
      if ((key === 'birthDate' || key === 'employmentDate') && body[key]) {
        updateData[key] = new Date(body[key])
      } else if (key === 'monthlyLimit') {
        updateData[key] = Number(body[key]) || 0
      } else {
        updateData[key] = body[key] === '' ? null : body[key]
      }
    }
  }

  // ETB-M15-03: نرمال‌سازی کد ملی و موبایل — ارقام فارسی/عربی و padding کد ملی ۸/۹ رقمی
  if (typeof updateData.nationalCode === 'string' && updateData.nationalCode) {
    updateData.nationalCode = normalizeNationalCode(updateData.nationalCode)
  }
  if (typeof updateData.mobile === 'string' && updateData.mobile) {
    updateData.mobile = normalizeIranMobile(updateData.mobile)
  }
  // ETB-M15-07: ارقام لاتین برای سایر کلیدهای عددی (کد پرسنلی، کارت، شبا، کد پستی، حساب)
  if (typeof updateData.personnelCode === 'string' && updateData.personnelCode) {
    updateData.personnelCode = toLatinDigits(updateData.personnelCode).replace(/[\s-]/g, '')
  }
  if (typeof updateData.cardNumber === 'string' && updateData.cardNumber) {
    updateData.cardNumber = toLatinDigits(updateData.cardNumber).replace(/[\s-]/g, '')
  }
  if (typeof updateData.shebaNumber === 'string' && updateData.shebaNumber) {
    updateData.shebaNumber = toLatinDigits(updateData.shebaNumber).replace(/[\s-]/g, '')
  }
  if (typeof updateData.postalCode === 'string' && updateData.postalCode) {
    updateData.postalCode = toLatinDigits(updateData.postalCode).replace(/[\s-]/g, '')
  }
  if (typeof updateData.bankAccount === 'string' && updateData.bankAccount) {
    updateData.bankAccount = toLatinDigits(updateData.bankAccount)
  }

  // ETB-M15-03: سینک User.phone — اگر مدیر موبایل پرسنل متصل به حساب کاربری را عوض کند،
  // User.phone هم هم‌زمان در همان transaction عوض می‌شود؛ وگرنه کاربر با شمارهٔ جدید
  // نمی‌تواند وارد شود. احراز هویت به‌طور خودکار «تأییدنشده» می‌شود (isMobileCurrent snapshot).
  // از syncUserPhone مشترک با PUT استفاده می‌شود — منطق تعارض هم آنجاست (PhoneConflictError → ۴۰۹).
  const newMobile: string | null = typeof updateData.mobile === 'string' ? (updateData.mobile || null) : (updateData.mobile as string | null | undefined) ?? null
  const mobileChangedInPatch = 'mobile' in body && newMobile !== item.mobile

  try {
    const updated = await db.$transaction(async (tx) => {
      const result = await tx.personnel.update({ where: { id }, data: updateData })
      if (mobileChangedInPatch && item.userId) {
        await syncUserPhone(tx, item.userId, newMobile)
      }
      return result
    })
    return NextResponse.json({ success: true, data: serialize(updated) })
  } catch (err) {
    if (err instanceof PhoneConflictError) return jsonError('این شماره موبایل برای کاربر دیگری ثبت شده است', 409)
    if (isP2002(err)) return jsonError(personnelP2002Message(err), 409)
    throw err
  }
}
