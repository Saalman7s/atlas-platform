import { NextResponse } from 'next/server'
import { normalizeMobile } from '@/lib/registration'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const mobile = normalizeMobile(body?.mobile)
  if (!mobile) return NextResponse.json({ error: 'شمارهٔ موبایل معتبر وارد کنید.' }, { status: 422 })

  // Keep the legacy endpoint non-enumerating while older clients are phased out.
  return NextResponse.json({ success: true, canContinue: true })
}
