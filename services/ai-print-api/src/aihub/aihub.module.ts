import { Module } from '@nestjs/common';
import { MeteringModule } from '../metering/metering.module';
import { RoutingModule } from './routing/routing.module';
import { GenerateModule } from './generate/generate.module';
import { ChatModule } from './chat/chat.module';
import { ClaudeRunnerAdapterModule } from './adapters/claude-runner/claude-runner-adapter.module';
import { OllamaAdapterModule } from './adapters/ollama/ollama-adapter.module';
import { StationsModule } from './stations/stations.module';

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
 *
 * Card ۷ added `ClaudeRunnerAdapterModule` — route ۱'s real adapter. Unlike
 * `FakeAdapterModule` (owned by `GenerateModule`) this one has no single
 * controller-owning module to live inside (both `GenerateModule` and
 * `ChatModule` resolve route ۱ through the shared `AiHubAdapterRegistry`),
 * so it is imported here directly instead — still exactly one line.
 *
 * Card ۱۲ added `OllamaAdapterModule` the same way — route ۳'s real
 * adapter, declining to register when `OLLAMA_BASE_URL` is unset (ت۱۷:
 * Ollama is a config, not a prerequisite).
 *
 * Card ۳۵ added `StationsModule` — NOT part of the adapter transfer chain
 * above (it owns no `AiHubAdapter`), but following the exact same "one
 * import line" rule: `@Global()` (see `stations.module.ts`'s own doc
 * comment), so `ChatModule`/`GenerateModule` — card ۳۵'s OTHER owned files
 * — can constructor-inject `StationPoolService` without either module
 * needing its own edit, the same way both already use
 * `AiHubAdapterRegistryModule` without re-declaring it.
 */
@Module({
  imports: [
    MeteringModule,
    RoutingModule,
    GenerateModule,
    ChatModule,
    ClaudeRunnerAdapterModule,
    OllamaAdapterModule,
    StationsModule,
  ],
  exports: [MeteringModule, RoutingModule, GenerateModule, ChatModule],
})
export class AiHubModule {}
