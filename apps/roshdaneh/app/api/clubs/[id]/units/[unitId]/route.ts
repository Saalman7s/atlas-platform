import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { canManageClub, getViewer } from '@/lib/club-access'

const KINDS = new Set(['trainees', 'unit', 'workgroup'])
type UnitTab = { id: string; title: string; body: string }

function parseTabs(value: unknown): UnitTab[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => ({
      id: typeof item.id === 'string' && item.id ? item.id : `tab-${Math.random().toString(36).slice(2, 9)}`,
      title: typeof item.title === 'string' ? item.title.trim().slice(0, 80) : '',
      body: typeof item.body === 'string' ? item.body.slice(0, 2000) : '',
    }))
    .filter((tab) => tab.title)
}

function parseMembers(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string').map((item) => item.trim().slice(0, 80)).filter(Boolean)
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; unitId: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, unitId } = await params
  const club = await db.club.findUnique({ where: { id }, select: { id: true, managerId: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404 })
  if (!canManageClub(viewer, club)) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })

  const body = await req.json().catch(() => ({}))
  const data: { title?: string; kind?: string; about?: string; members?: string[]; tabs?: UnitTab[] } = {}

  if (typeof body.title === 'string') {
    const title = body.title.trim().slice(0, 100)
    if (title.length < 2) return NextResponse.json({ error: 'عنوان واحد کوتاه است.' }, { status: 400 })
    data.title = title
  }
  if (typeof body.kind === 'string' && KINDS.has(body.kind)) data.kind = body.kind
  if (typeof body.about === 'string') data.about = body.about.trim().slice(0, 1000)
  if ('members' in body) data.members = parseMembers(body.members)
  if ('tabs' in body) data.tabs = parseTabs(body.tabs)

  const existing = await db.clubUnit.findFirst({ where: { id: unitId, clubId: id }, select: { id: true } })
  if (!existing) return NextResponse.json({ error: 'واحد یافت نشد.' }, { status: 404 })

  const unit = await db.clubUnit.update({ where: { id: unitId }, data })
  return NextResponse.json({ unit: { id: unit.id, title: unit.title, kind: unit.kind, about: unit.about, members: unit.members, tabs: unit.tabs } })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; unitId: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, unitId } = await params
  const club = await db.club.findUnique({ where: { id }, select: { id: true, managerId: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404 })
  if (!canManageClub(viewer, club)) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })

  await db.clubUnit.deleteMany({ where: { id: unitId, clubId: id } })
  return NextResponse.json({ ok: true })
}
