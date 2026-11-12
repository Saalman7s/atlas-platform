import { OllamaAdapter, OllamaAdapterOptions } from './ollama.adapter';
import { AiHubGenerateRequest } from '../contract';

/**
 * Card SMO-M57 — routing and Authorization header coverage.
 * Drives `stream()` only up to the first `fetch` call (mocked, never a real
 * network request) so these tests never touch a live Ollama host — the
 * things under test are:
 *   1. which station URL `fetch` is called with
 *   2. which model name lands in the request body
 *   3. whether the `authorization` header is present/absent
 *   4. that `keep_alive` appears in the body when configured
 *
 * Uses a 409 response to short-circuit early (same pattern as
 * `claude-runner.adapter.spec.ts`).
 */
describe('OllamaAdapter — routing and Authorization', () => {
  function baseOptions(overrides?: Partial<OllamaAdapterOptions>): OllamaAdapterOptions {
    return {
      stations: new Map([
        ['default', { baseUrl: 'http://localhost:11434' }],
        ['office', { baseUrl: 'http://172.17.0.1:11400/office', token: 'office-secret' }],
        ['bonyad1', { baseUrl: 'http://172.17.0.1:11400/bonyad1' }],
      ]),
      defaultStation: 'default',
      think: false,
      idleTimeoutMs: 1000,
      ...overrides,
    };
  }

  function baseRequest(model: string | null = null): AiHubGenerateRequest {
    return {
      tenantId: 'tenant-1',
      subjectRef: 'user-1',
      feature: 'chat',
      unit: null,
      modelTier: 'standard',
      model,
      messages: [{ role: 'user', content: 'hi' }],
    };
  }

  function mockFetch409(): jest.SpyInstance {
    return jest.spyOn(global, 'fetch').mockResolvedValue({
      status: 409,
      body: undefined,
      text: async () => 'conflict',
    } as unknown as Response);
  }

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.runAllTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  // ── routing — station prefix ────────────────────────────────────────────

  it('routes "office/qwen3:8b" to the office station URL with model "qwen3:8b"', async () => {
    const fetchSpy = mockFetch409();
    const adapter = new OllamaAdapter(baseOptions());

    await adapter.stream(baseRequest('office/qwen3:8b'), new AbortController().signal)[Symbol.asyncIterator]().next();

    const [url] = fetchSpy.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse((fetchSpy.mock.calls[0] as [string, RequestInit])[1].body as string);
    expect(url).toBe('http://172.17.0.1:11400/office/api/chat');
    expect(body.model).toBe('qwen3:8b');
  });

  it('routes "bonyad1/llama3:8b" to bonyad1 station', async () => {
    const fetchSpy = mockFetch409();
    const adapter = new OllamaAdapter(baseOptions());

    await adapter.stream(baseRequest('bonyad1/llama3:8b'), new AbortController().signal)[Symbol.asyncIterator]().next();

    const [url] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('172.17.0.1:11400/bonyad1');
    const body = JSON.parse((fetchSpy.mock.calls[0] as [string, RequestInit])[1].body as string);
    expect(body.model).toBe('llama3:8b');
  });

  it('a model name with "/" that is NOT a known station prefix stays intact on default station', async () => {
    const fetchSpy = mockFetch409();
    const adapter = new OllamaAdapter(baseOptions());

    // "hf.co/x/y" — "hf.co" is not a station id
    await adapter.stream(baseRequest('hf.co/x/y'), new AbortController().signal)[Symbol.asyncIterator]().next();

    const [url] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:11434/api/chat');
    const body = JSON.parse((fetchSpy.mock.calls[0] as [string, RequestInit])[1].body as string);
    expect(body.model).toBe('hf.co/x/y');
  });

  it('no model prefix ⇒ default station, model falls back to "qwen3:8b"', async () => {
    const fetchSpy = mockFetch409();
    const adapter = new OllamaAdapter(baseOptions());

    await adapter.stream(baseRequest(null), new AbortController().signal)[Symbol.asyncIterator]().next();

    const [url] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:11434/api/chat');
    const body = JSON.parse((fetchSpy.mock.calls[0] as [string, RequestInit])[1].body as string);
    expect(body.model).toBe('qwen3:8b');
  });

  it('bare model name without "/" uses default station unchanged', async () => {
    const fetchSpy = mockFetch409();
    const adapter = new OllamaAdapter(baseOptions());

    await adapter.stream(baseRequest('llama3:8b'), new AbortController().signal)[Symbol.asyncIterator]().next();

    const [url] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:11434/api/chat');
    const body = JSON.parse((fetchSpy.mock.calls[0] as [string, RequestInit])[1].body as string);
    expect(body.model).toBe('llama3:8b');
  });

  it('OLLAMA_DEFAULT_STATION pointing at "office" routes bare model to office', async () => {
    const fetchSpy = mockFetch409();
    const adapter = new OllamaAdapter(baseOptions({ defaultStation: 'office' }));

    await adapter.stream(baseRequest('llama3:8b'), new AbortController().signal)[Symbol.asyncIterator]().next();

    const [url] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('172.17.0.1:11400/office');
  });

  // ── Authorization header ────────────────────────────────────────────────

  it('sends "authorization: Bearer <token>" when the station has a token', async () => {
    const fetchSpy = mockFetch409();
    const adapter = new OllamaAdapter(baseOptions());

    await adapter.stream(baseRequest('office/qwen3:8b'), new AbortController().signal)[Symbol.asyncIterator]().next();

    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)['authorization']).toBe('Bearer office-secret');
  });

  it('does NOT send Authorization when the station has no token', async () => {
    const fetchSpy = mockFetch409();
    const adapter = new OllamaAdapter(baseOptions());

    // "bonyad1" has no token in baseOptions
    await adapter.stream(baseRequest('bonyad1/qwen3:8b'), new AbortController().signal)[Symbol.asyncIterator]().next();

    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)['authorization']).toBeUndefined();
  });

  it('never echoes the token in an error message on non-200 response', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      status: 401,
      body: { cancel: async () => {} },
      text: async () => 'Unauthorized',
    } as unknown as Response);
    const adapter = new OllamaAdapter(baseOptions());

    const { value } = await adapter.stream(baseRequest('office/qwen3:8b'), new AbortController().signal)[Symbol.asyncIterator]().next();

    const serialized = JSON.stringify(value);
    expect(serialized).not.toContain('office-secret');
  });

  // ── keep_alive ──────────────────────────────────────────────────────────

  it('sends keep_alive in the body when configured', async () => {
    const fetchSpy = mockFetch409();
    const adapter = new OllamaAdapter(baseOptions({ keepAlive: '10m' }));

    await adapter.stream(baseRequest(null), new AbortController().signal)[Symbol.asyncIterator]().next();

    const body = JSON.parse((fetchSpy.mock.calls[0] as [string, RequestInit])[1].body as string);
    expect(body.keep_alive).toBe('10m');
  });

  it('does NOT send keep_alive when not configured (preserve default Ollama behaviour)', async () => {
    const fetchSpy = mockFetch409();
    const adapter = new OllamaAdapter(baseOptions());  // no keepAlive

    await adapter.stream(baseRequest(null), new AbortController().signal)[Symbol.asyncIterator]().next();

    const body = JSON.parse((fetchSpy.mock.calls[0] as [string, RequestInit])[1].body as string);
    expect(body.keep_alive).toBeUndefined();
  });
});
