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
// Card ۶۳ adds section (ز): the linux-user gate. `db.membership.findUnique`
// is stubbed in the same in-process style as `db.staffAiAccess.findFirst`
// in section (ه) — the gate's logic is what we're testing, not Prisma.
//
//   node_modules/.bin/tsx lib/ai/__checks__/route-one-access.check.ts
import { AiRoute, WorkspaceRole, db } from '@/lib/db'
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

  // (ه) card ۴۳ — SMO-M13's independent verify, attack d: a grant for
  // `(station: "pool", route: OLLAMA)` must NOT unlock route ۱
  // (`CLAUDE_CODE_OWNER`). Exercised with no real Postgres connection by
  // stubbing `db.staffAiAccess.findFirst` to behave like the real
  // `WHERE … AND route = $n` column constraint would: it only "finds" the
  // row when the query's `where.route` matches the grant's actual stored
  // route. If `assertStationAllowed` ever regressed to matching on
  // `station` alone (this card's exact bug), this stub would return the
  // row for ANY route and the check below would catch it immediately.
  const fakeMembershipId = 'card43-ollama-pool-member'
  const originalFindFirst = db.staffAiAccess.findFirst.bind(db.staffAiAccess)
  let capturedWhere: Record<string, unknown> | undefined
  // @ts-expect-error — intentional in-process stub, restored right after use
  db.staffAiAccess.findFirst = async (args: { where?: Record<string, unknown> }) => {
    capturedWhere = args?.where
    const storedRoute = AiRoute.OLLAMA // the only row that actually exists for this member
    if (args?.where?.route !== undefined && args.where.route !== storedRoute) return null
    if (args?.where?.route === storedRoute) return { id: 'card43-ollama-pool-grant' }
    return { id: 'card43-ollama-pool-grant' } // old, buggy shape: no `route` filter at all
  }
  try {
    const ollamaGrantOnPool = await requireRouteOneAccess(
      { id: fakeMembershipId, role: WorkspaceRole.MEMBER },
      'pool',
    )
    check(
      'MEMBER with a (pool, OLLAMA) grant → route ۱ gate rejects it',
      ollamaGrantOnPool.ok === false,
      JSON.stringify(ollamaGrantOnPool),
    )
    check(
      'assertStationAllowed queries by route, not station alone',
      capturedWhere?.route === AiRoute.CLAUDE_CODE_OWNER,
      JSON.stringify(capturedWhere),
    )
  } finally {
    db.staffAiAccess.findFirst = originalFindFirst
  }

  // ── (ز) Card ۶۳: linux-user gate ──────────────────────────────────────
  // All cases exercised TWICE: once with the gate active (env set) and once
  // with it off (env unset) to prove backward-compat.
  //
  // The gate reads `User.linuxUser` from DB via `db.membership.findUnique`.
  // We stub that call here exactly as (ه) stubs `db.staffAiAccess.findFirst`
  // — we're testing the gate's decision logic, not Prisma connectivity.
  //
  // Mapping used: saeed=saeed, redman=saeed, zeynali=saeed, tech01=tech01
  // (matches the env value set in DESIGN-PERUSER.md §۱ example).
  const GATE_ENV = 'saeed=saeed,redman=saeed,zeynali=saeed,tech01=tech01'

  // Stub db.membership.findUnique to return a configurable linuxUser.
  // The real Prisma call path is:
  //   db.membership.findUnique({ where: { id }, select: { user: { select: { linuxUser: true } } } })
  // The stub ignores where.id and returns whatever linuxUser we configure.
  type MembershipFindUniqueArgs = { where?: { id?: string }; select?: unknown }
  const originalMembershipFindUnique = db.membership.findUnique.bind(db.membership)

  async function withLinuxUserStub<T>(
    linuxUser: string | null,
    fn: () => Promise<T>,
  ): Promise<T> {
    // @ts-expect-error — intentional in-process stub, restored right after use
    db.membership.findUnique = async (_args: MembershipFindUniqueArgs) => {
      if (linuxUser === null) return null
      return { user: { linuxUser } }
    }
    try {
      return await fn()
    } finally {
      db.membership.findUnique = originalMembershipFindUnique
    }
  }

  // ── (ז-۱) gate ACTIVE ───────────────────────────────────────────────
  process.env.SMART_ORG_STATION_LINUX_USERS = GATE_ENV

  // Case 1: linuxUser='saeed' + station 'tech01' ⇒ REJECT, even for OWNER
  // (decision ۲۰-پ: owner runs code as their own linux user, not tech01's).
  const ownerSaeedTech01 = await withLinuxUserStub('saeed', () =>
    requireRouteOneAccess({ id: 'owner-1', role: WorkspaceRole.OWNER }, 'tech01'),
  )
  check(
    '(ز-۱) gate active: OWNER, linuxUser=saeed, station=tech01 → REJECT',
    ownerSaeedTech01.ok === false && ownerSaeedTech01.station === 'tech01',
    JSON.stringify(ownerSaeedTech01),
  )

  // Case 2: linuxUser='tech01' + station 'tech01' ⇒ ACCEPT (match).
  const tech01Tech01 = await withLinuxUserStub('tech01', () =>
    requireRouteOneAccess({ id: 'tech01-member', role: WorkspaceRole.OWNER }, 'tech01'),
  )
  check(
    '(ז-۲) gate active: OWNER, linuxUser=tech01, station=tech01 → ACCEPT',
    tech01Tech01.ok === true && tech01Tech01.station === 'tech01',
    JSON.stringify(tech01Tech01),
  )

  // Case 3: linuxUser='saeed' + station 'redman' ⇒ ACCEPT (n→1: redman→saeed).
  const saeedRedman = await withLinuxUserStub('saeed', () =>
    requireRouteOneAccess({ id: 'owner-1', role: WorkspaceRole.OWNER }, 'redman'),
  )
  check(
    '(ז-۳) gate active: OWNER, linuxUser=saeed, station=redman → ACCEPT (n→1 mapping)',
    saeedRedman.ok === true && saeedRedman.station === 'redman',
    JSON.stringify(saeedRedman),
  )

  // Case 4: linuxUser=null (no device) + station 'saeed' ⇒ REJECT.
  const nullLinuxSaeedStation = await withLinuxUserStub(null, () =>
    requireRouteOneAccess({ id: 'no-device-member', role: WorkspaceRole.MEMBER }, 'saeed'),
  )
  check(
    '(ז-۴) gate active: linuxUser=null, station=saeed → REJECT (no device)',
    nullLinuxSaeedStation.ok === false && nullLinuxSaeedStation.station === 'saeed',
    JSON.stringify(nullLinuxSaeedStation),
  )

  // Case 5: station 'qqq' (not in mapping) ⇒ REJECT (fail closed, not open).
  const unknownStation = await withLinuxUserStub('saeed', () =>
    requireRouteOneAccess({ id: 'owner-1', role: WorkspaceRole.OWNER }, 'qqq'),
  )
  check(
    '(ז-۵) gate active: station qqq (not in map) → REJECT (fail closed)',
    unknownStation.ok === false && unknownStation.station === 'qqq',
    JSON.stringify(unknownStation),
  )

  // Case 6: station 'pool' ⇒ gate NOT applied (gateway picks real station).
  // For non-OWNER with no membership this still fails on the grant check —
  // we test OWNER here to isolate "gate skipped for pool".
  const poolStationOwner = await withLinuxUserStub(null, () =>
    requireRouteOneAccess({ id: 'owner-1', role: WorkspaceRole.OWNER }, 'pool'),
  )
  check(
    '(ז-۶) gate active: OWNER, station=pool → ACCEPT (gate not applied to pool)',
    poolStationOwner.ok === true && poolStationOwner.station === 'pool',
    JSON.stringify(poolStationOwner),
  )

  // ── (ז-۷) gate OFF (env unset) ⇒ backward-compat: same as before card ۶۳
  delete process.env.SMART_ORG_STATION_LINUX_USERS

  // 7a: OWNER + mismatched station ⇒ ok (gate is off, OWNER always passes).
  const ownerGateOff = await withLinuxUserStub(null, () =>
    requireRouteOneAccess({ id: 'owner-1', role: WorkspaceRole.OWNER }, 'tech01'),
  )
  check(
    '(ז-۷a) gate off: OWNER + any station → ACCEPT (no regression)',
    ownerGateOff.ok === true,
    JSON.stringify(ownerGateOff),
  )

  // 7b: linuxUser=null + named station ⇒ ok (gate is off — no device check).
  // Use no membershipId so we don't need a DB call for the grant check.
  const nullLinuxGateOff = await withLinuxUserStub(null, () =>
    requireRouteOneAccess({ id: 'owner-2', role: WorkspaceRole.OWNER }, 'saeed'),
  )
  check(
    '(ז-۷b) gate off: linuxUser=null, station=saeed → ACCEPT for OWNER (no regression)',
    nullLinuxGateOff.ok === true,
    JSON.stringify(nullLinuxGateOff),
  )

  // 7c: unmapped station ⇒ ok for OWNER (gate is off).
  const unmappedGateOff = await withLinuxUserStub('saeed', () =>
    requireRouteOneAccess({ id: 'owner-1', role: WorkspaceRole.OWNER }, 'qqq'),
  )
  check(
    '(ז-۷c) gate off: unmapped station → ACCEPT for OWNER (no regression)',
    unmappedGateOff.ok === true,
    JSON.stringify(unmappedGateOff),
  )
  // ── end card ۶۳ section ────────────────────────────────────────────────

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
