import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'

const MAX_AVATAR_BYTES = 5 * 1024 * 1024
const MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp']

function matchesMime(buffer: Buffer, mime: string) {
  if (mime === 'image/jpeg') return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  if (mime === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  return mime === 'image/webp' && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP'
}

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

export async function PUT(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'برای ادامه وارد حساب شوید.' }, { status: 401 })
  const form = await request.formData().catch(() => null)
  const file = form?.get('avatar')
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_AVATAR_BYTES || !MIME_TYPES.includes(file.type)) {
    return NextResponse.json({ error: 'تصویر باید JPEG، PNG یا WebP و حداکثر ۵ مگابایت باشد.' }, { status: 422 })
  }
  const buffer = Buffer.from(await file.arrayBuffer())
  if (!matchesMime(buffer, file.type)) return NextResponse.json({ error: 'محتوای فایل با قالب تصویر اعلام‌شده هم‌خوانی ندارد.' }, { status: 422 })
  await db.user.update({ where: { id: session.user.id }, data: { avatarData: Uint8Array.from(buffer), avatarMimeType: file.type } })
  return NextResponse.json({ success: true })
}

export async function DELETE() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'برای ادامه وارد حساب شوید.' }, { status: 401 })
  await db.user.update({ where: { id: session.user.id }, data: { avatarData: null, avatarMimeType: null } })
  return NextResponse.json({ success: true })
}
