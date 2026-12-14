import { NextResponse } from 'next/server'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { reviewOne, reviewSchema } from '@/lib/attendance-excuse-review'
import { governanceResponse } from '@/lib/governance/errors'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const { id } = await params
  const input = reviewSchema.safeParse(await request.json().catch(() => null))
  if (!input.success) return NextResponse.json({ error: 'بررسی عذر معتبر نیست.' }, { status: 422 })
  try {
    return NextResponse.json({ request: await reviewOne(scope, id, input.data) })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'بررسی عذر انجام نشد.' }, { status: 500 })
  }
}
