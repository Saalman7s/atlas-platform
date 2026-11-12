import { Logger, Module, OnModuleInit } from '@nestjs/common';
import { AiHubAdapterRegistry, AiHubAdapterRegistryModule } from '../contract';
import { OllamaAdapter, OllamaAdapterOptions, OllamaStation } from './ollama.adapter';

const logger = new Logger('OllamaAdapterModule');
const DEFAULT_MODEL = 'qwen3:8b';
const DEFAULT_IDLE_TIMEOUT_MS = 180_000;

/** Station id for the legacy single-URL path (`OLLAMA_BASE_URL`). */
const LEGACY_STATION_ID = 'default';

/** Valid station id: `[a-z0-9_-]+` */
const STATION_ID_RE = /^[a-z0-9_-]+$/;

function normalizeUrl(url: string): string {
  return url.replace(/\/+$/, '');
}

/**
 * Converts a station id to the env-var suffix used for its dedicated token:
 * lower-case id, hyphens → underscores, then upper-cased.
 * `office` → `OFFICE`, `bonyad-1` → `BONYAD_1`.
 */
function stationIdToEnvSuffix(id: string): string {
  return id.replace(/-/g, '_').toUpperCase();
}

/**
 * Looks up the token for a station.  Precedence:
 *   1. `OLLAMA_TOKEN_<STATION_ID>` (upper-cased, hyphens → underscores)
 *   2. `OLLAMA_TOKEN`              (shared gateway token / legacy `OLLAMA_TOKEN`)
 *   3. `undefined`                 (no Authorization header)
 *
 * 🔴 This function never logs the token value itself.
 */
function resolveToken(id: string): string | undefined {
  const perStation = process.env[`OLLAMA_TOKEN_${stationIdToEnvSuffix(id)}`];
  if (perStation) return perStation;
  return process.env['OLLAMA_TOKEN'];
}

/**
 * Parses `OLLAMA_STATIONS` and `OLLAMA_BASE_URL` into a station map.
 *
 * - `OLLAMA_BASE_URL` becomes station `"default"` (token from
 *   `OLLAMA_TOKEN_DEFAULT` / `OLLAMA_TOKEN`).
 * - `OLLAMA_STATIONS` is a comma-separated `id=baseUrl` list; each entry is
 *   split ONLY on the FIRST `=` so a URL with an embedded `=` (query string)
 *   survives. Blank and malformed entries are skipped with `logger.warn`,
 *   never thrown. Station id must match `[a-z0-9_-]+`.
 *
 * 🔴 Read lazily inside a function, NOT as a module-level `const` — a
 * module-level binding is evaluated at `require()` time, before `main.ts`'s
 * `loadEnvironmentVariables()` has run, and would therefore always see
 * `undefined` regardless of what `.env` says (same rule documented in
 * `claude-runner-adapter.module.ts` and the original `readOllamaConfig`).
 */
function parseOllamaStations(): Map<string, OllamaStation> {
  const stations = new Map<string, OllamaStation>();

  // Legacy single-URL path: OLLAMA_BASE_URL → station "default"
  const legacyUrl = process.env['OLLAMA_BASE_URL'];
  if (legacyUrl) {
    stations.set(LEGACY_STATION_ID, {
      baseUrl: normalizeUrl(legacyUrl),
      token: resolveToken(LEGACY_STATION_ID),
    });
  }

  const raw = process.env['OLLAMA_STATIONS'];
  if (raw) {
    for (const entry of raw.split(',')) {
      const trimmed = entry.trim();
      if (!trimmed) continue;

      const eq = trimmed.indexOf('=');
      if (eq <= 0 || eq === trimmed.length - 1) {
        logger.warn(`OLLAMA_STATIONS: skipping malformed entry (expected "id=baseUrl")`);
        continue;
      }

      const id = trimmed.slice(0, eq).trim();
      const url = trimmed.slice(eq + 1).trim();

      if (!id || !STATION_ID_RE.test(id)) {
        logger.warn(`OLLAMA_STATIONS: skipping entry with invalid id "${id}" (must match [a-z0-9_-]+)`);
        continue;
      }
      if (!url) {
        logger.warn(`OLLAMA_STATIONS: skipping entry for station "${id}" — empty url`);
        continue;
      }

      stations.set(id, { baseUrl: normalizeUrl(url), token: resolveToken(id) });
    }
  }

  return stations;
}

/**
 * Decides whether route ۳'s real adapter registers at all.
 *
 * Extended from card ۱۲ to support several Ollama stations (card SMO-M57):
 * `OLLAMA_BASE_URL` still works as `station "default"` (token from
 * `OLLAMA_TOKEN_DEFAULT` / `OLLAMA_TOKEN`), and `OLLAMA_STATIONS` can name
 * additional stations.  The adapter registers if at least ONE station exists;
 * if none is configured, it logs a warning and returns null, same as before.
 *
 * New env vars:
 *   - `OLLAMA_STATIONS`          comma list `id=baseUrl`
 *   - `OLLAMA_TOKEN_<ID>`        per-station Bearer token (id upper-cased, `-`→`_`)
 *   - `OLLAMA_TOKEN`             shared / fallback Bearer token; also covers
 *                                the legacy single-URL case
 *   - `OLLAMA_DEFAULT_STATION`   station id used when `req.model` has no prefix;
 *                                defaults to `"default"` if `OLLAMA_BASE_URL` is
 *                                set, else the first entry in `OLLAMA_STATIONS`
 *   - `OLLAMA_KEEP_ALIVE`        passed verbatim in `/api/chat` (e.g. `"10m"`);
 *                                omitted when unset
 *
 * Prod deployments that only set `OLLAMA_BASE_URL` behave EXACTLY as before
 * (single station `"default"`, no token, no keep_alive).
 *
 * 🔴 Read lazily inside a function, NOT as a module-level `const`.
 */
export function readOllamaConfig(): OllamaAdapterOptions | null {
  const stations = parseOllamaStations();

  if (stations.size === 0) {
    logger.warn(
      'Neither OLLAMA_BASE_URL nor OLLAMA_STATIONS names a usable station — the ollama adapter ' +
        '(route 3, OLLAMA) will NOT register. A route-3 call returns 502 "no ai-hub adapter ' +
        'registered" until configured.',
    );
    return null;
  }

  // Determine the default station
  const rawDefault = process.env['OLLAMA_DEFAULT_STATION']?.trim();
  let defaultStation: string;
  if (rawDefault && stations.has(rawDefault)) {
    defaultStation = rawDefault;
  } else if (rawDefault && !stations.has(rawDefault)) {
    logger.warn(
      `OLLAMA_DEFAULT_STATION="${rawDefault}" is not a configured station id — ` +
        `falling back to ${stations.has(LEGACY_STATION_ID) ? `"${LEGACY_STATION_ID}"` : 'first station'}`,
    );
    defaultStation = stations.has(LEGACY_STATION_ID)
      ? LEGACY_STATION_ID
      : stations.keys().next().value!;
  } else if (stations.has(LEGACY_STATION_ID)) {
    defaultStation = LEGACY_STATION_ID;
  } else {
    defaultStation = stations.keys().next().value!;
  }

  const think = process.env['OLLAMA_THINK'] === '1';
  const idleTimeoutRaw = process.env['OLLAMA_IDLE_TIMEOUT_MS'];
  const idleTimeoutMs =
    idleTimeoutRaw && Number.isFinite(Number(idleTimeoutRaw)) && Number(idleTimeoutRaw) > 0
      ? Number(idleTimeoutRaw)
      : DEFAULT_IDLE_TIMEOUT_MS;

  const keepAlive = process.env['OLLAMA_KEEP_ALIVE']?.trim() || undefined;

  return { stations, defaultStation, think, idleTimeoutMs, keepAlive };
}

/**
 * `src/aihub/adapters/ollama/**` (card ۱۲, extended SMO-M57). Imported
 * directly by `aihub.module.ts` — the one shared-file edit this card makes,
 * per the transfer chain's own rule (last link: ۳ → ۴ → ۵ → ۷ → ۱۱ → ۱۲).
 */
@Module({ imports: [AiHubAdapterRegistryModule] })
export class OllamaAdapterModule implements OnModuleInit {
  constructor(private readonly registry: AiHubAdapterRegistry) {}

  onModuleInit(): void {
    const config = readOllamaConfig();
    if (!config) return;
    this.registry.register(new OllamaAdapter(config));

    // Log station ids and whether each has a token — NEVER the token value.
    const stationsSummary = [...config.stations.entries()]
      .map(([id, s]) => `${id}(token:${s.token ? 'yes' : 'no'})`)
      .join(', ');
    logger.log(
      `ollama adapter registered — stations: [${stationsSummary}], ` +
        `default: "${config.defaultStation}", ` +
        `default model: ${process.env['AI_HUB_DEFAULT_OLLAMA_MODEL'] ?? DEFAULT_MODEL}, ` +
        `think=${config.think}, idleTimeoutMs=${config.idleTimeoutMs}` +
        (config.keepAlive ? `, keep_alive=${config.keepAlive}` : ''),
    );
  }
}
