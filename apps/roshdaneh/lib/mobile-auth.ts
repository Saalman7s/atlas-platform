import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { db as socialDb } from '@/lib/db'
import { db as foundationDb } from '@/bonyad/lib/db'

const ACCESS_TTL_SECONDS = 15 * 60
const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60
const HANDOFF_TTL_SECONDS = 60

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

export type MobileTokens = {
  accessToken: string
  refreshToken: string
  accessExpiresIn: number
  refreshExpiresIn: number
  user: MobileUser
}

type AccessPayload = {
  typ: 'access'
  sub: string
  role: string
  organizationId: string | null
  phone: string | null
  name: string
  email: string
  iat: number
  exp: number
}

type RefreshPayload = {
  typ: 'refresh'
  sub: string
  sid: string
  iat: number
  exp: number
}

export type HandoffRecord = {
  userId: string
  name: string
  email: string
  phone: string | null
  role: string
  organizationId: string | null
  expiresAt: number
}

const holder = globalThis as unknown as {
  __roshdanehMobileRefresh?: Map<string, { userId: string; expiresAt: number }>
  __roshdanehMobileHandoff?: Map<string, HandoffRecord>
}

const refreshSessions = (holder.__roshdanehMobileRefresh ??= new Map())
const handoffCodes = (holder.__roshdanehMobileHandoff ??= new Map())

function secret(): string {
  const value = process.env.MOBILE_AUTH_SECRET ?? process.env.NEXTAUTH_SECRET
  if (!value) throw new Error('NEXTAUTH_SECRET تنظیم نشده است')
  return value
}

function sign(payload: object): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const signature = createHmac('sha256', secret()).update(body).digest('base64url')
  return `${body}.${signature}`
}

function verify<T extends { exp: number; typ: string }>(token: string | undefined, typ: T['typ']): T | null {
  if (!token) return null
  const [body, signature] = token.split('.')
  if (!body || !signature) return null
  const expected = createHmac('sha256', secret()).update(body).digest('base64url')
  const actualBytes = Buffer.from(signature)
  const expectedBytes = Buffer.from(expected)
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) return null
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as T
    if (payload.typ !== typ || typeof payload.exp !== 'number' || payload.exp <= Math.floor(Date.now() / 1000)) return null
    return payload
  } catch {
    return null
  }
}

function pruneExpired() {
  const now = Date.now()
  for (const [sid, session] of refreshSessions) {
    if (session.expiresAt <= now) refreshSessions.delete(sid)
  }
  for (const [code, record] of handoffCodes) {
    if (record.expiresAt <= now) handoffCodes.delete(code)
  }
}

function accessTokenFor(user: MobileUser): string {
  const now = Math.floor(Date.now() / 1000)
  const payload: AccessPayload = {
    typ: 'access',
    sub: user.id,
    role: user.role,
    organizationId: user.organizationId,
    phone: user.phone,
    name: user.name,
    email: user.email,
    iat: now,
    exp: now + ACCESS_TTL_SECONDS,
  }
  return sign(payload)
}

function refreshTokenFor(userId: string): string {
  pruneExpired()
  const now = Math.floor(Date.now() / 1000)
  const sid = randomBytes(24).toString('base64url')
  const expiresAt = Date.now() + REFRESH_TTL_SECONDS * 1000
  refreshSessions.set(sid, { userId, expiresAt })
  const payload: RefreshPayload = { typ: 'refresh', sub: userId, sid, iat: now, exp: now + REFRESH_TTL_SECONDS }
  return sign(payload)
}

export function issueMobileTokens(user: MobileUser): MobileTokens {
  return {
    accessToken: accessTokenFor(user),
    refreshToken: refreshTokenFor(user.id),
    accessExpiresIn: ACCESS_TTL_SECONDS,
    refreshExpiresIn: REFRESH_TTL_SECONDS,
    user,
  }
}

export function verifyAccessToken(request: Request): AccessPayload | null {
  const header = request.headers.get('authorization')
  if (!header?.startsWith('Bearer ')) return null
  return verify<AccessPayload>(header.slice(7).trim(), 'access')
}

export async function rotateRefreshToken(token: unknown): Promise<MobileTokens | null> {
  if (typeof token !== 'string') return null
  const payload = verify<RefreshPayload>(token, 'refresh')
  if (!payload) return null
  const session = refreshSessions.get(payload.sid)
  if (!session || session.userId !== payload.sub || session.expiresAt <= Date.now()) return null
  refreshSessions.delete(payload.sid)
  return loadMobileSession(payload.sub)
}

export function revokeRefreshToken(token: unknown): void {
  if (typeof token !== 'string') return
  const payload = verify<RefreshPayload>(token, 'refresh')
  if (payload) refreshSessions.delete(payload.sid)
}

export async function loadMobileUser(userId: string): Promise<MobileUser | null> {
  const user = await socialDb.user.findUnique({
    where: { id: userId },
    select: { id: true, displayName: true, username: true, email: true, phone: true, role: true, organizationId: true, isActive: true, accountStatus: true },
  })
  if (!user || !user.isActive || user.accountStatus !== 'active') return null
  return {
    id: user.id,
    name: user.displayName || user.username,
    email: user.email,
    phone: user.phone,
    role: user.role,
    organizationId: user.organizationId,
  }
}

export async function loadMobileTenants(userId: string, organizationId: string | null): Promise<MobileTenant[]> {
  const memberships = await foundationDb.organizationMembership.findMany({
    where: { userId, active: true },
    select: { role: true, organization: { select: { id: true, name: true, slug: true, active: true } } },
  })
  const tenants: MobileTenant[] = memberships
    .filter((membership) => membership.organization.active)
    .map((membership) => ({
      id: membership.organization.id,
      name: membership.organization.name,
      slug: membership.organization.slug,
      role: membership.role,
    }))
  if (organizationId && !tenants.some((tenant) => tenant.id === organizationId)) {
    const organization = await foundationDb.organization.findUnique({
      where: { id: organizationId },
      select: { id: true, name: true, slug: true, active: true },
    })
    if (organization?.active) {
      tenants.unshift({ id: organization.id, name: organization.name, slug: organization.slug, role: 'member' })
    }
  }
  return tenants
}

export async function loadMobileSession(userId: string): Promise<MobileTokens | null> {
  const user = await loadMobileUser(userId)
  if (!user) return null
  return issueMobileTokens(user)
}

export function issueHandoffCode(record: Omit<HandoffRecord, 'expiresAt'>): { code: string; expiresInSeconds: number } {
  pruneExpired()
  const code = randomBytes(24).toString('base64url')
  handoffCodes.set(code, { ...record, expiresAt: Date.now() + HANDOFF_TTL_SECONDS * 1000 })
  return { code, expiresInSeconds: HANDOFF_TTL_SECONDS }
}

export function redeemHandoffCode(code: unknown): HandoffRecord | null {
  if (typeof code !== 'string') return null
  const record = handoffCodes.get(code)
  if (!record) return null
  handoffCodes.delete(code)
  if (record.expiresAt <= Date.now()) return null
  return record
}

export type MobileIdentity = { userId: string; organizationId: string }

export async function resolveMobileIdentity(request: Request): Promise<MobileIdentity | null> {
  const payload = verifyAccessToken(request)
  if (!payload) return null
  const user = await loadMobileUser(payload.sub)
  if (!user) return null
  const tenants = await loadMobileTenants(user.id, user.organizationId)
  const requested = request.headers.get('x-tenant-id')?.trim()
  if (requested) {
    return tenants.some((tenant) => tenant.id === requested) ? { userId: user.id, organizationId: requested } : null
  }
  const fallback = user.organizationId && tenants.some((tenant) => tenant.id === user.organizationId)
    ? user.organizationId
    : tenants[0]?.id
  return fallback ? { userId: user.id, organizationId: fallback } : null
}
