// lib/ai/__checks__/route-one-access.check.ts — card ۴۱'s acceptance check
// (۵): "a __checks__ with no DB, for the decision logic." Exercises
// `resolveRouteOneStation` and `requireRouteOneAccess`'s OWNER/no-membership
// branches only — both return without ever reaching `db.staffAiAccess`
// (OWNER short-circuits before the grant lookup; a missing `membership.id`
// short-circuits the `&&` before the `await` is even evaluated). The real
// grant-row branch (an actual MEMBER with/without an active `StaffAiAccess`
// row) is exercised end-to-end over HTTP in this card's acceptance test
// rows ۱–۴, not here — faking a DB result for that branch would just be
// testing the fake, not the gate.
//
//   node_modules/.bin/tsx lib/ai/__checks__/route-one-access.check.ts
import { WorkspaceRole } from '@/lib/db'
import { resolveRouteOneStation, requireRouteOneAccess } from '../staff-access'

let failed = false

function check(label: string, condition: boolean, detail?: string) {
  if (condition) {
    console.log(`PASS — ${label}`)
  } else {
    failed = true
    console.log(`FAIL — ${label}${detail ? ` (${detail})` : ''}`)
  }
}

async function main() {
  // (الف) the card ۴۱ default: no/blank station ⇒ "pool", never "skip".
  check('resolveRouteOneStation(undefined) → pool', resolveRouteOneStation(undefined) === 'pool')
  check('resolveRouteOneStation(null) → pool', resolveRouteOneStation(null) === 'pool')
  check('resolveRouteOneStation("") → pool', resolveRouteOneStation('') === 'pool')
  check('resolveRouteOneStation("   ") → pool', resolveRouteOneStation('   ') === 'pool')
  check(
    'resolveRouteOneStation(" saeed ") → saeed (trimmed, not re-mapped)',
    resolveRouteOneStation(' saeed ') === 'saeed',
  )

  // (ب) OWNER is exempt and never touches the DB, with or without a
  // station — "OWNER بی‌تغییر" (card's own rule), proven by the fact this
  // call resolves at all without a Prisma connection in this DB-less check.
  const ownerNoStation = await requireRouteOneAccess({ id: 'owner-1', role: WorkspaceRole.OWNER }, null)
  check(
    'OWNER, no station → ok, defaulted to pool (never gated)',
    ownerNoStation.ok === true && ownerNoStation.station === 'pool',
    JSON.stringify(ownerNoStation),
  )
  const ownerWithStation = await requireRouteOneAccess({ id: 'owner-1', role: WorkspaceRole.OWNER }, 'saeed')
  check(
    'OWNER, explicit station → ok, station unchanged (never gated)',
    ownerWithStation.ok === true && ownerWithStation.station === 'saeed',
    JSON.stringify(ownerWithStation),
  )

  // (ج) 🔴 card ۴۱'s own bug, in miniature: a non-OWNER with NO station in
  // the request must still be GATED, not waved through. A session with no
  // `membershipId` at all can never pass (fails closed before any DB call).
  const memberNoStationNoMembership = await requireRouteOneAccess({ id: undefined, role: WorkspaceRole.MEMBER }, null)
  check(
    'MEMBER, no station, no membershipId → not ok (fails closed, no DB call possible)',
    memberNoStationNoMembership.ok === false && memberNoStationNoMembership.station === 'pool',
    JSON.stringify(memberNoStationNoMembership),
  )
  const memberWithStationNoMembership = await requireRouteOneAccess(
    { id: undefined, role: WorkspaceRole.MEMBER },
    'saeed',
  )
  check(
    'MEMBER, explicit station, no membershipId → not ok (fails closed, no DB call possible)',
    memberWithStationNoMembership.ok === false && memberWithStationNoMembership.station === 'saeed',
    JSON.stringify(memberWithStationNoMembership),
  )

  // (د) role defaults to MEMBER (the safer default) when the caller's own
  // role field is itself missing — never silently treated as OWNER.
  const noRole = await requireRouteOneAccess({ id: undefined, role: undefined }, null)
  check(
    'missing role defaults to MEMBER, not OWNER → not ok',
    noRole.ok === false,
    JSON.stringify(noRole),
  )

  if (failed) {
    console.error('\nroute-one-access.check.ts: at least one case FAILED')
    process.exit(1)
  }
  console.log('\nroute-one-access.check.ts: all cases PASS')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
