import { Module } from '@nestjs/common';
import { MeteringModule } from '../metering/metering.module';
import { RoutingModule } from './routing/routing.module';

/**
 * Integration point for the ai-hub transfer chain (SMO-M4 chat pack): card ۳
 * creates this module and registers it in app.module.ts ONCE; ownership then
 * passes ۳ → ۴ → ۵ → ۷ → ۱۱ → ۱۲, each card only after the previous one has
 * committed. Every adapter ships its own Nest module contributing to the
 * `AI_HUB_ADAPTERS` multi-provider token (card ۴ onward) — no card here
 * edits another card's adapter file, and nothing but this chain touches
 * app.module.ts for ai-hub.
 */
@Module({
  imports: [MeteringModule, RoutingModule],
  exports: [MeteringModule, RoutingModule],
})
export class AiHubModule {}
