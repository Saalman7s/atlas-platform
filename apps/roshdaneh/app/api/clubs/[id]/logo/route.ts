import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { canManageClub, getViewer } from '@/lib/club-access'

const DATA_URL = /^data:image\/(png|jpe?g|webp|gif);base64,/i

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const club = await db.club.findUnique({ where: { id }, select: { managerId: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404 })
  if (!canManageClub(viewer, club)) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })

  const body = await req.json().catch(() => ({}))
  const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : ''
  if (!DATA_URL.test(dataUrl)) {
    return NextResponse.json({ error: 'فقط تصویر PNG، JPG، WebP یا GIF مجاز است.' }, { status: 400 })
  }
  if (dataUrl.length > 900_000) {
    return NextResponse.json({ error: 'حجم تصویر زیاد است؛ تصویر کوچک‌تری انتخاب کنید.' }, { status: 413 })
  }

  await db.club.update({ where: { id }, data: { logoUrl: dataUrl } })
  return NextResponse.json({ logoUrl: dataUrl })
}
