import { Logger } from '@nestjs/common';
import { readClaudeRunnerConfig } from './claude-runner-adapter.module';

/**
 * Card ۶۷ — `CLAUDE_RUNNER_STATION_TOKENS` (per-user runner, per-user
 * token). Exercises `readClaudeRunnerConfig` end to end rather than a
 * standalone `parseStationTokens` export, matching how this module already
 * tests `parseStations`'s behaviour indirectly — there is exactly one
 * supported entry point into this file.
 */
describe('readClaudeRunnerConfig — CLAUDE_RUNNER_STATION_TOKENS', () => {
  const ENV_KEYS = ['CLAUDE_RUNNER_TOKEN', 'CLAUDE_RUNNER_STATIONS', 'CLAUDE_RUNNER_URL', 'CLAUDE_RUNNER_STATION_TOKENS'];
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

  it('gives a named station its own token', () => {
    process.env['CLAUDE_RUNNER_TOKEN'] = 'shared-token';
    process.env['CLAUDE_RUNNER_STATIONS'] = 'saeed=http://host.docker.internal:4030,tech01=http://172.17.0.1:4034';
    process.env['CLAUDE_RUNNER_STATION_TOKENS'] = 'tech01=tech01-own-token';

    const config = readClaudeRunnerConfig();

    expect(config?.stationTokens.get('tech01')).toBe('tech01-own-token');
    expect(config?.runnerToken).toBe('shared-token');
  });

  it('a station with no dedicated entry falls back to the shared token (unchanged behaviour)', () => {
    process.env['CLAUDE_RUNNER_TOKEN'] = 'shared-token';
    process.env['CLAUDE_RUNNER_STATIONS'] = 'saeed=http://host.docker.internal:4030,tech01=http://172.17.0.1:4034';
    process.env['CLAUDE_RUNNER_STATION_TOKENS'] = 'tech01=tech01-own-token';

    const config = readClaudeRunnerConfig();

    expect(config?.stationTokens.has('saeed')).toBe(false);
  });

  it('CLAUDE_RUNNER_STATION_TOKENS unset ⇒ empty map, pre-card-67 behaviour unchanged', () => {
    process.env['CLAUDE_RUNNER_TOKEN'] = 'shared-token';
    process.env['CLAUDE_RUNNER_STATIONS'] = 'saeed=http://host.docker.internal:4030';

    const config = readClaudeRunnerConfig();

    expect(config?.stationTokens.size).toBe(0);
    expect(config?.runnerToken).toBe('shared-token');
  });

  it('ignores malformed entries without throwing, and never logs a token or raw entry', () => {
    const warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    process.env['CLAUDE_RUNNER_TOKEN'] = 'shared-token';
    process.env['CLAUDE_RUNNER_STATIONS'] = 'saeed=http://host.docker.internal:4030';
    // no "=" at all · empty id · empty token · blank entry · one valid entry
    process.env['CLAUDE_RUNNER_STATION_TOKENS'] = 'no-equals-sign-abc123,=empty-id-secret,saeed=,  ,ok=good-token-xyz';

    expect(() => readClaudeRunnerConfig()).not.toThrow();
    const config = readClaudeRunnerConfig();

    expect(config?.stationTokens.get('ok')).toBe('good-token-xyz');
    expect(config?.stationTokens.has('saeed')).toBe(false);
    expect(config?.stationTokens.size).toBe(1);

    const loggedText = warnSpy.mock.calls.map((call) => call.join(' ')).join('\n');
    expect(loggedText).not.toContain('no-equals-sign-abc123');
    expect(loggedText).not.toContain('empty-id-secret');
    expect(loggedText).not.toContain('good-token-xyz');
  });
});
