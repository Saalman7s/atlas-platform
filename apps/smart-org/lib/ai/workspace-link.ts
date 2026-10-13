// lib/ai/workspace-link.ts — looks up a workspace's ai-hub Tenant link and
// decrypts its token for exactly one call's duration. Never cache the
// decrypted value anywhere.
import { db } from '@/lib/db'
import { decryptTenantToken } from './crypto'

export interface WorkspaceAiTenant {
  aiTenantId: string
  /** Decrypted — hold this only in a local variable for the duration of
   * one gateway call, never in a module-level binding, a response body, or
   * a log line. */
  token: string
}

export async function getWorkspaceAiTenant(workspaceId: string): Promise<WorkspaceAiTenant | null> {
  const link = await db.workspaceAiTenantLink.findUnique({ where: { workspaceId } })
  if (!link) return null
  return { aiTenantId: link.aiTenantId, token: decryptTenantToken(link.apiTokenEnc) }
}
