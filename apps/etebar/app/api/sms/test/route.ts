import { NextRequest, NextResponse } from 'next/server'
import { requireRole } from '@/lib/current-user'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import { jsonError } from '@/lib/api-helpers'
import { testSmsSchema } from '@/lib/validations/sms'
import { smsPurposeVariables } from '@/lib/constants/sms'
import { resolveSmsProvider, resolveTemplateId } from '@/lib/sms/resolve'

/**
 * POST /api/sms/test — ارسال یک پیامک آزمایشی به یک شماره که ادمین وارد می‌کند، با مقدارهای نمونه
 * برای متغیرهای قالب (ETB-M28 کارت ۰۴). کپی از `apps/mizban/app/api/sms/test/route.ts`'s
 * `SAMPLE_VALUE_BY_VAR` idea — همان الگو، نه کلید/شماره واقعی. اعتبار تک‌شرکتی است و `sendTemplateSms`
 * میزبان (per-tenant) ندارد؛ این‌جا مستقیم از `resolveSmsProvider()`/`resolveTemplateId()` (کارت ۰۳)
 * استفاده می‌شود — همان مسیری که پنج فرستندهٔ واقعی (کارت ۰۴) روی آن سوارند.
 */
const SAMPLE_VALUE_BY_VAR: Record<string, string> = {
  CODE: '12345',
  NAME: 'علی رضایی',
  TENANT: 'تعاونی نمونه',
  AMOUNT: '2000000',
  QUANTITY: '10',
  TOTAL: '40',
  MEMBERSHIP: '00123',
}

export async function POST(req: NextRequest) {
  try {
    await requireRole(FINANCE_ADMIN_ROLES)
  } catch (error) {
    const status = error instanceof Error && error.message === 'FORBIDDEN' ? 403 : 401
    return jsonError('دسترسی غیرمجاز', status)
  }

  const parsed = testSmsSchema.safeParse(await req.json())
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر است', 422)
  }
  const { purpose, mobile } = parsed.data

  const templateId = await resolveTemplateId(purpose)
  if (!templateId) {
    return jsonError('شناسهٔ قالب برای این موضوع تنظیم نشده است', 400)
  }

  const provider = await resolveSmsProvider()
  if (!provider?.sendVerify) {
    return jsonError('سرویس پیامک تنظیم نشده است', 400)
  }

  const variables = smsPurposeVariables[purpose] ?? [{ name: 'VALUE', description: '' }]
  const parameters = variables.map((v) => ({ name: v.name, value: SAMPLE_VALUE_BY_VAR[v.name] ?? '12345' }))

  const result = await provider.sendVerify({ mobile, templateId, parameters })
  if (!result.success) {
    return jsonError(result.error ?? 'ارسال آزمایشی ناموفق بود', 400)
  }
  return NextResponse.json({ success: true, data: result })
}
