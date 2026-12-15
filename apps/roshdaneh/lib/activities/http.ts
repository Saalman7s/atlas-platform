import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import { activeSocialAccountIds } from '@/lib/governance/social-accounts'
import { governanceResponse } from '@/lib/governance/errors'
import { ActivityError } from './service'

export const activityJson = (body: object, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

export async function activityResponse(run: (userId: string) => Promise<Response>) {
  try {
    const id = (await getServerSession(authOptions))?.user?.id
    if (!id || !(await activeSocialAccountIds([id])).has(id)) return activityJson({ error: 'ورود با حساب فعال لازم است.' }, 401)
    return await run(id)
  } catch (error) {
    if (error instanceof ActivityError) return activityJson({ error: error.message }, error.status)
    if (error instanceof z.ZodError) return activityJson({ error: 'اطلاعات درخواست معتبر نیست.' }, 422)
    const governed = governanceResponse(error)
    if (governed) return governed
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return activityJson({ error: 'این درخواست قبلاً ثبت شده است. صفحه را تازه‌سازی کنید.' }, 409)
    }
    console.error('[activities] request failed', error instanceof Error ? error.name : 'unknown')
    return activityJson({ error: 'سرویس فعالیت موقتاً در دسترس نیست.' }, 503)
  }
}
