import { NextRequest, NextResponse } from 'next/server'
import { Module } from '@/lib/mizban-db'
import { hasModuleAccess } from '@/lib/mizban-current-user'
import { getTenantScope } from '@/lib/tenant-scope'
import { uploadPhotoSchema } from '@/lib/validations/photo'
import { getActiveEvent } from '@/lib/services/event-service'
import { clearPersonPhoto, getPersonForPhotoView, setPersonPhoto } from '@/lib/services/person-service'
import { readPhoto } from '@/lib/storage/photos'
import { boundedJson } from '@/lib/storage/images'
import { fileError } from '@/lib/storage'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.RECEPTION)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const body = await boundedJson(req).catch(fileError)
  if (body instanceof Response) return body
  const parsed = uploadPhotoSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  try {
    const person = await setPersonPhoto(tenantId, event.id, id, parsed.data.dataUrl)
    return NextResponse.json({ success: true, data: { photoUrl: person.photoUrl } })
  } catch (e) {
    if (e instanceof Error && e.message.startsWith('NOT_FOUND:')) return NextResponse.json({ success: false, error: 'فرد یافت نشد' }, { status: 404 })
    return fileError(e)
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.RECEPTION)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  try {
    await clearPersonPhoto(tenantId, event.id, id)
    return NextResponse.json({ success: true, data: { photoUrl: null } })
  } catch (e) {
    if (e instanceof Error && e.message.startsWith('NOT_FOUND:')) return NextResponse.json({ success: false, error: 'فرد یافت نشد' }, { status: 404 })
    return fileError(e)
  }
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!hasModuleAccess(user, Module.RECEPTION)) return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })

  const { id } = await params
  const person = await getPersonForPhotoView(tenantId, id)
  if (!person?.photoUrl) {
    return NextResponse.json({ success: false, error: 'عکس یافت نشد' }, { status: 404 })
  }

  return readPhoto('mizban', { id, tenantId, photoUrl: person.photoUrl })
}
