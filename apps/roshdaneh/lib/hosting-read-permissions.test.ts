import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GET as listGuests } from '@/app/api/hosting/dashboard/persons/route'
import { GET as listDeposits } from '@/app/api/hosting/deposits/route'
import { GET as listEntries } from '@/app/api/hosting/gate/entries/route'
import { GET as viewPhoto } from '@/app/api/hosting/reception/persons/[id]/photo/route'

const mocks = vi.hoisted(() => ({
  scope: vi.fn(),
  activeEvent: vi.fn(),
  event: vi.fn(),
  guests: vi.fn(),
  person: vi.fn(),
}))

vi.mock('@/bonyad/lib/auth', () => ({ authOptions: {} }))
vi.mock('@/bonyad/lib/hosting/tenant-scope', () => ({ getTenantScope: mocks.scope }))
vi.mock('@/bonyad/lib/hosting/db', () => ({
  Role: { ADMIN: 'ADMIN', OPERATOR: 'OPERATOR', SUPERADMIN: 'SUPERADMIN' },
  Module: { GATE: 'GATE', DEPOSIT: 'DEPOSIT', RECEPTION: 'RECEPTION' },
  EventStatus: { ACTIVE: 'ACTIVE', CLOSED: 'CLOSED' },
  PersonStatus: { REGISTERED: 'REGISTERED' },
}))
vi.mock('@/bonyad/lib/hosting/services/event-service', () => ({
  getActiveEvent: mocks.activeEvent,
  getEventOrThrow: mocks.event,
}))
vi.mock('@/bonyad/lib/hosting/services/stats-service', () => ({ listPersons: mocks.guests }))
vi.mock('@/bonyad/lib/hosting/services/person-service', () => ({ getPersonForPhotoView: mocks.person }))
vi.mock('@/bonyad/lib/hosting/services/deposit-service', () => ({}))
vi.mock('@/bonyad/lib/hosting/services/entry-service', () => ({}))
vi.mock('@/bonyad/lib/hosting/services/settings-service', () => ({}))
vi.mock('@/bonyad/lib/hosting/upload', () => ({}))

const operator = { tenantId: 'tenant', role: 'OPERATOR', modules: ['GATE'] }
const request = (path: string) => new NextRequest(`http://localhost/api/hosting/${path}`)

beforeEach(() => {
  vi.resetAllMocks()
  mocks.scope.mockResolvedValue({ tenantId: 'tenant', user: operator })
})

describe('مجوز خواندن اطلاعات میزبان', () => {
  it('مجوز تردد اجازهٔ خواندن امانت یا عکس ثبت‌نامی نمی‌دهد', async () => {
    expect((await listDeposits(request('deposits'))).status).toBe(403)
    expect((await viewPhoto(request('reception/persons/person/photo'), { params: Promise.resolve({ id: 'person' }) })).status).toBe(403)
    expect(mocks.activeEvent).not.toHaveBeenCalled()
    expect(mocks.person).not.toHaveBeenCalled()
  })

  it('نقش اپراتور برای خواندن تردد به مجوز همان ماژول نیاز دارد', async () => {
    mocks.scope.mockResolvedValue({ tenantId: 'tenant', user: { ...operator, modules: ['DEPOSIT'] } })
    expect((await listEntries(request('gate/entries'))).status).toBe(403)
    expect(mocks.activeEvent).not.toHaveBeenCalled()
  })

  it('اپراتور نمی‌تواند فهرست مهمانان دورهٔ گذشته را بخواند', async () => {
    mocks.event.mockResolvedValue({ id: 'closed', status: 'CLOSED' })
    expect((await listGuests(request('dashboard/persons?eventId=all'))).status).toBe(403)
    expect((await listGuests(request('dashboard/persons?eventId=closed'))).status).toBe(403)
    expect(mocks.guests).not.toHaveBeenCalled()
  })
})
