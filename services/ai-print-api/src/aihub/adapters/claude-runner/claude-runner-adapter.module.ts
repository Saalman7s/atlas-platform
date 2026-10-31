import { Logger, Module, OnModuleInit } from '@nestjs/common';
import { AiHubAdapterRegistry, AiHubAdapterRegistryModule } from '../contract';
import { ClaudeRunnerAdapter, ClaudeRunnerAdapterOptions } from './claude-runner.adapter';
import { DEFAULT_STATION_ID } from '../../generate/owner-route-lock.service';

const logger = new Logger('ClaudeRunnerAdapterModule');

function normalizeUrl(url: string): string {
  return url.replace(/\/+$/, '');
}

/**
 * Parses `CLAUDE_RUNNER_STATIONS` (card ۱۸ — "two stations, one code
 * path"), e.g. `saeed=http://127.0.0.1:4030,redman=http://127.0.0.1:4031`.
 * `CLAUDE_RUNNER_URL` (card ۷'s single-station var) is ALSO honoured, under
 * `DEFAULT_STATION_ID` ("default") — so card ۷'s existing one-runner setup
 * keeps working unchanged, and a deployment can even run both at once (a
 * named station plus the fallback) without conflict, since they are
 * different map keys. Malformed entries (no `=`, empty id or empty URL)
 * are skipped with a warning, never silently dropped without a trace and
 * never crashing the whole parse over one bad entry.
 */
function parseStations(): Map<string, string> {
  const stations = new Map<string, string>();

  const legacyUrl = process.env['CLAUDE_RUNNER_URL'];
  if (legacyUrl) {
    stations.set(DEFAULT_STATION_ID, normalizeUrl(legacyUrl));
  }

  const raw = process.env['CLAUDE_RUNNER_STATIONS'];
  if (raw) {
    for (const entry of raw.split(',')) {
      const trimmed = entry.trim();
      if (!trimmed) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0 || eq === trimmed.length - 1) {
        logger.warn(`CLAUDE_RUNNER_STATIONS: skipping malformed entry "${trimmed}" (expected "id=http://host:port")`);
        continue;
      }
      const id = trimmed.slice(0, eq).trim();
      const url = trimmed.slice(eq + 1).trim();
      if (!id || !url) {
        logger.warn(`CLAUDE_RUNNER_STATIONS: skipping malformed entry "${trimmed}" (empty id or url)`);
        continue;
      }
      stations.set(id, normalizeUrl(url));
    }
  }

  return stations;
}

/**
 * Parses `CLAUDE_RUNNER_STATION_TOKENS` (card ۶۷ — "per-user runner,
 * per-user token"): `stationId=token,stationId=token`, the same shape
 * `parseStations` above uses for `CLAUDE_RUNNER_STATIONS`. A station absent
 * from the returned map falls back to the shared `CLAUDE_RUNNER_TOKEN` —
 * see `readClaudeRunnerConfig` below and `ClaudeRunnerAdapter`'s
 * `tokenForStation`. Exists because a per-user runner (e.g. tech01's on
 * `172.17.0.1:4034`, CORE-REQ-PERUSER row ۲-۳) reads its OWN env and so
 * expects its own `CLAUDE_RUNNER_TOKEN`, different from the owner
 * stations' shared one.
 *
 * 🔴 Unlike `parseStations`'s malformed-entry warnings, this function NEVER
 * logs the raw entry text — for `CLAUDE_RUNNER_STATIONS` that text is
 * `id=url`, not a secret; here it is `id=token`, and logging it verbatim
 * would print a token (or a token fragment) to the log. Malformed entries
 * get a generic warning with no entry content at all; entries with a valid
 * `=` but an empty id or token are warned about by id only (never by
 * value) when an id was actually extracted.
 */
function parseStationTokens(): Map<string, string> {
  const tokens = new Map<string, string>();

  const raw = process.env['CLAUDE_RUNNER_STATION_TOKENS'];
  if (!raw) return tokens;

  for (const entry of raw.split(',')) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0 || eq === trimmed.length - 1) {
      logger.warn('CLAUDE_RUNNER_STATION_TOKENS: skipping a malformed entry (expected "stationId=token")');
      continue;
    }
    const id = trimmed.slice(0, eq).trim();
    const token = trimmed.slice(eq + 1).trim();
    if (!id || !token) {
      logger.warn(`CLAUDE_RUNNER_STATION_TOKENS: skipping entry for station "${id}" — empty id or token`);
      continue;
    }
    tokens.set(id, token);
  }

  return tokens;
}

/**
 * Decides whether route ۱'s real adapter registers at all.
 *
 * Card ۷'s explicit rule, unchanged by card ۱۸: refuse to register — not
 * "register and fail on the first call" — when there is no usable station
 * configuration or `CLAUDE_RUNNER_TOKEN` is unset, so a misconfigured
 * install can never silently offer route ۱. With no adapter registered,
 * `AiHubAdapterRegistry.resolveForRoute(CLAUDE_CODE_OWNER)` returns
 * `undefined`, which `ChatService`/`GenerateService` already map to `502 no
 * ai-hub adapter registered` — never a 500, and nothing about the runner
 * (its URL, let alone its token) appears in that response.
 *
 * 🔴 Read lazily inside a function, NOT as a module-level `const` — same
 * reasoning `adapters/fake/fake.adapter.ts`'s `getFakeStreamDelayMs()`
 * documents: a module-level binding is evaluated at `require()` time,
 * before `main.ts`'s `loadEnvironmentVariables()` has run, and would
 * therefore always see `undefined` regardless of what `.env` says.
 */
export function readClaudeRunnerConfig(): ClaudeRunnerAdapterOptions | null {
  const runnerToken = process.env['CLAUDE_RUNNER_TOKEN'];
  const stations = parseStations();
  const stationTokens = parseStationTokens();
  if (stations.size === 0 || !runnerToken) {
    logger.warn(
      'Neither CLAUDE_RUNNER_STATIONS nor CLAUDE_RUNNER_URL names a usable station, and/or ' +
        'CLAUDE_RUNNER_TOKEN is unset — the claude-runner adapter (route 1, CLAUDE_CODE_OWNER) will NOT ' +
        'register. A route-1 call returns 502 "no ai-hub adapter registered" until configured.',
    );
    return null;
  }
  return { stations, runnerToken, stationTokens };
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
    const stationsSummary = [...config.stations.entries()].map(([id, url]) => `${id}=${url}`).join(', ');
    const dedicatedTokenStations = [...config.stationTokens.keys()];
    logger.log(
      `claude-runner adapter registered — stations: ${stationsSummary} (tokens redacted; dedicated ` +
        `token for: ${dedicatedTokenStations.length > 0 ? dedicatedTokenStations.join(', ') : 'none — all use the shared token'})`,
    );
  }
}
