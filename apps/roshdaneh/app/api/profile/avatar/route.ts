import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'
import { readFormDataWithLimit, RequestBodyTooLargeError } from '@/bonyad/lib/form-data'
import { fileError, missing, retire, store } from '@/lib/storage'
import { avatarBinding, readAvatar } from '@/lib/storage/domain'
import { fileImage, InvalidImage, maxForm } from '@/lib/storage/images'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  return readAvatar(session.user.id)
}

async function replace(request?: Request) {
  const session = await getServerSession(authOptions)
  const id = session?.user?.id
  if (!id) return NextResponse.json({ error: 'برای ادامه وارد حساب شوید.' }, { status: 401 })
  const user = await db.user.findFirst({ where: { id, isActive: true }, select: { avatarFileId: true } })
  if (!user) return missing()
  const binding = avatarBinding(id)
  try {
    const form = request && await readFormDataWithLimit(request, maxForm).catch((error) => {
      throw new InvalidImage(error instanceof RequestBodyTooLargeError ? 413 : 400)
    })
    const file = form ? await store(binding, await fileImage(form.get('avatar'))) : null
    await db.user.update({ where: { id, isActive: true, avatarFileId: user.avatarFileId },
      data: { avatarData: null, avatarFileId: file?.id ?? null, avatarMimeType: file?.mime ?? null }, select: { id: true } })
    await retire(user.avatarFileId, binding)
    return NextResponse.json({ success: true })
  } catch (error) { return fileError(error) }
}

export async function PUT(request: Request) { return replace(request) }
export async function DELETE() { return replace() }
