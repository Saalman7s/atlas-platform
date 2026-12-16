import { getServerSession } from 'next-auth'
import { authOptions } from '@/bonyad/lib/auth'
import { db as foundation } from '@/bonyad/lib/db'
import { db } from '@/lib/db'
import { canAccessOrganization, getClubScope, registrationDocumentView } from '@/bonyad/lib/clubs/access'
import { getViewer, authorizeSocialClub } from '@/lib/club-access'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { Module } from '@/bonyad/lib/hosting/db'
import { getLegacyMizbanAccess } from '@/lib/mizban-current-user'
import { mizbanDb } from '@/lib/mizban-db'
import { fileError, imageResponse, missing, verifiedBuffer } from '@/lib/storage'
import { photoUrl } from '@/lib/storage/photos'

// A registry ID is not a capability. Both the live domain reference and its audience must match.
export async function GET(_request: Request, { params }: { params: Promise<{ fileId: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return Response.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  const { fileId } = await params
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(fileId)) return missing()
  const file = await db.storedFile.findFirst({ where: { id: fileId, deletedAt: null } })
  if (!file) return missing()
  const { subjectId: id, scopeId, purpose } = file
  const area = ({ logo: 'clubs', hosting: 'hosting', mizban: 'hosting', receipt: 'itekaf' } as Record<string, string>)[purpose]
  if (area && !await db.user.count({ where: { id: session.user.id, isActive: true, accountStatus: 'active', NOT: { deniedTabs: { has: area } } } })) return missing()
  switch (purpose) {
    case 'avatar': {
      if (scopeId || id !== session.user.id || !await foundation.user.count({ where: { id, isActive: true, avatarFileId: fileId } })) return missing()
      break
    }
    case 'identity': {
      const scope = await getClubScope()
      if (!scope || scope.organizationId !== scopeId || !canAccessOrganization(scope, registrationDocumentView)
        || !await foundation.registrationApplication.count({ where: { userId: id, organizationId: scopeId, identityDocumentFileId: fileId } })) return missing()
      break
    }
    case 'logo': {
      const viewer = await getViewer()
      if (scopeId || !viewer || !authorizeSocialClub(viewer, { id }, { action: 'view', resource: 'social-club' })
        || !await db.club.count({ where: { id, logoFileId: fileId } })) return missing()
      break
    }
    case 'hosting': {
      const { tenantId, user } = await getTenantScope()
      if (!tenantId || tenantId !== scopeId || !hasModuleAccess(user, Module.RECEPTION)
        || !await foundation.person.count({ where: { id, tenantId, photoUrl: photoUrl(fileId) } })) return missing()
      break
    }
    case 'mizban': {
      const access = await getLegacyMizbanAccess()
      if ('error' in access || !scopeId || access.tenant?.id !== scopeId
        || !await mizbanDb.person.count({ where: { id, tenantId: scopeId, photoUrl: photoUrl(fileId) } })) return missing()
      break
    }
    default: return missing()
  }
  try { return imageResponse(await verifiedBuffer(file), file.mime, purpose === 'identity') }
  catch (error) { return fileError(error) }
}
