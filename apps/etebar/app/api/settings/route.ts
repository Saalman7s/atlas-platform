import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/lib/db'
import { requireRole } from '@/lib/current-user'
import { db } from '@/lib/db'
import { bulkUpdateSettingsSchema, validateSharesSettingsUpdate } from '@/lib/validations/settings'
import { getSettingsByGroup } from '@/lib/settings/get-settings'

export async function GET() {
  try {
    await requireRole([Role.SUPER_ADMIN, Role.ADMIN])
    const groups = await getSettingsByGroup()
    return NextResponse.json({ success: true, data: groups })
  } catch (error) {
    const status = error instanceof Error && error.message === 'FORBIDDEN' ? 403 : 401
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await requireRole([Role.SUPER_ADMIN, Role.ADMIN])
    const body = await req.json()
    const validated = bulkUpdateSettingsSchema.parse(body)

    const sharesError = validateSharesSettingsUpdate(validated.settings)
    if (sharesError) return NextResponse.json({ success: false, error: sharesError }, { status: 400 })

    await Promise.all(
      validated.settings.map((item) =>
        db.systemSetting.update({
          where: { key: item.key },
          data: { value: item.value, updatedBy: user.id },
        })
      )
    )

    const groups = await getSettingsByGroup()
    return NextResponse.json({ success: true, data: groups })
  } catch (error) {
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json({ success: false, error: 'داده تنظیمات نامعتبر است' }, { status: 400 })
    }
    const status = error instanceof Error && error.message === 'FORBIDDEN' ? 403 : 401
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status })
  }
}