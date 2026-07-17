import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/lib/db'
import { getTenantScope } from '@/lib/tenant-scope'
import { testSmsSchema } from '@/lib/validations/sms'
import { sendTemplateSms } from '@/lib/services/sms-service'

const TEST_PARAM_NAME_BY_PURPOSE: Record<string, string> = {
  LOGIN_OTP: 'CODE',
  REGISTER_LINK: 'LINK',
  SURVEY_LINK: 'LINK',
}

export async function POST(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const parsed = testSmsSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const paramName = TEST_PARAM_NAME_BY_PURPOSE[parsed.data.purpose] ?? 'VALUE'
  const result = await sendTemplateSms(tenantId, parsed.data.purpose, parsed.data.mobile, { [paramName]: '12345' })
  if (!result.success) {
    return NextResponse.json({ success: false, error: result.error ?? 'ارسال ناموفق بود' }, { status: 400 })
  }
  return NextResponse.json({ success: true, data: result })
}
