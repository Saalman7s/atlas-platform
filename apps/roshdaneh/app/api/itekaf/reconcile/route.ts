import { getClubScope } from '@/bonyad/lib/clubs/access'
import { isOrgAdmin } from '@/bonyad/lib/permissions'
import { runPaymentReconcile } from '@/bonyad/lib/payments/reconcile'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET ?? ''
  const cronHeader = request.headers.get('x-cron-secret') ?? ''
  const isCron = !!secret && cronHeader === secret

  if (!isCron) {
    const scope = await getClubScope()
    if (!scope || !isOrgAdmin(scope.role)) {
      return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })
    }
  }

  await runPaymentReconcile()
  return NextResponse.json({ ok: true })
}
