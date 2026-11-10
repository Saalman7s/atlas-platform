// lib/pm/erp-site.ts — resolve the provisioner client and per-user client
// for a workspace's linked ERPNext site.
//
// Server-only: never import this from a component or client module.
import 'server-only'
import { createErpClient } from '@atlas/erpnext'
import type { ErpClient } from '@atlas/erpnext'
import { db } from '@/lib/db'
import { decryptTenantToken } from '@/lib/ai/crypto'

export class ErpSiteNotLinkedError extends Error {
  constructor(workspaceId: string) {
    super(`ERP برای این محیط کاری (${workspaceId}) وصل نیست.`)
    this.name = 'ErpSiteNotLinkedError'
  }
}

export class ErpUserNotProvisionedError extends Error {
  constructor(membershipId: string) {
    super(`کاربر ERPNext برای عضویت ${membershipId} ساخته نشده یا لغو شده است.`)
    this.name = 'ErpUserNotProvisionedError'
  }
}

/** Returns the provisioner client for the workspace's linked ERPNext site.
 *  Throws `ErpSiteNotLinkedError` if no link exists. */
export async function getErpSite(workspaceId: string): Promise<ErpClient> {
  const link = await db.erpSiteLink.findUnique({ where: { workspaceId } })
  if (!link) throw new ErpSiteNotLinkedError(workspaceId)

  const provisionerSecret = decryptTenantToken(link.provisionerSecretEnc)
  return createErpClient({
    baseUrl: link.baseUrl,
    host: link.hostHeader ?? undefined,
    auth: { apiKey: link.provisionerKey, apiSecret: provisionerSecret },
  })
}

/** Returns a per-user ErpClient using the stored API key/secret for a membership.
 *  Throws `ErpSiteNotLinkedError` if the workspace has no ERP link, or
 *  `ErpUserNotProvisionedError` if the membership has no active ErpUserLink. */
export async function getUserErpClient(membershipId: string): Promise<ErpClient> {
  const userLink = await db.erpUserLink.findUnique({
    where: { membershipId },
    include: {
      membership: {
        select: {
          workspaceId: true,
        },
      },
    },
  })
  if (!userLink || userLink.revokedAt !== null) {
    throw new ErpUserNotProvisionedError(membershipId)
  }

  const siteLink = await db.erpSiteLink.findUnique({
    where: { workspaceId: userLink.membership.workspaceId },
  })
  if (!siteLink) throw new ErpSiteNotLinkedError(userLink.membership.workspaceId)

  const apiSecret = decryptTenantToken(userLink.apiSecretEnc)
  return createErpClient({
    baseUrl: siteLink.baseUrl,
    host: siteLink.hostHeader ?? undefined,
    auth: { apiKey: userLink.apiKey, apiSecret },
  })
}
