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
 * 🔴 `CLAUDE_CODE_OWNER` resolves ONLY when `subjectRef === AI_HUB_OWNER_SUBJECT`
 * (env). This is a subscription-licence constraint, not a commercial
 * setting — the underlying Claude Code subscription is licensed to one
 * person, so no admin UI may ever be able to hand this route to anyone
 * else. A grant row naming a different subject for this route is treated
 * as if it did not exist (filtered out below, not merely rejected after
 * being selected — so it can never accidentally win over some other
 * candidate either). If `AI_HUB_OWNER_SUBJECT` is unset, the route is
 * unavailable to EVERYONE, never "available to everyone".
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
      this.pickGrant(this.filterOwnerRoute(subjectGrants, subjectRef), requestedRoute) ??
      this.pickGrant(this.filterOwnerRoute(workspaceGrants, subjectRef), requestedRoute);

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

  private isOwnerSubject(subjectRef: string | null): boolean {
    const owner = process.env['AI_HUB_OWNER_SUBJECT'];
    return Boolean(owner) && subjectRef === owner;
  }

  private filterOwnerRoute(grants: AiRouteGrant[], subjectRef: string | null): AiRouteGrant[] {
    return grants.filter((g) => g.route !== AiRoute.CLAUDE_CODE_OWNER || this.isOwnerSubject(subjectRef));
  }

  private pickGrant(grants: AiRouteGrant[], requestedRoute?: AiRoute): AiRouteGrant | null {
    if (requestedRoute) {
      return grants.find((g) => g.route === requestedRoute) ?? null;
    }
    return grants.find((g) => g.isDefault) ?? grants[0] ?? null;
  }
}
