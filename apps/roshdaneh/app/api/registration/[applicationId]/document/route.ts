import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { db, Role } from '@/bonyad/lib/db'

export async function GET(_request: Request, { params }: { params: Promise<{ applicationId: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id || !session.user.organizationId || (session.user.role !== Role.ADMIN && session.user.role !== Role.SUPER_ADMIN)) {
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
  }
  const { applicationId } = await params
  const application = await db.registrationApplication.findFirst({
    where: { id: applicationId, organizationId: session.user.organizationId },
    select: { identityDocument: true, identityDocumentMime: true },
  })
  if (!application?.identityDocument || !application.identityDocumentMime) return NextResponse.json({ error: 'مدرک این درخواست موجود نیست.' }, { status: 404 })
  return new Response(new Uint8Array(application.identityDocument), {
    headers: {
      'Content-Type': application.identityDocumentMime,
      'Content-Disposition': 'attachment; filename="registration-document"',
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
