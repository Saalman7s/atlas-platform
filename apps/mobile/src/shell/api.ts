import Constants from 'expo-constants'
import { brand } from './brand'

export const apiBaseUrl = (process.env.EXPO_PUBLIC_API_URL ?? brand.apiBaseUrl).replace(/\/+$/, '')

export type MobileUser = {
  id: string
  name: string
  email: string
  phone: string | null
  role: string
  organizationId: string | null
}

export type MobileTenant = {
  id: string
  name: string
  slug: string
  role: string
}

export type AuthSession = {
  accessToken: string
  refreshToken: string
  accessExpiresIn: number
  refreshExpiresIn: number
  user: MobileUser
  tenants: MobileTenant[]
}

export type ApiError = { status: number; message: string }

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init.headers ?? {}) },
    })
  } catch {
    throw { status: 0, message: 'ارتباط با سرور برقرار نشد.' } satisfies ApiError
  }
  const body = (await response.json().catch(() => null)) as (T & { error?: string }) | null
  if (!response.ok) {
    throw { status: response.status, message: body?.error ?? 'خطای ناشناخته رخ داد.' } satisfies ApiError
  }
  return body as T
}

export function isApiError(error: unknown): error is ApiError {
  return typeof error === 'object' && error !== null && 'message' in error && 'status' in error
}

export function apiRequestOtp(mobile: string) {
  return request<{ ok: true; expiresInSeconds: number }>('/api/mobile/auth/otp/request', {
    method: 'POST',
    body: JSON.stringify({ mobile }),
  })
}

export function apiVerifyOtp(mobile: string, code: string) {
  return request<AuthSession>('/api/mobile/auth/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ mobile, code }),
  })
}

export function apiRefresh(refreshToken: string) {
  return request<AuthSession>('/api/mobile/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  })
}

export function apiLogout(refreshToken: string) {
  return request<{ ok: true }>('/api/mobile/auth/logout', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  })
}

export function apiMe(accessToken: string) {
  return request<{ user: MobileUser; tenants: MobileTenant[] }>('/api/mobile/auth/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

export function apiWebHandoff(accessToken: string, tenantId: string | null, next: string) {
  return request<{ code: string; next: string; expiresInSeconds: number; url: string }>('/api/mobile/web-handoff', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ tenantId, next }),
  })
}

export function absoluteUrl(path: string): string {
  return path.startsWith('http://') || path.startsWith('https://') ? path : `${apiBaseUrl}${path}`
}

export const appExtra = (Constants.expoConfig?.extra ?? {}) as { brandSlug?: string }
