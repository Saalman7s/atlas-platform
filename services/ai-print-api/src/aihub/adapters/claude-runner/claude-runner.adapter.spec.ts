import { ClaudeRunnerAdapter } from './claude-runner.adapter';
import { AiHubGenerateRequest } from '../contract';

/**
 * Card ۶۷ — per-station token selection (`tokenForStation`). Drives
 * `stream()` only up to the first `fetch` call (mocked, never a real
 * network request) so these tests never touch a live runner — the thing
 * under test is which token lands in the `authorization` header, not the
 * NDJSON response handling `stream-json.spec.ts`-equivalent coverage would
 * own.
 */
describe('ClaudeRunnerAdapter — per-station token', () => {
  function baseRequest(station: string): AiHubGenerateRequest {
    return {
      tenantId: 'tenant-1',
      subjectRef: 'user-1',
      feature: 'chat',
      unit: null,
      modelTier: 'standard',
      model: station,
      messages: [{ role: 'user', content: 'hi' }],
    };
  }

  function mockFetchReturning409(): jest.SpyInstance {
    // 409 short-circuits the adapter right after building the request —
    // no NDJSON body to simulate, keeping these tests focused on the
    // request `fetch` was actually called with.
    return jest.spyOn(global, 'fetch').mockResolvedValue({ status: 409, body: undefined } as unknown as Response);
  }

  afterEach(() => jest.restoreAllMocks());

  it('uses the station-specific token when CLAUDE_RUNNER_STATION_TOKENS named one', async () => {
    const fetchSpy = mockFetchReturning409();
    const adapter = new ClaudeRunnerAdapter({
      stations: new Map([['tech01', 'http://172.17.0.1:4034']]),
      runnerToken: 'shared-token',
      stationTokens: new Map([['tech01', 'tech01-own-token']]),
    });

    await adapter.stream(baseRequest('tech01'), new AbortController().signal)[Symbol.asyncIterator]().next();

    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)['authorization']).toBe('Bearer tech01-own-token');
  });

  it('falls back to the shared token for a station with no dedicated entry', async () => {
    const fetchSpy = mockFetchReturning409();
    const adapter = new ClaudeRunnerAdapter({
      stations: new Map([['saeed', 'http://host.docker.internal:4030']]),
      runnerToken: 'shared-token',
      stationTokens: new Map(), // CLAUDE_RUNNER_STATION_TOKENS unset — today's behaviour
    });

    await adapter.stream(baseRequest('saeed'), new AbortController().signal)[Symbol.asyncIterator]().next();

    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)['authorization']).toBe('Bearer shared-token');
  });

  it('never puts either token into a yielded error message', async () => {
    mockFetchReturning409();
    const adapter = new ClaudeRunnerAdapter({
      stations: new Map([['tech01', 'http://172.17.0.1:4034']]),
      runnerToken: 'shared-token',
      stationTokens: new Map([['tech01', 'tech01-own-token']]),
    });

    const { value } = await adapter.stream(baseRequest('tech01'), new AbortController().signal)[Symbol.asyncIterator]().next();

    const serialized = JSON.stringify(value);
    expect(serialized).not.toContain('tech01-own-token');
    expect(serialized).not.toContain('shared-token');
  });
});
