import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { authorizeSocialClub, canManageClub, getViewer } from '@/lib/club-access'
import { boundedJson, InvalidImage, maxLogo } from '@/lib/storage/images'
import { fileError } from '@/lib/storage'
import { readLogo, updateLogo } from '@/lib/storage/domain'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  if (!authorizeSocialClub(viewer, { id }, { action: 'view', resource: 'social-club' })) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })
  return readLogo(id)
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const club = await db.club.findUnique({ where: { id }, select: { id: true, managerId: true, logoFileId: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404 })
  if (!canManageClub(viewer, club)) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })
  try {
    const { dataUrl } = await boundedJson(req, maxLogo)
    if (!dataUrl || typeof dataUrl !== 'string') throw new InvalidImage()
    await updateLogo(club, dataUrl)
    return NextResponse.json({ logoUrl: `/api/clubs/${id}/logo` })
  } catch (error) { return fileError(error) }
}
