export type ZohalClientConfig = {
  token: string
  baseUrl: string
  timeoutMs: number
  fetch?: typeof fetch
}

export type ZohalCallResult =
  | { kind: 'response'; httpStatus: number; body: unknown; bodyIsJson: boolean; rawText: string; requestId?: string; durationMs: number }
  | { kind: 'network'; durationMs: number }
  | { kind: 'timeout'; durationMs: number }

/** فراخوانی خام زحل: Bearer + timeout با AbortSignal، بدون retry خودکار (هر فراخوانی هزینه دارد). */
export async function callZohal(config: ZohalClientConfig, path: string, payload: Record<string, unknown>): Promise<ZohalCallResult> {
  const fetchImpl = config.fetch ?? fetch
  const start = Date.now()

  let response: Response
  try {
    response = await fetchImpl(`${config.baseUrl}${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(config.timeoutMs),
    })
  } catch (error) {
    const durationMs = Date.now() - start
    if (error instanceof Error && error.name === 'TimeoutError') return { kind: 'timeout', durationMs }
    return { kind: 'network', durationMs }
  }

  const durationMs = Date.now() - start
  const rawText = await response.text()
  let body: unknown
  let bodyIsJson = true
  try {
    body = rawText ? JSON.parse(rawText) : {}
  } catch {
    bodyIsJson = false
  }

  return {
    kind: 'response',
    httpStatus: response.status,
    body,
    bodyIsJson,
    rawText,
    requestId: response.headers.get('x-request-id') ?? undefined,
    durationMs,
  }
}
