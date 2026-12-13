import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { POST as recordLegacyEntry } from '@/app/api/mizban/gate/route'
import { POST as registerLegacyGuest } from '@/app/api/mizban/register/route'
import { currentUser as currentHostingUser, hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { getTenantScope as getHostingTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { getTenantScope as getLegacyTenantScope } from '@/lib/tenant-scope'

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  socialAccount: vi.fn(),
  legacyTenant: vi.fn(),
  legacyEvent: vi.fn(),
  organization: vi.fn(),
  membership: vi.fn(),
  upsertTenant: vi.fn(),
  levelTwo: vi.fn(),
  upsertSettings: vi.fn(),
}))

vi.mock('next-auth/next', () => ({ getServerSession: mocks.session }))
vi.mock('next/navigation', () => ({ redirect: (url: string) => { throw new Error(url) } }))
vi.mock('@/lib/governance/level-two', () => ({ hasLevelTwo: mocks.levelTwo }))
vi.mock('@/lib/auth', () => ({ authOptions: {} }))
vi.mock('@/bonyad/lib/auth', () => ({ authOptions: {} }))
vi.mock('@/lib/db', () => ({ db: { user: { findUnique: mocks.socialAccount } } }))
vi.mock('@/lib/mizban-db', () => ({
  Role: { ADMIN: 'ADMIN', OPERATOR: 'OPERATOR', SUPERADMIN: 'SUPERADMIN' },
  mizbanDb: { tenant: { findFirst: mocks.legacyTenant }, event: { findFirst: mocks.legacyEvent } },
}))
vi.mock('@/bonyad/lib/db', () => ({
  db: {
    organization: { findFirst: mocks.organization },
    organizationMembership: { findFirst: mocks.membership },
    tenant: { upsert: mocks.upsertTenant },
    tenantSettings: { upsert: mocks.upsertSettings },
  },
}))
vi.mock('@/bonyad/lib/hosting/db', async () => ({
  db: (await import('@/bonyad/lib/db')).db,
  Role: { ADMIN: 'ADMIN', OPERATOR: 'OPERATOR', SUPERADMIN: 'SUPERADMIN' },
  Module: { RECEPTION: 'RECEPTION', GATE: 'GATE', DEPOSIT: 'DEPOSIT' },
}))

beforeEach(() => {
  vi.resetAllMocks()
})

describe('دسترسی میزبان قدیمی', () => {
  it('درخواست مهمان را پیش از دسترسی به داده‌های میزبان رد می‌کند', async () => {
    const request = new NextRequest('http://localhost/api/mizban/register', { method: 'POST' })
    expect((await registerLegacyGuest(request)).status).toBe(401)
    expect(mocks.socialAccount).not.toHaveBeenCalled()
    expect(mocks.legacyTenant).not.toHaveBeenCalled()
  })

  it.each([
    { isSuperuser: false, isActive: true, accountStatus: 'active' },
    { isSuperuser: true, isActive: false, accountStatus: 'active' },
    { isSuperuser: true, isActive: true, accountStatus: 'suspended' },
  ])('مجوز را از حساب فعال می‌خواند و به نقش نشست اعتماد نمی‌کند', async (account) => {
    mocks.session.mockResolvedValue({ user: { id: 'user', role: 'ADMIN' } })
    mocks.socialAccount.mockResolvedValue(account)
    const request = new NextRequest('http://localhost/api/mizban/gate', { method: 'POST' })
    expect((await recordLegacyEntry(request)).status).toBe(403)
    await expect(getLegacyTenantScope()).rejects.toThrow('/dashboard/hosting/no-access')
    expect(mocks.legacyTenant).not.toHaveBeenCalled()
    expect(mocks.legacyEvent).not.toHaveBeenCalled()
  })

  it('مدیر ارشد فعال را به مستأجر فعال میزبان قدیمی محدود می‌کند', async () => {
    mocks.session.mockResolvedValue({ user: { id: 'admin' } })
    mocks.socialAccount.mockResolvedValue({ isSuperuser: true, isActive: true, accountStatus: 'active', username: 'admin' })
    mocks.legacyTenant.mockResolvedValue({ id: 'legacy', name: 'میزبان' })
    await expect(getLegacyTenantScope()).resolves.toMatchObject({ tenantId: 'legacy', user: { role: 'ADMIN' } })
    expect(mocks.legacyTenant).toHaveBeenCalledWith(expect.objectContaining({ where: { active: true } }))
  })
})

describe('دسترسی میزبان سازمانی', () => {
  it('نقش مدیریتی نشست بدون عضویت فعال مجوز یا داده نمی‌دهد', async () => {
    mocks.session.mockResolvedValue({ user: { id: 'user', organizationId: 'org', role: 'ADMIN' } })
    mocks.membership.mockResolvedValue(null)
    await expect(getHostingTenantScope()).resolves.toMatchObject({ tenantId: null, user: { role: 'OPERATOR', modules: [] } })
    expect(mocks.membership).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: 'user', organizationId: 'org', active: true, organization: { active: true } },
    }))
    expect(mocks.upsertTenant).not.toHaveBeenCalled()
  })

  it('عضویت سازمانی بدون ماژول میزبان باعث آماده‌سازی مستأجر نمی‌شود', async () => {
    mocks.session.mockResolvedValue({ user: { id: 'user', organizationId: 'org', role: 'PERSONNEL' } })
    mocks.membership.mockResolvedValue({ organizationId: 'org', role: 'PERSONNEL', hostingModules: [] })

    await expect(getHostingTenantScope()).resolves.toMatchObject({ tenantId: null, user: { modules: [] } })
    expect(mocks.upsertTenant).not.toHaveBeenCalled()
  })

  it('نقش و ماژول‌ها را از عضویت سازمان جاری می‌گیرد', async () => {
    mocks.session.mockResolvedValue({ user: { id: 'user', organizationId: 'org', role: 'ADMIN' } })
    mocks.membership.mockResolvedValue({ organizationId: 'org', role: 'OPERATOR', hostingModules: ['GATE'] })
    const user = await currentHostingUser()
    expect(user).toMatchObject({ tenantId: 'org', role: 'OPERATOR', modules: ['GATE'] })
    expect(hasModuleAccess(user!, 'GATE')).toBe(true)
    expect(hasModuleAccess(user!, 'DEPOSIT')).toBe(false)
  })

  it('مدیریت میزبان بدون سطح دو فقط به ماژول‌های تخصیص‌یافته محدود می‌ماند', async () => {
    mocks.session.mockResolvedValue({ user: { id: 'manager', organizationId: 'org', role: 'ADMIN' } })
    mocks.membership.mockResolvedValue({ organizationId: 'org', role: 'ADMIN', hostingModules: ['GATE'] })
    mocks.levelTwo.mockResolvedValue(false)
    expect(await currentHostingUser()).toMatchObject({ role: 'OPERATOR', modules: ['GATE'] })
    mocks.levelTwo.mockResolvedValue(true)
    expect(await currentHostingUser()).toMatchObject({ role: 'ADMIN', modules: ['RECEPTION', 'GATE', 'DEPOSIT'] })
  })

  it('دسترسی به مستأجر آماده هیچ نوشتن اضافه‌ای ایجاد نمی‌کند', async () => {
    mocks.session.mockResolvedValue({ user: { id: 'operator', organizationId: 'org' } })
    mocks.membership.mockResolvedValue({ organizationId: 'org', role: 'OPERATOR', hostingModules: ['GATE'] })
    const fields = { name: 'میزبان', slug: 'venue', active: true }
    mocks.organization.mockResolvedValue({ id: 'org', ...fields, hostingTenant: { id: 'org', ...fields, settings: { id: 'settings' } } })
    expect(await getHostingTenantScope()).toMatchObject({ tenantId: 'org' })
    expect(mocks.upsertTenant).not.toHaveBeenCalled()
    expect(mocks.upsertSettings).not.toHaveBeenCalled()
  })
})
