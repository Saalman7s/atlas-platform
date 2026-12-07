import { NextRequest, NextResponse } from 'next/server'
import { getGrowthScope } from '@/lib/roshdaneh/scope'
import { enrollTrack, listTracks } from '@/lib/roshdaneh/service'

export async function GET() {
  try {
    const { user, organizationId } = await getGrowthScope()
    return NextResponse.json({ success: true, data: await listTracks(organizationId, user.id) })
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'خطا در دریافت مسیرها' }, { status: 400 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const { user, organizationId } = await getGrowthScope()
    const body = (await req.json().catch(() => ({}))) as { trackId?: unknown }
    if (typeof body.trackId !== 'string' || !body.trackId) {
      return NextResponse.json({ success: false, error: 'شناسهٔ مسیر نامعتبر است' }, { status: 422 })
    }
    await enrollTrack(organizationId, user.id, body.trackId)
    return NextResponse.json({ success: true, data: await listTracks(organizationId, user.id) })
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'ثبت‌نام در مسیر انجام نشد' }, { status: 400 })
  }
}
