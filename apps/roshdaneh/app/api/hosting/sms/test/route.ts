import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/bonyad/lib/hosting/db'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { testSmsSchema } from '@/bonyad/lib/hosting/validations/sms'
import { smsPurposeVariables } from '@/bonyad/lib/hosting/constants/sms'
import { sendTemplateSms } from '@/bonyad/lib/hosting/services/sms-service'

/** مقدار نمونه برای ارسال تست — کافی است پترن با تعداد درست پارامتر پر شود، محتوا مهم نیست. */
const SAMPLE_VALUE_BY_VAR: Record<string, string> = {
  CODE: '12345',
  LINK: 'https://example.ir/hosting/l/test',
  NAME: 'علی رضایی',
  GROUP_CODE: '1',
  VENUE_NAME: 'مسجد نمونه',
  EVENT_NAME: 'دوره‌ی آزمایشی',
}

export async function POST(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const parsed = testSmsSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const variables = smsPurposeVariables[parsed.data.purpose] ?? [{ name: 'VALUE', description: '' }]
  const params = Object.fromEntries(variables.map((v) => [v.name, SAMPLE_VALUE_BY_VAR[v.name] ?? '12345']))
  const result = await sendTemplateSms(tenantId, parsed.data.purpose, parsed.data.mobile, params)
  if (!result.success) {
    return NextResponse.json({ success: false, error: result.error ?? 'ارسال ناموفق بود' }, { status: 400 })
  }
  return NextResponse.json({ success: true, data: result })
}
