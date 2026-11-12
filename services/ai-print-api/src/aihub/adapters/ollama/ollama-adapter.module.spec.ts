import { Logger } from '@nestjs/common';
import { readOllamaConfig } from './ollama-adapter.module';

/**
 * Card SMO-M57 — `readOllamaConfig` config-parsing coverage.
 * Tests exercise OLLAMA_BASE_URL (legacy), OLLAMA_STATIONS, per-station
 * tokens, shared fallback token, malformed entries, and default-station
 * resolution.  Network is never touched — this is pure env-var parsing.
 */
describe('readOllamaConfig — config parsing', () => {
  const ENV_KEYS = [
    'OLLAMA_BASE_URL',
    'OLLAMA_STATIONS',
    'OLLAMA_TOKEN',
    'OLLAMA_TOKEN_DEFAULT',
    'OLLAMA_TOKEN_OFFICE',
    'OLLAMA_TOKEN_BONYAD1',
    'OLLAMA_TOKEN_BONYAD_1',
    'OLLAMA_DEFAULT_STATION',
    'OLLAMA_IDLE_TIMEOUT_MS',
    'OLLAMA_THINK',
    'OLLAMA_KEEP_ALIVE',
  ];
  const saved: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      saved[key] = process.env[key];
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
    jest.restoreAllMocks();
  });

  // ── legacy single-URL path ──────────────────────────────────────────────

  it('OLLAMA_BASE_URL alone registers station "default" (prod behaviour unchanged)', () => {
    process.env['OLLAMA_BASE_URL'] = 'http://192.168.2.21:11434';

    const config = readOllamaConfig();

    expect(config).not.toBeNull();
    expect(config?.stations.has('default')).toBe(true);
    expect(config?.stations.get('default')?.baseUrl).toBe('http://192.168.2.21:11434');
    expect(config?.defaultStation).toBe('default');
  });

  it('normalises trailing slash in OLLAMA_BASE_URL', () => {
    process.env['OLLAMA_BASE_URL'] = 'http://192.168.2.21:11434///';

    const config = readOllamaConfig();

    expect(config?.stations.get('default')?.baseUrl).toBe('http://192.168.2.21:11434');
  });

  it('no env vars ⇒ returns null and logs a warning', () => {
    const warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

    const config = readOllamaConfig();

    expect(config).toBeNull();
    expect(warnSpy).toHaveBeenCalled();
  });

  // ── OLLAMA_STATIONS ─────────────────────────────────────────────────────

  it('parses OLLAMA_STATIONS into the stations map', () => {
    process.env['OLLAMA_STATIONS'] =
      'office=http://172.17.0.1:11400/office,bonyad1=http://172.17.0.1:11400/bonyad1';

    const config = readOllamaConfig();

    expect(config?.stations.has('office')).toBe(true);
    expect(config?.stations.get('office')?.baseUrl).toBe('http://172.17.0.1:11400/office');
    expect(config?.stations.has('bonyad1')).toBe(true);
  });

  it('OLLAMA_BASE_URL + OLLAMA_STATIONS coexist, "default" and named stations all present', () => {
    process.env['OLLAMA_BASE_URL'] = 'http://localhost:11434';
    process.env['OLLAMA_STATIONS'] = 'office=http://172.17.0.1:11400/office';

    const config = readOllamaConfig();

    expect(config?.stations.size).toBe(2);
    expect(config?.stations.has('default')).toBe(true);
    expect(config?.stations.has('office')).toBe(true);
  });

  it('splits on FIRST "=" only — URL with embedded "=" survives intact', () => {
    process.env['OLLAMA_STATIONS'] = 'office=http://172.17.0.1:11400/office?foo=bar';

    const config = readOllamaConfig();

    expect(config?.stations.get('office')?.baseUrl).toBe('http://172.17.0.1:11400/office?foo=bar');
  });

  it('skips blank entries without throwing', () => {
    process.env['OLLAMA_STATIONS'] = 'office=http://172.17.0.1:11400/office,  , ,bonyad1=http://172.17.0.1:11400/bonyad1';

    const config = readOllamaConfig();

    expect(config?.stations.size).toBe(2);
  });

  it('skips a malformed entry (no "=") with warn, keeps valid ones', () => {
    const warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    process.env['OLLAMA_STATIONS'] = 'office=http://172.17.0.1:11400/office,MALFORMED,bonyad1=http://172.17.0.1:11400/bonyad1';

    expect(() => readOllamaConfig()).not.toThrow();
    const config = readOllamaConfig();

    expect(config?.stations.size).toBe(2);
    expect(warnSpy).toHaveBeenCalled();
  });

  it('skips entry with invalid id (uppercase) with warn', () => {
    const warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    process.env['OLLAMA_STATIONS'] = 'BADID=http://172.17.0.1:11400/x,good=http://172.17.0.1:11400/good';

    const config = readOllamaConfig();

    expect(config?.stations.has('BADID')).toBe(false);
    expect(config?.stations.has('good')).toBe(true);
    expect(warnSpy).toHaveBeenCalled();
  });

  // ── tokens ──────────────────────────────────────────────────────────────

  it('per-station token OLLAMA_TOKEN_OFFICE is set on the "office" station', () => {
    process.env['OLLAMA_STATIONS'] = 'office=http://172.17.0.1:11400/office';
    process.env['OLLAMA_TOKEN_OFFICE'] = 'office-secret';

    const config = readOllamaConfig();

    expect(config?.stations.get('office')?.token).toBe('office-secret');
  });

  it('shared OLLAMA_TOKEN is used when no per-station token exists', () => {
    process.env['OLLAMA_STATIONS'] = 'office=http://172.17.0.1:11400/office';
    process.env['OLLAMA_TOKEN'] = 'shared-secret';

    const config = readOllamaConfig();

    expect(config?.stations.get('office')?.token).toBe('shared-secret');
  });

  it('per-station token takes priority over shared OLLAMA_TOKEN', () => {
    process.env['OLLAMA_STATIONS'] = 'office=http://172.17.0.1:11400/office';
    process.env['OLLAMA_TOKEN_OFFICE'] = 'office-secret';
    process.env['OLLAMA_TOKEN'] = 'shared-secret';

    const config = readOllamaConfig();

    expect(config?.stations.get('office')?.token).toBe('office-secret');
  });

  it('station with no token and no OLLAMA_TOKEN has undefined token (no auth header)', () => {
    process.env['OLLAMA_STATIONS'] = 'local=http://localhost:11434';
    // no OLLAMA_TOKEN or OLLAMA_TOKEN_LOCAL set

    const config = readOllamaConfig();

    expect(config?.stations.get('local')?.token).toBeUndefined();
  });

  it('hyphen in station id is converted to underscore for OLLAMA_TOKEN_* lookup', () => {
    process.env['OLLAMA_STATIONS'] = 'bonyad-1=http://172.17.0.1:11400/bonyad-1';
    process.env['OLLAMA_TOKEN_BONYAD_1'] = 'bonyad-1-secret';

    const config = readOllamaConfig();

    expect(config?.stations.get('bonyad-1')?.token).toBe('bonyad-1-secret');
  });

  it('OLLAMA_TOKEN_DEFAULT covers the OLLAMA_BASE_URL station', () => {
    process.env['OLLAMA_BASE_URL'] = 'http://localhost:11434';
    process.env['OLLAMA_TOKEN_DEFAULT'] = 'default-secret';

    const config = readOllamaConfig();

    expect(config?.stations.get('default')?.token).toBe('default-secret');
  });

  // ── default station resolution ──────────────────────────────────────────

  it('OLLAMA_DEFAULT_STATION selects a named station as default', () => {
    process.env['OLLAMA_BASE_URL'] = 'http://localhost:11434';
    process.env['OLLAMA_STATIONS'] = 'office=http://172.17.0.1:11400/office';
    process.env['OLLAMA_DEFAULT_STATION'] = 'office';

    const config = readOllamaConfig();

    expect(config?.defaultStation).toBe('office');
  });

  it('OLLAMA_DEFAULT_STATION pointing at unknown id warns and falls back', () => {
    const warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    process.env['OLLAMA_BASE_URL'] = 'http://localhost:11434';
    process.env['OLLAMA_DEFAULT_STATION'] = 'nonexistent';

    const config = readOllamaConfig();

    expect(config?.defaultStation).toBe('default');
    expect(warnSpy).toHaveBeenCalled();
  });

  it('without OLLAMA_BASE_URL, default station is the first entry in OLLAMA_STATIONS', () => {
    process.env['OLLAMA_STATIONS'] = 'office=http://172.17.0.1:11400/office,bonyad1=http://172.17.0.1:11400/bonyad1';

    const config = readOllamaConfig();

    expect(config?.defaultStation).toBe('office');
  });

  // ── OLLAMA_KEEP_ALIVE ───────────────────────────────────────────────────

  it('OLLAMA_KEEP_ALIVE is passed through when set', () => {
    process.env['OLLAMA_BASE_URL'] = 'http://localhost:11434';
    process.env['OLLAMA_KEEP_ALIVE'] = '10m';

    const config = readOllamaConfig();

    expect(config?.keepAlive).toBe('10m');
  });

  it('keepAlive is undefined when OLLAMA_KEEP_ALIVE is unset', () => {
    process.env['OLLAMA_BASE_URL'] = 'http://localhost:11434';

    const config = readOllamaConfig();

    expect(config?.keepAlive).toBeUndefined();
  });
});
