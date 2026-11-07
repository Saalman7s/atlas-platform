// app/api/notifications — SMO-M36/F item 3: the sidebar bell's two reads.
// Source: apps/etebar/app/api/notifications/{route,unread-count/route}.ts.
// Difference: smart-org's `Notification.workspaceId` is per workspace from
// day one (schema comment), so a user sees their notifications of the active
// workspace plus workspace-less ones (`workspaceId: null`), never another
// workspace's. Read-only — mark-as-read has no route yet (TODO).
import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'

export async function notificationScope() {
  const user = await currentUser()
  if (!user?.id) return null
  return {
    userId: user.id,
    OR: [{ workspaceId: null }, ...(user.workspaceId ? [{ workspaceId: user.workspaceId }] : [])],
  }
}

export function unauthorized() {
  return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 401 })
}
