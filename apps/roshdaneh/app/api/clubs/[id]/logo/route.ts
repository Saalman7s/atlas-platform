import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { authorizeSocialClub, canManageClub, getViewer } from '@/lib/club-access'

const DATA_URL = /^data:(image\/(?:png|jpe?g|webp|gif));base64,/i
const MAX_BYTES = 600 * 1024

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const club = await db.club.findUnique({ where: { id }, select: { logoData: true, logoMime: true } })
  if (!authorizeSocialClub(viewer, { id }, { action: 'view', resource: 'social-club' })) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })
  if (!club?.logoData || !club.logoMime) return NextResponse.json({ error: 'لوگویی ثبت نشده است.' }, { status: 404 })

  return new Response(new Uint8Array(club.logoData), {
    headers: {
      'Content-Type': club.logoMime,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const club = await db.club.findUnique({ where: { id }, select: { id: true, managerId: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404 })
  if (!canManageClub(viewer, club)) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })

  const body = await req.json().catch(() => ({}))
  const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : ''
  const match = DATA_URL.exec(dataUrl)
  if (!match) {
    return NextResponse.json({ error: 'فقط تصویر PNG، JPG، WebP یا GIF مجاز است.' }, { status: 400 })
  }

  const buffer = Buffer.from(dataUrl.slice(match[0].length), 'base64')
  if (buffer.length === 0) return NextResponse.json({ error: 'تصویر خالی است.' }, { status: 400 })
  if (buffer.length > MAX_BYTES) {
    return NextResponse.json({ error: 'حجم تصویر زیاد است؛ تصویر کوچک‌تری انتخاب کنید.' }, { status: 413 })
  }

  const logoMime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase()
  await db.club.update({ where: { id }, data: { logoData: buffer, logoMime, logoUrl: null } })
  return NextResponse.json({ logoUrl: `/api/clubs/${id}/logo` })
}
