import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { avatarData: true, avatarMimeType: true },
  })
  if (!user?.avatarData || !user.avatarMimeType) return NextResponse.json({ error: 'تصویر پروفایل ثبت نشده است.' }, { status: 404 })
  return new Response(new Uint8Array(user.avatarData), {
    headers: {
      'Content-Type': user.avatarMimeType,
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
