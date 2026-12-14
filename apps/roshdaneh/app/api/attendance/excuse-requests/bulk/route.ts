import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { reviewBatch, reviewSchema } from '@/lib/attendance-excuse-review'
import { governanceResponse } from '@/lib/governance/errors'

const batch = reviewSchema.extend({ ids: z.array(z.string().min(1).max(100)).min(1).max(100) })

export async function PATCH(request: Request) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const input = batch.safeParse(await request.json().catch(() => null))
  if (!input.success) return NextResponse.json({ error: 'بررسی گروهی عذر معتبر نیست.' }, { status: 422 })
  try {
    return NextResponse.json({ updated: await reviewBatch(scope, input.data.ids, input.data) })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'بررسی گروهی عذر انجام نشد.' }, { status: 500 })
  }
}
