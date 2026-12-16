import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import * as SecureStore from 'expo-secure-store'
import {
  apiLogout,
  apiMe,
  apiRefresh,
  apiRequestOtp,
  apiVerifyOtp,
  apiWebHandoff,
  isApiError,
  type MobileTenant,
  type MobileUser,
} from './api'

const ACCESS_KEY = 'roshdaneh.mobile.accessToken'
const REFRESH_KEY = 'roshdaneh.mobile.refreshToken'
const TENANT_KEY = 'roshdaneh.mobile.tenantId'

type AuthState = {
  status: 'loading' | 'signedOut' | 'signedIn'
  user: MobileUser | null
  tenants: MobileTenant[]
  activeTenantId: string | null
  requestOtp: (mobile: string) => Promise<void>
  signInWithOtp: (mobile: string, code: string) => Promise<void>
  switchTenant: (tenantId: string) => Promise<void>
  webHandoffUrl: (next: string) => Promise<string>
  withFreshToken: <T>(action: (accessToken: string) => Promise<T>) => Promise<T>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthState['status']>('loading')
  const [user, setUser] = useState<MobileUser | null>(null)
  const [tenants, setTenants] = useState<MobileTenant[]>([])
  const [activeTenantId, setActiveTenantId] = useState<string | null>(null)
  const accessTokenRef = useRef<string | null>(null)
  const refreshTokenRef = useRef<string | null>(null)

  const persistTokens = useCallback(async (accessToken: string, refreshToken: string) => {
    accessTokenRef.current = accessToken
    refreshTokenRef.current = refreshToken
    await SecureStore.setItemAsync(ACCESS_KEY, accessToken)
    await SecureStore.setItemAsync(REFRESH_KEY, refreshToken)
  }, [])

  const clearSession = useCallback(async () => {
    accessTokenRef.current = null
    refreshTokenRef.current = null
    setUser(null)
    setTenants([])
    setActiveTenantId(null)
    setStatus('signedOut')
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_KEY),
      SecureStore.deleteItemAsync(REFRESH_KEY),
      SecureStore.deleteItemAsync(TENANT_KEY),
    ])
  }, [])

  const applySession = useCallback(
    async (session: { accessToken: string; refreshToken: string; user: MobileUser; tenants: MobileTenant[] }) => {
      await persistTokens(session.accessToken, session.refreshToken)
      setUser(session.user)
      setTenants(session.tenants)
      const storedTenant = await SecureStore.getItemAsync(TENANT_KEY)
      const validStored = session.tenants.find((tenant) => tenant.id === storedTenant)
      const nextTenant = validStored?.id ?? session.tenants[0]?.id ?? null
      setActiveTenantId(nextTenant)
      if (nextTenant) await SecureStore.setItemAsync(TENANT_KEY, nextTenant)
      setStatus('signedIn')
    },
    [persistTokens],
  )

  const refreshSession = useCallback(async () => {
    const refreshToken = refreshTokenRef.current
    if (!refreshToken) throw { status: 401, message: 'نشست معتبر نیست.' }
    try {
      const session = await apiRefresh(refreshToken)
      await applySession(session)
      return session
    } catch (error) {
      await clearSession()
      throw error
    }
  }, [applySession, clearSession])

  useEffect(() => {
    let cancelled = false
    async function restore() {
      try {
        const [accessToken, refreshToken, storedTenant] = await Promise.all([
          SecureStore.getItemAsync(ACCESS_KEY),
          SecureStore.getItemAsync(REFRESH_KEY),
          SecureStore.getItemAsync(TENANT_KEY),
        ])
        if (!accessToken || !refreshToken) {
          if (!cancelled) setStatus('signedOut')
          return
        }
        accessTokenRef.current = accessToken
        refreshTokenRef.current = refreshToken
        let profile
        try {
          profile = await apiMe(accessToken)
        } catch (error) {
          if (isApiError(error) && error.status === 401) {
            const session = await apiRefresh(refreshToken)
            await persistTokens(session.accessToken, session.refreshToken)
            profile = { user: session.user, tenants: session.tenants }
          } else {
            throw error
          }
        }
        if (cancelled) return
        setUser(profile.user)
        setTenants(profile.tenants)
        const nextTenant = profile.tenants.find((tenant) => tenant.id === storedTenant)?.id ?? profile.tenants[0]?.id ?? null
        setActiveTenantId(nextTenant)
        if (nextTenant) await SecureStore.setItemAsync(TENANT_KEY, nextTenant)
        setStatus('signedIn')
      } catch {
        if (!cancelled) await clearSession()
      }
    }
    void restore()
    return () => {
      cancelled = true
    }
  }, [clearSession, persistTokens])

  const requestOtp = useCallback(async (mobile: string) => {
    await apiRequestOtp(mobile)
  }, [])

  const signInWithOtp = useCallback(
    async (mobile: string, code: string) => {
      const session = await apiVerifyOtp(mobile, code)
      await applySession(session)
    },
    [applySession],
  )

  const switchTenant = useCallback(
    async (tenantId: string) => {
      if (!tenants.some((tenant) => tenant.id === tenantId)) return
      setActiveTenantId(tenantId)
      await SecureStore.setItemAsync(TENANT_KEY, tenantId)
    },
    [tenants],
  )

  const withFreshToken = useCallback(
    async <T,>(action: (accessToken: string) => Promise<T>): Promise<T> => {
      const token = accessTokenRef.current
      if (!token) throw { status: 401, message: 'نشست معتبر نیست.' }
      try {
        return await action(token)
      } catch (error) {
        if (!isApiError(error) || error.status !== 401) throw error
        const session = await refreshSession()
        return action(session.accessToken)
      }
    },
    [refreshSession],
  )

  const webHandoffUrl = useCallback(
    async (next: string) => {
      const result = await withFreshToken((token) => apiWebHandoff(token, activeTenantId, next))
      return result.url
    },
    [activeTenantId, withFreshToken],
  )

  const signOut = useCallback(async () => {
    const refreshToken = refreshTokenRef.current
    if (refreshToken) {
      await apiLogout(refreshToken).catch(() => undefined)
    }
    await clearSession()
  }, [clearSession])

  const value = useMemo<AuthState>(
    () => ({
      status,
      user,
      tenants,
      activeTenantId,
      requestOtp,
      signInWithOtp,
      switchTenant,
      webHandoffUrl,
      withFreshToken,
      signOut,
    }),
    [status, user, tenants, activeTenantId, requestOtp, signInWithOtp, switchTenant, webHandoffUrl, withFreshToken, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
