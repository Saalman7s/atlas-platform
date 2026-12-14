import { getServerSession } from 'next-auth'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'
import { eligiblePushRecipients } from '@/lib/governance/push-recipient'

const headers = { 'Cache-Control': 'private, no-store' }

export async function GET() {
  const session = await getServerSession(authOptions)
  const userId = session?.user?.id
  if (!userId) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403, headers })
  const jobs = await db.pushJob.findMany({
    where: { userId }, orderBy: { createdAt: 'desc' }, take: 50,
    select: { id: true, title: true, status: true, attempts: true, lastError: true, createdAt: true, updatedAt: true, authorization: true, clubId: true },
  })
  const decisions = new Map<string, Promise<string[]>>()
  const visible = await Promise.all(jobs.map(async ({ authorization, clubId, ...receipt }) => {
    if (authorization == null && !clubId) return receipt
    const key = JSON.stringify([authorization, clubId])
    let permitted = decisions.get(key)
    if (!permitted) {
      permitted = eligiblePushRecipients([userId], authorization, clubId)
      decisions.set(key, permitted)
    }
    return (await permitted).includes(userId) ? receipt : null
  }))
  return NextResponse.json({ jobs: visible.filter(Boolean) }, { headers })
}
