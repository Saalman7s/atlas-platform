import { ForbiddenException } from '@nestjs/common';

/**
 * 403 — no `AiRouteGrant` row matched. Per the card: never fall through to a
 * default route when a grant is missing; this is the only outcome.
 */
export class RouteNotAllowedException extends ForbiddenException {
  constructor(reason?: string) {
    super({ error: 'route_not_allowed', reason });
  }
}
