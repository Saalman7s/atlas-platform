export async function kalapixRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/kalapix/${path}`, {
    ...init,
    cache: 'no-store',
  })

  const contentType = response.headers.get('content-type') ?? ''
  const isJson = contentType.includes('application/json')
  const payload = isJson ? ((await response.json()) as unknown) : ((await response.text()) as unknown)

  if (!response.ok) {
    if (typeof payload === 'object' && payload !== null) {
      // KPX-M13 correction: Nest's ValidationPipe sends `message` as a
      // string[] (one entry per failed field), not a string — showing that
      // array un-joined (or dropping it) is how a real server-side Persian
      // reason silently turned into a generic/English toast.
      const err = payload as { message?: string | string[]; error?: string }
      const message = Array.isArray(err.message) ? err.message.join('؛ ') : err.message
      throw new Error(message ?? err.error ?? 'خطا در دریافت اطلاعات')
    }
    throw new Error('خطا در دریافت اطلاعات')
  }

  return payload as T
}
