import { NextRequest, NextResponse } from 'next/server'
import { requireRole } from '@/lib/current-user'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import { jsonError } from '@/lib/api-helpers'
import { updateSmsSettingsSchema } from '@/lib/validations/sms'
import { getSmsSettingsForApi, updateSmsSettings } from '@/lib/sms/settings'

/**
 * GET/PATCH /api/settings/sms — تنظیمات پیامک پنل (ETB-M28 کارت ۰۴). کپی از
 * `apps/mizban/app/api/settings/sms/route.ts` با دو تفاوت: اعتبار تک‌شرکتی است (بدون
 * `getTenantScope`/`tenantId`) و پاسخ خطا از قالب `apps/etebar/app/api/settings/route.ts`
 * (`jsonError` + تفکیک ۴۰۱/۴۰۳ روی پیام `FORBIDDEN` که `requireRole` می‌اندازد) پیروی می‌کند.
 *
 * `getSmsSettingsForApi`/`updateSmsSettings` (`lib/sms/settings.ts`، کارت ۰۳) هرگز `apiKeyEnc` یا
 * کلید صاف را برنمی‌گردانند — فقط `apiKeySet`/`apiKeyMasked`. بدنهٔ خطای ۴۲۲ فقط پیام اعتبارسنجی
 * zod است، نه بدنهٔ ورودی — کلید ارسالی هرگز در پاسخ echo نمی‌شود.
 */
export async function GET() {
  try {
    await requireRole(FINANCE_ADMIN_ROLES)
  } catch (error) {
    const status = error instanceof Error && error.message === 'FORBIDDEN' ? 403 : 401
    return jsonError('دسترسی غیرمجاز', status)
  }

  const settings = await getSmsSettingsForApi()
  return NextResponse.json({ success: true, data: settings })
}

export async function PATCH(req: NextRequest) {
  let userId: string
  try {
    const user = await requireRole(FINANCE_ADMIN_ROLES)
    userId = user.id
  } catch (error) {
    const status = error instanceof Error && error.message === 'FORBIDDEN' ? 403 : 401
    return jsonError('دسترسی غیرمجاز', status)
  }

  const parsed = updateSmsSettingsSchema.safeParse(await req.json())
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'داده تنظیمات پیامک نامعتبر است', 422)
  }

  const updated = await updateSmsSettings(parsed.data, userId)
  return NextResponse.json({ success: true, data: updated })
}
