import { Logger, Module, OnModuleInit } from '@nestjs/common';
import { AiHubAdapterRegistry, AiHubAdapterRegistryModule } from '../contract';
import { ClaudeRunnerAdapter, ClaudeRunnerAdapterOptions } from './claude-runner.adapter';

const logger = new Logger('ClaudeRunnerAdapterModule');

/**
 * Decides whether route ۱'s real adapter registers at all.
 *
 * Card ۷'s explicit rule: refuse to register — not "register and fail on
 * the first call" — when `CLAUDE_RUNNER_URL` or `CLAUDE_RUNNER_TOKEN` is
 * unset, so a misconfigured install can never silently offer route ۱. With
 * no adapter registered, `AiHubAdapterRegistry.resolveForRoute(CLAUDE_CODE_OWNER)`
 * returns `undefined`, which `ChatService`/`GenerateService` already map to
 * `502 no ai-hub adapter registered` — never a 500, and nothing about the
 * runner (its URL, let alone its token) appears in that response.
 *
 * 🔴 Read lazily inside a function, NOT as a module-level `const` — same
 * reasoning `adapters/fake/fake.adapter.ts`'s `getFakeStreamDelayMs()`
 * documents: a module-level binding is evaluated at `require()` time,
 * before `main.ts`'s `loadEnvironmentVariables()` has run, and would
 * therefore always see `undefined` regardless of what `.env` says.
 */
export function readClaudeRunnerConfig(): ClaudeRunnerAdapterOptions | null {
  const runnerUrl = process.env['CLAUDE_RUNNER_URL'];
  const runnerToken = process.env['CLAUDE_RUNNER_TOKEN'];
  if (!runnerUrl || !runnerToken) {
    logger.warn(
      'CLAUDE_RUNNER_URL and/or CLAUDE_RUNNER_TOKEN are unset — the claude-runner adapter (route 1, ' +
        'CLAUDE_CODE_OWNER) will NOT register. A route-1 call returns 502 "no ai-hub adapter registered" ' +
        'until both are set.',
    );
    return null;
  }
  return { runnerUrl: runnerUrl.replace(/\/+$/, ''), runnerToken };
}

/**
 * `src/aihub/adapters/claude-runner/**` (card ۷). Imported directly by
 * `aihub.module.ts` — the one shared-file edit this card makes, per the
 * transfer chain's own rule (`adapters/contract.ts`'s doc comment: "a new
 * adapter card adds exactly one import line to `aihub.module.ts`"). Unlike
 * `FakeAdapterModule` (owned by `GenerateModule`) this adapter has no
 * single controller-owning module of its own — both `GenerateModule` and
 * `ChatModule` resolve route ۱ through the same global registry — so it is
 * wired at the top level instead.
 */
@Module({ imports: [AiHubAdapterRegistryModule] })
export class ClaudeRunnerAdapterModule implements OnModuleInit {
  constructor(private readonly registry: AiHubAdapterRegistry) {}

  onModuleInit(): void {
    const config = readClaudeRunnerConfig();
    if (!config) return;
    this.registry.register(new ClaudeRunnerAdapter(config));
    logger.log(`claude-runner adapter registered — runnerUrl=${config.runnerUrl} (token redacted)`);
  }
}
