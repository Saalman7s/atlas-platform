// lib/pm/notify.ts — translates raw ERPNext webhook payloads into
// Notification rows in smart_org_db (SMO-M42 card 9).
//
// Three event types (card 9 architecture):
//   - ToDo/after_insert (reference_type=Task) → TASK_ASSIGNED to allocated_to
//   - Task/on_update → TASK_STATUS_CHANGED to owner + members for terminal states
//   - Project/on_update → PROJECT_COMPLETED to workspace OWNER/ADMIN members
//
// ERPNext user → Atlas user: via ErpUserLink.erpUser.
// Workspace: via ErpSiteLink.workspaceId (from atlas_workspace_id on Task/Project)
//   or via ErpUserLink membership (for ToDo — no workspace field in payload).
//
// Dedup: skip if a Notification with same (userId, type, link, message)
//   exists within the past 10 minutes — Task on_update fires repeatedly for
//   a single save and would flood the bell otherwise.
//
// Server-only: never import from a component or client module.
import 'server-only'
import { db } from '@/lib/db'
import { getErpSite } from './erp-site'

const DEDUP_WINDOW_MS = 10 * 60 * 1000 // 10 minutes

// ─── helpers ────────────────────────────────────────────────────────────────

/** Resolve the Atlas userId for a given ERPNext user email within a workspace.
 *  Returns null if no active ErpUserLink exists. */
async function resolveUser(erpUser: string, workspaceId: string): Promise<string | null> {
  if (!erpUser) return null
  const link = await db.erpUserLink.findFirst({
    where: {
      erpUser,
      revokedAt: null,
      membership: { workspaceId, isActive: true },
    },
    select: { membership: { select: { userId: true } } },
  })
  return link?.membership.userId ?? null
}

/** Resolve workspaceId for a given ERPNext user (first active membership).
 *  Used when the event payload has no direct workspace field. */
async function workspaceForErpUser(erpUser: string): Promise<string | null> {
  const link = await db.erpUserLink.findFirst({
    where: { erpUser, revokedAt: null, membership: { isActive: true } },
    select: { membership: { select: { workspaceId: true } } },
  })
  return link?.membership.workspaceId ?? null
}

/** Dedup guard: returns true if we should skip creating this notification. */
async function isDuplicate(
  userId: string,
  type: string,
  link: string,
  message: string,
): Promise<boolean> {
  const since = new Date(Date.now() - DEDUP_WINDOW_MS)
  const count = await db.notification.count({
    where: { userId, type, link, message, createdAt: { gte: since } },
  })
  return count > 0
}

/** Create a Notification row, skipping on dedup match. */
async function createNotification(opts: {
  userId: string
  workspaceId: string | null
  type: string
  title: string
  message: string
  link: string
  priority?: 'LOW' | 'NORMAL' | 'HIGH'
}): Promise<void> {
  const { userId, workspaceId, type, title, message, link, priority = 'NORMAL' } = opts
  if (await isDuplicate(userId, type, link, message)) return
  await db.notification.create({
    data: { userId, workspaceId, type, title, message, link, priority, deliveredVia: [] },
  })
}

// ─── event handlers ─────────────────────────────────────────────────────────

/** ToDo/after_insert with reference_type=Task → TASK_ASSIGNED */
async function handleToDoInsert(payload: Record<string, unknown>): Promise<void> {
  const allocatedTo = payload.allocated_to as string | undefined
  const taskName = payload.reference_name as string | undefined
  if (!allocatedTo || !taskName) return

  // Find workspace via the assignee's active ErpUserLink.
  const workspaceId = await workspaceForErpUser(allocatedTo)
  if (!workspaceId) return // unknown user — silent 200

  const userId = await resolveUser(allocatedTo, workspaceId)
  if (!userId) return

  // Fetch the task subject from ERPNext using the provisioner client.
  let subject = taskName
  let project: string | undefined
  try {
    const client = await getErpSite(workspaceId)
    const task = await client.getDoc<{ subject?: string; project?: string }>('Task', taskName)
    subject = task.subject ?? taskName
    project = task.project || undefined
  } catch {
    // Non-fatal — fall back to task name.
  }

  const link = taskLink(project)
  const message = `تسک «${subject}» به شما واگذار شد`
  await createNotification({
    userId,
    workspaceId,
    type: 'TASK_ASSIGNED',
    title: 'واگذاری تسک',
    message,
    link,
    priority: 'NORMAL',
  })
}

function taskLink(project: string | undefined): string {
  return project && project !== 'None'
    ? `/dashboard/projects/${encodeURIComponent(project)}/tasks`
    : '/dashboard/projects'
}

/** Task/on_update → notify owner + modified_by for terminal statuses */
async function handleTaskUpdate(payload: Record<string, unknown>): Promise<void> {
  const status = payload.status as string | undefined
  if (!status) return

  const TERMINAL = new Set(['Completed', 'Pending Review'])
  if (!TERMINAL.has(status)) return

  const taskName = payload.name as string | undefined
  if (!taskName) return

  const owner = payload.owner as string | undefined
  const modifiedBy = payload.modified_by as string | undefined
  // De-duplicate: owner and modified_by may be the same person.
  const candidateErpUsers = [...new Set([owner, modifiedBy].filter(Boolean))] as string[]
  if (candidateErpUsers.length === 0) return

  // Resolve workspace from the first candidate user.
  let workspaceId: string | null = null
  for (const u of candidateErpUsers) {
    workspaceId = await workspaceForErpUser(u)
    if (workspaceId) break
  }
  if (!workspaceId) return

  const subject = (payload.subject as string | undefined) ?? taskName
  const link = taskLink(payload.project as string | undefined)
  const statusLabel = status === 'Completed' ? 'تکمیل شد' : 'در انتظار بازبینی'
  const message = `تسک «${subject}» ${statusLabel}`

  for (const erpUser of candidateErpUsers) {
    const userId = await resolveUser(erpUser, workspaceId)
    if (!userId) continue
    await createNotification({
      userId,
      workspaceId,
      type: 'TASK_STATUS_CHANGED',
      title: 'تغییر وضعیت تسک',
      message,
      link,
      priority: status === 'Completed' ? 'NORMAL' : 'HIGH',
    })
  }
}

/** Project/on_update with status=Completed → notify all OWNER/ADMIN members */
async function handleProjectUpdate(payload: Record<string, unknown>): Promise<void> {
  const status = payload.status as string | undefined
  if (status !== 'Completed') return

  const atlasWorkspaceId = payload.atlas_workspace_id as string | undefined
  if (!atlasWorkspaceId) return

  const projectName = payload.project_name as string | undefined
  const name = payload.name as string | undefined
  const label = projectName ?? name ?? 'پروژه'
  const link = `/dashboard/projects`
  const message = `پروژه «${label}» به پایان رسید`

  // Notify all OWNER/ADMIN members of the workspace, plus pmManager members
  // (card 12: PM access is separate from workspace role).
  const memberships = await db.membership.findMany({
    where: {
      workspaceId: atlasWorkspaceId,
      isActive: true,
      OR: [{ role: { in: ['OWNER', 'ADMIN'] } }, { pmManager: true }],
    },
    select: { userId: true },
  })

  for (const { userId } of memberships) {
    await createNotification({
      userId,
      workspaceId: atlasWorkspaceId,
      type: 'PROJECT_COMPLETED',
      title: 'پروژه تکمیل شد',
      message,
      link,
      priority: 'NORMAL',
    })
  }
}

// ─── public entry point ──────────────────────────────────────────────────────

/** Dispatch a raw ERPNext webhook payload to the right handler.
 *  Unknown doctypes/events are silently ignored — always returns void. */
export async function handleErpEvent(payload: Record<string, unknown>): Promise<void> {
  const doctype = payload.doctype as string | undefined
  if (!doctype) return

  if (doctype === 'ToDo') {
    await handleToDoInsert(payload)
    return
  }
  if (doctype === 'Task') {
    await handleTaskUpdate(payload)
    return
  }
  if (doctype === 'Project') {
    await handleProjectUpdate(payload)
    return
  }
  // Unknown doctype — no-op (future webhooks will not break the endpoint).
}
