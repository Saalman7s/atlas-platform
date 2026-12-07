import { NextResponse } from 'next/server'
import { getGrowthScope } from '@/lib/roshdaneh/scope'
import { joinClub, leaveClub } from '@/lib/roshdaneh/service'

export async function POST(_req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { user, organizationId } = await getGrowthScope()
    const { id } = await context.params
    return NextResponse.json({ success: true, data: await joinClub(organizationId, user.id, id) })
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'عضویت در باشگاه انجام نشد' }, { status: 400 })
  }
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { user, organizationId } = await getGrowthScope()
    const { id } = await context.params
    return NextResponse.json({ success: true, data: await leaveClub(organizationId, user.id, id) })
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'خروج از باشگاه انجام نشد' }, { status: 400 })
  }
}
