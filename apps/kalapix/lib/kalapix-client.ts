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
      const err = payload as { message?: string; error?: string }
      throw new Error(err.message ?? err.error ?? 'خطا در دریافت اطلاعات')
    }
    throw new Error('خطا در دریافت اطلاعات')
  }

  return payload as T
}
