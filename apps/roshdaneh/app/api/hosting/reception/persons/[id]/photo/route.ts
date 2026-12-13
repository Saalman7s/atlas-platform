import { NextRequest, NextResponse } from 'next/server'
import { Module } from '@/bonyad/lib/hosting/db'
import { hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { uploadPhotoSchema } from '@/bonyad/lib/hosting/validations/photo'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { clearPersonPhoto, getPersonForPhotoView, setPersonPhoto } from '@/bonyad/lib/hosting/services/person-service'
import { readPersonPhoto } from '@/bonyad/lib/hosting/upload'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.RECEPTION)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const parsed = uploadPhotoSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  try {
    const person = await setPersonPhoto(tenantId, event.id, id, parsed.data.dataUrl)
    return NextResponse.json({ success: true, data: { photoUrl: person.photoUrl } })
  } catch (e) {
    const message = e instanceof Error ? e.message.replace(/^NOT_FOUND:\s*/, '') : 'خطا در ثبت عکس'
    return NextResponse.json({ success: false, error: message }, { status: 400 })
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
    const message = e instanceof Error ? e.message.replace(/^NOT_FOUND:\s*/, '') : 'خطا در حذف عکس'
    return NextResponse.json({ success: false, error: message }, { status: 400 })
  }
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId || !hasModuleAccess(user, Module.RECEPTION)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const person = await getPersonForPhotoView(tenantId, id)
  if (!person?.photoUrl) {
    return NextResponse.json({ success: false, error: 'عکس یافت نشد' }, { status: 404 })
  }

  try {
    const buffer = await readPersonPhoto(person.photoUrl)
    return new NextResponse(new Uint8Array(buffer), {
      headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, no-store' },
    })
  } catch {
    return NextResponse.json({ success: false, error: 'عکس یافت نشد' }, { status: 404 })
  }
}
