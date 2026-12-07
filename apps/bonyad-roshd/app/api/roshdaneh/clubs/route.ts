import { NextResponse } from 'next/server'
import { getGrowthScope } from '@/lib/roshdaneh/scope'
import { listClubs } from '@/lib/roshdaneh/service'

export async function GET() {
  try {
    const { user, organizationId } = await getGrowthScope()
    return NextResponse.json({ success: true, data: await listClubs(organizationId, user.id) })
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'خطا در دریافت باشگاه‌ها' }, { status: 400 })
  }
}
