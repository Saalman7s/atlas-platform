import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { NextResponse } from 'next/server'
import { guardianDashboard } from '@/lib/guardians/dashboard'

const respond = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })

export async function GET(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return respond({ error: 'ورود به حساب کاربری لازم است.' }, 401)

  const childId = new URL(request.url).searchParams.get('childId')
  if (childId !== null && (!childId.length || childId.length > 100)) return respond({ error: 'شناسهٔ فرزند معتبر نیست.' }, 422)
  try {
    return respond({ children: await guardianDashboard(session.user.id, childId ?? undefined) })
  } catch (error) {
    console.error('[attendance] guardian dashboard failed', error instanceof Error ? error.name : 'unknown')
    return respond({ error: 'داشبورد سرپرست موقتاً در دسترس نیست.' }, 503)
  }
}
