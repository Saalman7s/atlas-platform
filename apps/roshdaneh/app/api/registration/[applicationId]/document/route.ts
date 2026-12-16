import { imageResponse, missing, serve } from '@/lib/storage'
import { identityBinding } from '@/lib/storage/domain'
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
    select: { userId: true, identityDocumentFileId: true },
  })
  if (!application) return missing()
  if (application.identityDocumentFileId) return serve(application.identityDocumentFileId, identityBinding(application.userId, scope.organizationId))
  const legacy = await db.registrationApplication.findFirst({
    where: { id: applicationId, organizationId: scope.organizationId, identityDocumentFileId: null },
    select: { identityDocument: true, identityDocumentMime: true },
  })
  return legacy?.identityDocument && legacy.identityDocumentMime
    ? imageResponse(legacy.identityDocument, legacy.identityDocumentMime, true) : missing()
}
