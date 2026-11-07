// lib/ai/staff-access.ts — card ۱۷. Per-person station/route assignment
// (`StaffAiAccess`) for the brief's own done-criterion: «سعید برای هر نفر
// سشن و دسترسی را از پنل تعیین می‌کند و آن نفر فقط همان را می‌بیند». This
// module is the single place that reads/validates that table — the API
// routes (`app/api/staff-access/**`, `app/api/chat/stations/route.ts`) and,
// later, conversation creation (`app/api/chat/route.ts` — not this card's
// path; see the doc comment on `assertStationAllowed`) all call into it
// instead of querying `db.staffAiAccess` ad hoc.
import { db, AiRoute, WorkspaceRole } from '@/lib/db'
import { isKnownClaudeStation, isLinuxUserGateActive, getStationLinuxUser } from './stations'
import { getWorkspaceAiTenant } from './workspace-link'
import { resolveChatRoute } from './hub-client'

/** The station-pool's reserved id (`station-pool/DESIGN.md` §۱ decision ۲):
 * assigning "pool" to a person means the gateway itself picks the real
 * station, and that real station's name is never shown in their UI.
 * Deliberately not in `getConfiguredClaudeStations()` — it is not a real
 * station and must never be injected into `SMART_ORG_CLAUDE_STATIONS`. */
export const POOL_STATION_ID = 'pool'

/** `station` validation shared by every write path: a configured Claude
 * station OR exactly the reserved pool id — never anything else, so a typo
 * can't silently create a grant for a station that will never match
 * anything real. */
export function isValidStaffStation(station: string): boolean {
  return station === POOL_STATION_ID || isKnownClaudeStation(station)
}

/** `route` validation shared by every write path. */
export function isValidAiRoute(route: string): route is AiRoute {
  return (Object.values(AiRoute) as string[]).includes(route)
}

/**
 * Card ۱۷'s S6/S8 enforcement point for conversation creation, generalised
 * by card ۴۳ to the `(station, route)` PAIR — `station` alone used to be
 * enough to match a grant (`findFirst({ where: { membershipId, station,
 * revokedAt: null } })`), which is exactly SMO-M13's independent verify
 * finding (attack d): a grant created for `(station: "pool", route:
 * OLLAMA)` — route ۳, no cost, no `CLAUDE_CODE_OWNER` access intended —
 * still matched this query by `station` alone and silently unlocked route
 * ۱ for free. The schema comment on `StaffAiAccess.route` is explicit that
 * station/route/cap are three independent columns; this function must
 * require all the caller actually asked for, not just the one column it
 * used to check. `OWNER`'s behaviour is unchanged (today's rule: the
 * workspace owner isn't gated by any grant table) — everyone else needs an
 * active (`revokedAt: null`) `StaffAiAccess` row naming this exact
 * `(station, route)` pair.
 *
 * Wired into `app/api/chat/route.ts` AND `app/api/chat/[id]/messages/route.ts`
 * via `requireRouteOneAccess` below (card ۴۱) — never call this directly
 * from a route handler; `requireRouteOneAccess` is the one place that also
 * applies the "no station given" default, which is exactly the gap card ۴۱
 * fixes. Any future route-۲/۳ gate that ever needs a station-scoped grant
 * calls this same function with ITS OWN `route`, never `CLAUDE_CODE_OWNER`
 * hardcoded here.
 */
export async function assertStationAllowed(
  membership: { id: string; role: WorkspaceRole },
  station: string,
  route: AiRoute,
): Promise<boolean> {
  if (membership.role === WorkspaceRole.OWNER) return true

  const grant = await db.staffAiAccess.findFirst({
    where: { membershipId: membership.id, station, route, revokedAt: null },
    select: { id: true },
  })
  return grant !== null
}

/**
 * Card ۴۱: the request/conversation's `station` field, defaulted — never
 * left empty. A missing or blank station means "use the pool" (card ۳۶'s
 * own UI default), it must NEVER mean "skip the grant check" — that
 * `&& station` shortcut in `route.ts` was exactly this card's hole (a
 * MEMBER with zero `StaffAiAccess` rows got route ۱ for free by simply not
 * sending a `station`). Pure, no DB — covered by `__checks__/route-one-access.check.ts`.
 */
export function resolveRouteOneStation(requestedStation: string | null | undefined): string {
  const trimmed = requestedStation?.trim()
  return trimmed ? trimmed : POOL_STATION_ID
}

/**
 * Card ۴۱'s single gate for "may this member talk to route ۱
 * (`CLAUDE_CODE_OWNER`) as station X, right now?" — the one function both
 * `POST /api/chat` (new conversation) and `POST /api/chat/[id]/messages`
 * (every send, so a revoke takes effect on the very next message, not only
 * at creation) call, instead of each re-deriving the "no station ⇒ pool,
 * never ⇒ skip" default on its own. `membership.id` missing (a session
 * with no `Membership` row, e.g. a stray non-OWNER with no workspace link)
 * never reaches the DB — `false` immediately, same fail-closed shape as
 * `assertStationAllowed`'s own OWNER-only shortcut. Card ۴۳: this is route
 * ۱'s own caller, so it is the one place that pins `route:
 * AiRoute.CLAUDE_CODE_OWNER` explicitly — a grant for the same station
 * under any other route (e.g. `OLLAMA`) must never satisfy this gate.
 */
export async function requireRouteOneAccess(
  membership: { id?: string | null; role?: WorkspaceRole },
  requestedStation: string | null | undefined,
): Promise<{ ok: boolean; station: string }> {
  const station = resolveRouteOneStation(requestedStation)
  const role = membership.role ?? WorkspaceRole.MEMBER

  // ── Card ۶۳: linux-user gate ─────────────────────────────────────────
  // Runs BEFORE the OWNER early-return — decision ۲۰-پ: the owner runs
  // code as their own linux user; cross-user route ۱ access is not
  // allowed even for OWNER. Gate is entirely off when the env var is
  // unset, preserving today's behaviour for deployments that have not yet
  // added it (backward-compat requirement).
  if (isLinuxUserGateActive() && station !== POOL_STATION_ID) {
    // pool: gate not applied here — the gateway resolves the real station
    // at forwarding time and this app does not know which one it will
    // pick. Restricting pool membership to a linux user is a future card
    // (noted in the card ۶۳ report).

    const stationLinuxUser = getStationLinuxUser(station)
    // Station not in the mapping ⇒ reject. "No mapping" means the station
    // was added to SMART_ORG_CLAUDE_STATIONS without registering its linux
    // user, which is an unsafe default — fail closed, not open.
    if (stationLinuxUser === null) return { ok: false, station }

    // Read the requesting user's linux username from DB via their
    // membership row. Not stored in session/JWT by design (card ۶۰) —
    // always a fresh DB read so a stale session cannot bypass a change.
    const linuxUser = membership.id
      ? await db.membership
          .findUnique({
            where: { id: membership.id },
            select: { user: { select: { linuxUser: true } } },
          })
          .then((m) => m?.user?.linuxUser ?? null)
      : null

    // No device assigned (linuxUser === null) ⇒ reject for any named
    // station.
    if (linuxUser === null) return { ok: false, station }

    // Linux-user mismatch ⇒ reject, even for OWNER (decision ۲۰-پ: the
    // only place OWNER is MORE restricted than before this card — and it
    // is intentional).
    if (linuxUser !== stationLinuxUser) return { ok: false, station }
  }
  // ── end linux-user gate ──────────────────────────────────────────────

  if (role === WorkspaceRole.OWNER) return { ok: true, station }
  const ok =
    !!membership.id &&
    (await assertStationAllowed({ id: membership.id, role }, station, AiRoute.CLAUDE_CODE_OWNER))
  return { ok, station }
}

/**
 * The stations a non-owner member is actually allowed to see in the picker
 * — `GET /api/chat/stations`'s (a) rule. Returns the raw `station` strings
 * from active grants (may include `"pool"`); the caller decides how to
 * render that against `getConfiguredClaudeStations()`.
 */
export async function getActiveStationGrants(membershipId: string): Promise<string[]> {
  const rows = await db.staffAiAccess.findMany({
    where: { membershipId, revokedAt: null },
    select: { station: true },
  })
  return rows.map((r) => r.station)
}

/**
 * Probes whether route ۱ (`CLAUDE_CODE_OWNER`) is ACTUALLY live for a given
 * member right now, by asking the gateway to resolve that exact route for
 * them (`estimateOnly`, no `UsageRecord` written — same no-side-effect call
 * `app/api/chat/stations/route.ts` already makes). This is the real truth,
 * not a guess from an env flag mirrored by hand: the gateway's own
 * `AI_HUB_HOME_TENANT_IDS` lives in a different service's `.env`
 * (`services/ai-print-api/.env`) that this app cannot read, and a second
 * copy of that value here would drift from the real one the first time
 * either is edited alone. `null` means "couldn't tell" (no AI tenant link
 * for this workspace at all) — the dialog treats that the same as `false`
 * (not live), never the same as `true`.
 */
export async function probeOwnerRouteLive(
  workspaceId: string,
  subjectUserId: string,
): Promise<boolean> {
  try {
    const link = await getWorkspaceAiTenant(workspaceId)
    if (!link) return false

    const resolved = await resolveChatRoute(
      { token: link.token, workspaceId, subjectRef: subjectUserId },
      { requestedRoute: AiRoute.CLAUDE_CODE_OWNER },
    )
    return resolved.ok && resolved.value.route === AiRoute.CLAUDE_CODE_OWNER
  } catch {
    // Gateway unreachable — never let an admin's grant/revoke action 500
    // just because this best-effort probe failed. "Not confirmed live" is
    // the safe answer, same as `getWorkspaceAiTenant` returning null.
    return false
  }
}
