import { Module } from '@nestjs/common';
import { MeteringModule } from '../metering/metering.module';
import { RoutingModule } from './routing/routing.module';
import { GenerateModule } from './generate/generate.module';
import { ChatModule } from './chat/chat.module';

/**
 * Integration point for the ai-hub transfer chain (SMO-M4 chat pack): card ۳
 * creates this module and registers it in app.module.ts ONCE; ownership then
 * passes ۳ → ۴ → ۵ → ۷ → ۱۱ → ۱۲, each card only after the previous one has
 * committed. Every adapter ships its own Nest module contributing to the
 * `AiHubAdapterRegistry` runtime registry (see `adapters/contract.ts` for
 * why this is a registry and not a literal multi-provider token) — no card
 * here edits another card's adapter file, and nothing but this chain
 * touches app.module.ts for ai-hub.
 *
 * Card ۴ added `GenerateModule` — one line, per the chain's own rule. It
 * internally imports the (`@Global()`) adapter registry and the fake
 * adapter, so no further import is needed here for either of those.
 *
 * Card ۵ added `ChatModule` the same way — one import line, `POST /v1/chat`
 * (SSE). It reuses `GenerateModule`'s already-registered fake adapter
 * through the same global registry; it does not import `FakeAdapterModule`
 * itself.
 */
@Module({
  imports: [MeteringModule, RoutingModule, GenerateModule, ChatModule],
  exports: [MeteringModule, RoutingModule, GenerateModule, ChatModule],
})
export class AiHubModule {}
