export async function aippRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`/api/aipp/${path}`, {
    ...init,
    cache: 'no-store',
  });

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  const payload = isJson
    ? ((await response.json()) as unknown)
    : ((await response.text()) as unknown);

  if (!response.ok) {
    if (typeof payload === 'object' && payload !== null) {
      const err = payload as { message?: string; error?: string };
      throw new Error(err.message ?? err.error ?? 'API request failed');
    }
    throw new Error('API request failed');
  }

  return payload as T;
}
