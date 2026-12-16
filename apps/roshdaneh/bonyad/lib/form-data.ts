export class RequestBodyTooLargeError extends Error {
  constructor() {
    super('REQUEST_BODY_TOO_LARGE')
    this.name = 'RequestBodyTooLargeError'
  }
}

/** Buffers a request body only up to the supplied cap before invoking the platform parser. */
export async function readBodyWithLimit(request: Request, maxBytes: number) {
  const reader = request.body?.getReader()
  if (!reader) throw new Error('REQUEST_BODY_MISSING')
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined)
        throw new RequestBodyTooLargeError()
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }

  const body = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    body.set(chunk, offset)
    offset += chunk.byteLength
  }
  return body
}

export async function readFormDataWithLimit(request: Request, maxBytes: number): Promise<FormData> {
  const body = await readBodyWithLimit(request, maxBytes)
  return new Request(request.url, { method: request.method, headers: request.headers, body }).formData()
}
