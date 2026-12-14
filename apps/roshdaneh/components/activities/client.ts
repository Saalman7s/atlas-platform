export async function readActivityJson<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null)
  if (!response.ok || !body) throw new Error(body?.error || 'ارتباط با سرویس فعالیت برقرار نشد.')
  return body as T
}

export const activityCatalogKey = ['personal-activity-catalog'] as const
export const activityTimelineKey = ['my-personal-activities'] as const
