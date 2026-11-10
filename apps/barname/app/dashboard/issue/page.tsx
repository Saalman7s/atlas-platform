// Source: apps/etebar/app/dashboard/suppliers/page.tsx:11-35 (`Container`+`Toolbar`+
// `ToolbarHeading`) + apps/etebar/app/dashboard/suppliers/new/page.tsx (title + form shell).
//
// `originBranchId` (DECISIONS.md §ت۹ — "متصدی فقط شهر خودش") never reaches the client: this
// page resolves the signed-in user's own branch server-side and only ever shows *other*
// branches as destination choices. `currentUser()` (@atlas/auth) does not carry `branchId` —
// `apps/barname/lib/auth.ts` (card 5) never puts it on the session — so it is read fresh from
// `db.user` by id, the same lookup `app/api/waybills/route.ts` repeats server-side for the same
// reason (no shared helper file is in this card's owned paths to hold it once).
import { redirect } from 'next/navigation'
import { currentUser } from '@atlas/auth'
import { Container, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import type { Role } from '@prisma/barname-client'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCarrierId } from '@/lib/server/tenant'
import { WaybillForm } from './_components/waybill-form'
import { PendingDispatchList } from './_components/pending-dispatch-list'

export default async function IssueWaybillPage() {
  const sessionUser = await currentUser(authOptions)
  if (!sessionUser) redirect('/login')

  // TS2367: `sessionUser.role` is typed `AtlasRole` by `@atlas/auth` (etebar's vocabulary) even
  // though the value at runtime is always one of this app's four roles — cast once here, never
  // compare `sessionUser.role === 'ISSUER'` directly.
  const role = sessionUser.role as unknown as Role
  if (role !== 'ISSUER') redirect('/dashboard')

  const carrierId = getCarrierId({ carrierId: sessionUser.organizationId })

  const me = await db.user.findUnique({
    where: { id: sessionUser.id },
    select: { branchId: true },
  })
  if (!me?.branchId) redirect('/dashboard')

  const branches = await db.branch.findMany({
    where: { carrierId, id: { not: me.branchId } },
    select: { id: true, name: true, city: { select: { name: true } } },
    orderBy: { name: 'asc' },
  })

  // Card 22, flow gap step 1: own-branch REGISTERED waybills waiting for the «ارسال شد» action
  // that moves them to IN_TRANSIT — the missing link between this page and card 9/21's
  // distribution page, which only ever sees AWAITING_DISTRIBUTION.
  const pendingDispatch = await db.waybill.findMany({
    where: { carrierId, originBranchId: me.branchId, status: 'REGISTERED' },
    orderBy: { issuedAt: 'asc' },
    select: {
      id: true,
      number: true,
      senderName: true,
      cargoDescription: true,
      pieces: true,
      destBranch: { select: { name: true, city: { select: { name: true } } } },
    },
  })

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>صدور بارنامه</ToolbarTitle>
            <p className="text-sm text-muted-foreground">ثبت بارنامه‌ی جدید از شعبه‌ی شما و چاپ نسخه‌ی A5</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      {pendingDispatch.length > 0 ? (
        <Container>
          <h3 className="text-base font-semibold text-mono mb-3">در انتظار ارسال</h3>
          <PendingDispatchList waybills={pendingDispatch} />
        </Container>
      ) : null}
      <Container>
        <WaybillForm branches={branches} />
      </Container>
    </>
  )
}
