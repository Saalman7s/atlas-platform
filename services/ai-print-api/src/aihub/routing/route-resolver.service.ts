import { Injectable } from '@nestjs/common';
import { AiRoute, AiRouteGrant } from '@prisma/ai-print-client';
import { PrismaService } from '../../prisma/prisma.service';
import { RouteNotAllowedException } from './route-not-allowed.exception';
import { ResolveRouteInput, ResolvedRoute } from './routing.types';

/**
 * Resolves which `AiRoute` a (tenant, subject) is allowed to use.
 *
 * Rule (CHAT_GATEWAY_PLAN.md §۲ / data-model-extraction.md §۸-۴): a matching
 * `AiRouteGrant` with `subjectRef = <user>` wins; else the workspace-default
 * row (`subjectRef IS NULL`); else reject with `route_not_allowed` — NEVER
 * fall through to a default route when no row matches.
 *
 * 🔴 `CLAUDE_CODE_OWNER` resolves when EITHER `subjectRef === AI_HUB_OWNER_SUBJECT`
 * (env — unchanged, still the subscription-licence constraint: the underlying
 * Claude Code subscription is licensed to one person, so no admin UI may
 * ever be able to hand this route to anyone else) OR `tenantId` is one of
 * `AI_HUB_HOME_TENANT_IDS` (env, card ۳۳ — staff-access/DESIGN.md §۳: Saeed's
 * own org, lifted for the pilot by the SMO-M11 decision; tenants OUTSIDE
 * this list, i.e. every externally-sold atlas-ai/ex-ai-print tenant, are
 * completely unaffected and still get the owner-only rule). A grant row
 * naming a route-۱ subject/tenant combination that fails BOTH checks is
 * treated as if it did not exist (filtered out below, not merely rejected
 * after being selected — so it can never accidentally win over some other
 * candidate either). If both envs are unset, the route is unavailable to
 * EVERYONE, never "available to everyone" — the safe default is today's
 * behaviour.
 */
@Injectable()
export class RouteResolverService {
  constructor(private readonly prisma: PrismaService) {}

  async resolveRoute(input: ResolveRouteInput): Promise<ResolvedRoute> {
    const { tenantId, requestedRoute } = input;
    const subjectRef = input.subjectRef ?? null;

    const subjectGrants = subjectRef
      ? await this.prisma.aiRouteGrant.findMany({ where: { tenantId, subjectRef, isActive: true } })
      : [];
    const workspaceGrants = await this.prisma.aiRouteGrant.findMany({
      where: { tenantId, subjectRef: null, isActive: true },
    });

    const candidate =
      this.pickGrant(this.filterOwnerRoute(subjectGrants, subjectRef, tenantId), requestedRoute) ??
      this.pickGrant(this.filterOwnerRoute(workspaceGrants, subjectRef, tenantId), requestedRoute);

    if (!candidate) {
      throw new RouteNotAllowedException(
        requestedRoute
          ? `no active grant for route ${requestedRoute}`
          : 'no active grant for this subject or workspace default',
      );
    }

    return {
      route: candidate.route,
      grantId: candidate.id,
      isDefault: candidate.isDefault,
      model: candidate.model,
    };
  }

  private filterOwnerRoute(grants: AiRouteGrant[], subjectRef: string | null, tenantId: string): AiRouteGrant[] {
    return grants.filter((g) => g.route !== AiRoute.CLAUDE_CODE_OWNER || isOwnerRouteAllowed(subjectRef, tenantId));
  }

  private pickGrant(grants: AiRouteGrant[], requestedRoute?: AiRoute): AiRouteGrant | null {
    if (requestedRoute) {
      return grants.find((g) => g.route === requestedRoute) ?? null;
    }
    return grants.find((g) => g.isDefault) ?? grants[0] ?? null;
  }
}

/**
 * 🔴 ONE module, TWO consumers (card ۳۳'s explicit `must:`): this exact
 * function is called from `filterOwnerRoute` above AND from
 * `MeteringService.assertOwnerRouteSubject` (the independent
 * defense-in-depth check at `metering.service.ts` — card ۳'s deliberate
 * redundancy). Two copies of this predicate would drift the day someone
 * changes one and forgets the other, exactly the failure card ۳۳ warns
 * about — so it is exported here, not re-implemented there.
 *
 * `AI_HUB_OWNER_SUBJECT` and `AI_HUB_HOME_TENANT_IDS` are each read fresh
 * (not cached) so a test or a runtime env change takes effect immediately,
 * and each is safe-by-default: unset/empty ⇒ that half of the check never
 * passes, never "passes for everyone".
 */
export function isOwnerRouteAllowed(subjectRef: string | null | undefined, tenantId: string | null | undefined): boolean {
  return isOwnerSubject(subjectRef) || isHomeTenant(tenantId);
}

export function isOwnerSubject(subjectRef: string | null | undefined): boolean {
  const owner = process.env['AI_HUB_OWNER_SUBJECT'];
  return Boolean(owner) && subjectRef === owner;
}

/**
 * Saeed's own org, during the pilot (staff-access/DESIGN.md §۳). Reads
 * ONLY the env — never a DB column, never a UI setting (§۳'s three reasons:
 * a future UI or a bad seed can flip a data row, never an env; "home org"
 * is a deployment fact, not a commercial setting; empty/unset ⇒ today's
 * owner-only behaviour, the safe default).
 */
export function isHomeTenant(tenantId: string | null | undefined): boolean {
  if (!tenantId) {
    return false;
  }
  return parseHomeTenantIds(process.env['AI_HUB_HOME_TENANT_IDS']).has(tenantId);
}

/**
 * Resilient parse of `AI_HUB_HOME_TENANT_IDS` (comma-separated `Tenant.id`s):
 * trims whitespace around each id and drops empty segments (a stray
 * trailing comma, a blank entry from a bad edit) — never throws, never lets
 * a malformed value fall through as a false match (an empty string is
 * filtered out, so `tenantId: ''`/`null` can never accidentally match a
 * blank segment).
 */
export function parseHomeTenantIds(raw: string | undefined | null): Set<string> {
  return new Set(
    (raw ?? '')
      .split(',')
      .map((id) => id.trim())
      .filter((id) => id.length > 0),
  );
}
