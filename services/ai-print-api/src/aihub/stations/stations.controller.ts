import { Controller, Get, UseGuards } from '@nestjs/common';
import { TenantAuthGuard } from '../../auth/tenant-auth.guard';
import { StationPoolService } from './station-pool.service';
import { StationStatusDto } from './station-pool.types';

/**
 * `GET /v1/stations` (card ۳۵'s `must:`) — same `@Controller('v1')` /
 * no-global-prefix convention as `GenerateController`/`ChatController`.
 * Read-only diagnostics for the pool's current state; the "مدیر کارسپاری"
 * this feeds is a later, separate build (DESIGN.md §۳ — not this card).
 *
 * Gated by the same `TenantAuthGuard` as every other ai-hub route, even
 * though it reports no tenant-specific data — card ۳۵ did not specify an
 * auth posture for this endpoint, and "read-only, no auth" would be the
 * weaker default for an endpoint that reveals runner topology and current
 * cooldown reasons to anyone who can reach the gateway's port.
 */
@Controller('v1')
export class StationsController {
  constructor(private readonly stationPool: StationPoolService) {}

  @UseGuards(TenantAuthGuard)
  @Get('stations')
  async list(): Promise<StationStatusDto[]> {
    return this.stationPool.listStatuses();
  }
}
