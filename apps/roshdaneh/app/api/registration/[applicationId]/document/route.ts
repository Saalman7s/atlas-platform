import { NextResponse } from 'next/server'
import { canAccessOrganization, getClubScope, registrationDocumentView } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'

export async function GET(_request: Request, { params }: { params: Promise<{ applicationId: string }> }) {
  const scope = await getClubScope()
  if (!scope || !canAccessOrganization(scope, registrationDocumentView)) {
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
  }
  const { applicationId } = await params
  const application = await db.registrationApplication.findFirst({
    where: { id: applicationId, organizationId: scope.organizationId },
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
