import { Logger, Module, OnModuleInit } from '@nestjs/common';
import { AiHubAdapterRegistry, AiHubAdapterRegistryModule } from '../contract';
import { OllamaAdapter, OllamaAdapterOptions } from './ollama.adapter';

const logger = new Logger('OllamaAdapterModule');
const DEFAULT_MODEL = 'qwen3:8b';
const DEFAULT_IDLE_TIMEOUT_MS = 180_000;

function normalizeUrl(url: string): string {
  return url.replace(/\/+$/, '');
}

/**
 * Decides whether route ۳'s real adapter registers at all.
 *
 * ت۱۷'s explicit rule, same shape as card ۷'s `readClaudeRunnerConfig`:
 * refuse to register — not "register and fail on the first call" — when
 * `OLLAMA_BASE_URL` is unset, so Ollama stays a config, never a startup
 * dependency. With no adapter registered,
 * `AiHubAdapterRegistry.resolveForRoute(OLLAMA)` returns `undefined`, which
 * `ChatService`/`GenerateService` already map to `502 no ai-hub adapter
 * registered` — never a 500, and the gateway and every other route keep
 * working regardless of whether an Ollama host exists anywhere.
 *
 * 🔴 Read lazily inside a function, NOT as a module-level `const` — same
 * reasoning `claude-runner-adapter.module.ts`'s `readClaudeRunnerConfig`
 * documents: a module-level binding is evaluated at `require()` time,
 * before `main.ts`'s `loadEnvironmentVariables()` has run.
 */
export function readOllamaConfig(): OllamaAdapterOptions | null {
  const rawBaseUrl = process.env['OLLAMA_BASE_URL'];
  if (!rawBaseUrl) {
    logger.warn(
      'OLLAMA_BASE_URL is unset — the ollama adapter (route 3, OLLAMA) will NOT register. ' +
        'A route-3 call returns 502 "no ai-hub adapter registered" until configured.',
    );
    return null;
  }

  const think = process.env['OLLAMA_THINK'] === '1';
  const idleTimeoutRaw = process.env['OLLAMA_IDLE_TIMEOUT_MS'];
  const idleTimeoutMs = idleTimeoutRaw && Number.isFinite(Number(idleTimeoutRaw)) && Number(idleTimeoutRaw) > 0
    ? Number(idleTimeoutRaw)
    : DEFAULT_IDLE_TIMEOUT_MS;

  return { baseUrl: normalizeUrl(rawBaseUrl), think, idleTimeoutMs };
}

/**
 * `src/aihub/adapters/ollama/**` (card ۱۲). Imported directly by
 * `aihub.module.ts` — the one shared-file edit this card makes, per the
 * transfer chain's own rule (last link: ۳ → ۴ → ۵ → ۷ → ۱۱ → ۱۲).
 */
@Module({ imports: [AiHubAdapterRegistryModule] })
export class OllamaAdapterModule implements OnModuleInit {
  constructor(private readonly registry: AiHubAdapterRegistry) {}

  onModuleInit(): void {
    const config = readOllamaConfig();
    if (!config) return;
    this.registry.register(new OllamaAdapter(config));
    logger.log(
      `ollama adapter registered — base ${config.baseUrl}, default model ${process.env['AI_HUB_DEFAULT_OLLAMA_MODEL'] ?? DEFAULT_MODEL}, ` +
        `think=${config.think}, idleTimeoutMs=${config.idleTimeoutMs}`,
    );
  }
}
