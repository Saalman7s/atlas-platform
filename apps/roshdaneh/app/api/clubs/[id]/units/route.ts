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

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const club = await db.club.findUnique({ where: { id }, select: { id: true, managerId: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404 })
  if (!canManageClub(viewer, club)) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })

  const body = await req.json().catch(() => ({}))
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 100) : ''
  if (title.length < 2) return NextResponse.json({ error: 'عنوان واحد کوتاه است.' }, { status: 400 })

  const kind = typeof body.kind === 'string' && KINDS.has(body.kind) ? body.kind : 'unit'
  const about = typeof body.about === 'string' ? body.about.trim().slice(0, 1000) : ''
  const members = parseMembers(body.members)
  const tabs = parseTabs(body.tabs)
  const sortOrder = await db.clubUnit.count({ where: { clubId: id } })

  const unit = await db.clubUnit.create({
    data: { clubId: id, title, kind, about, members, tabs, sortOrder },
  })

  return NextResponse.json({ unit: { id: unit.id, title, kind, about, members, tabs } }, { status: 201 })
}
