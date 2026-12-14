import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { authOptions } from '@/lib/auth'
import { governanceNavigation } from '@/lib/governance/navigation'

const headers = { 'Cache-Control': 'private, no-store' }

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'ورود به حساب کاربری لازم است.' }, { status: 401, headers })
  try {
    return NextResponse.json(await governanceNavigation(session.user.id, await getClubScope()), { headers })
  } catch (error) {
    console.error('[governance-navigation] request failed', error instanceof Error ? error.name : 'unknown')
    return NextResponse.json({ error: 'دسترسی‌ها موقتاً در دسترس نیستند.' }, { status: 503, headers })
  }
}
