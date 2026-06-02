import { NextRequest, NextResponse } from 'next/server'
import { sendOTPSMS, sendBulkSMS } from '@/lib/sms'
import { smsConfigManager } from '@atlas/sms'

/**
 * Test SMS API Endpoint
 * POST /api/test-sms
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { type, mobile, mobiles, code, message } = body

    // Validate type
    if (!type || !['otp', 'bulk'].includes(type)) {
      return NextResponse.json(
        { error: 'نوع درخواست نامعتبر است. مقادیر مجاز: otp, bulk' },
        { status: 400 }
      )
    }

    // Test OTP
    if (type === 'otp') {
      if (!mobile || !code) {
        return NextResponse.json(
          { error: 'mobile و code الزامی هستند' },
          { status: 400 }
        )
      }

      const result = await sendOTPSMS(mobile, code)
      
      return NextResponse.json({
        success: result.success,
        message: result.message,
        error: result.error,
        data: result.data,
      })
    }

    // Test Bulk SMS
    if (type === 'bulk') {
      if (!mobiles || !Array.isArray(mobiles) || mobiles.length === 0) {
        return NextResponse.json(
          { error: 'mobiles باید یک آرایه غیرخالی باشد' },
          { status: 400 }
        )
      }

      if (!message) {
        return NextResponse.json(
          { error: 'message الزامی است' },
          { status: 400 }
        )
      }

      const result = await sendBulkSMS(mobiles, message)
      
      return NextResponse.json({
        success: result.success,
        message: result.message,
        error: result.error,
        data: result.data,
      })
    }

    return NextResponse.json(
      { error: 'نوع درخواست نامعتبر' },
      { status: 400 }
    )
  } catch (error) {
    console.error('[Test SMS] Error:', error)
    return NextResponse.json(
      { error: 'خطای سرور' },
      { status: 500 }
    )
  }
}

/**
 * Get SMS Configuration Info
 * GET /api/test-sms
 */
export async function GET() {
  try {
    // Get config status (without exposing sensitive data)
    const hasAppConfig = smsConfigManager.getAppConfig('payroll') !== null
    const tenants = smsConfigManager.getAppTenants('payroll')

    return NextResponse.json({
      configured: hasAppConfig,
      appName: 'payroll',
      tenants: tenants.map(t => ({
        tenantId: t.tenantId,
        tenantName: t.tenantName,
        isActive: t.isActive,
        hasLineNumber: !!t.lineNumber,
        templates: t.templates.map(tmpl => ({
          id: tmpl.id,
          name: tmpl.name,
          description: tmpl.description,
        })),
      })),
      environment: process.env.NODE_ENV,
    })
  } catch (error) {
    console.error('[Test SMS] Error:', error)
    return NextResponse.json(
      { error: 'خطای سرور' },
      { status: 500 }
    )
  }
}
