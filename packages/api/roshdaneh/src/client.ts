import type {
  AttendanceOverview,
  AttendanceSessionInput,
  CreateAttendanceResponse,
  MobileClubResponse,
  MobileClubsResponse,
  MobileProfileResponse,
  MobileProfileUpdate,
  NotificationInbox,
  NotificationPreferences,
  NotificationPreferencesResponse,
} from './types'

export type RoshdanehAuth = {
  accessToken: string
  tenantId?: string | null
}

export type RoshdanehClientOptions = {
  baseUrl: string
}

export class RoshdanehApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'RoshdanehApiError'
    this.status = status
  }
}

export function isRoshdanehApiError(error: unknown): error is RoshdanehApiError {
  return error instanceof RoshdanehApiError
}

export function createIdempotencyKey(): string {
  const cryptoValue = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto
  if (cryptoValue?.randomUUID) return `mob-${cryptoValue.randomUUID()}`
  const random = Math.random().toString(36).slice(2, 12)
  return `mob-${Date.now().toString(36)}-${random}-${Math.random().toString(36).slice(2, 10)}`
}

function authHeaders(auth: RoshdanehAuth): Record<string, string> {
  const headers: Record<string, string> = { Authorization: `Bearer ${auth.accessToken}` }
  if (auth.tenantId) headers['X-Tenant-Id'] = auth.tenantId
  return headers
}

export type RoshdanehClient = ReturnType<typeof createRoshdanehClient>

export function createRoshdanehClient(options: RoshdanehClientOptions) {
  const baseUrl = options.baseUrl.replace(/\/+$/, '')

  async function request<T>(path: string, auth: RoshdanehAuth, init: RequestInit = {}): Promise<T> {
    let response: Response
    try {
      response = await fetch(`${baseUrl}${path}`, {
        ...init,
        headers: {
          ...(init.body ? { 'Content-Type': 'application/json' } : {}),
          ...authHeaders(auth),
          ...(init.headers ?? {}),
        },
      })
    } catch {
      throw new RoshdanehApiError(0, 'ارتباط با سرور برقرار نشد.')
    }
    const body = (await response.json().catch(() => null)) as (T & { error?: string }) | null
    if (!response.ok) {
      throw new RoshdanehApiError(response.status, body?.error ?? 'خطای ناشناخته رخ داد.')
    }
    return body as T
  }

  return {
    getAttendance(auth: RoshdanehAuth) {
      return request<AttendanceOverview>('/api/attendance', auth)
    },
    createAttendanceSession(auth: RoshdanehAuth, input: AttendanceSessionInput, idempotencyKey?: string) {
      return request<CreateAttendanceResponse>('/api/attendance', auth, {
        method: 'POST',
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
        body: JSON.stringify(input),
      })
    },
    getNotifications(auth: RoshdanehAuth) {
      return request<NotificationInbox>('/api/mobile/notifications', auth)
    },
    markNotificationsRead(auth: RoshdanehAuth, id?: string) {
      return request<{ ok: true; unreadCount: number }>('/api/mobile/notifications', auth, {
        method: 'PATCH',
        body: JSON.stringify(id ? { id } : { all: true }),
      })
    },
    getProfile(auth: RoshdanehAuth) {
      return request<MobileProfileResponse>('/api/mobile/profile', auth)
    },
    updateProfile(auth: RoshdanehAuth, input: MobileProfileUpdate) {
      return request<MobileProfileResponse>('/api/mobile/profile', auth, {
        method: 'PATCH',
        body: JSON.stringify(input),
      })
    },
    getClubs(auth: RoshdanehAuth) {
      return request<MobileClubsResponse>('/api/mobile/clubs', auth)
    },
    getClub(auth: RoshdanehAuth, clubId: string) {
      return request<MobileClubResponse>(`/api/mobile/clubs/${encodeURIComponent(clubId)}`, auth)
    },
    getNotificationPreferences(auth: RoshdanehAuth) {
      return request<NotificationPreferencesResponse>('/api/mobile/notifications/preferences', auth)
    },
    updateNotificationPreferences(auth: RoshdanehAuth, channels: NotificationPreferences) {
      return request<NotificationPreferencesResponse>('/api/mobile/notifications/preferences', auth, {
        method: 'PATCH',
        body: JSON.stringify({ channels }),
      })
    },
  }
}
