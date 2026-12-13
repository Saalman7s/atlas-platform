import { describe, expect, it } from 'vitest'
import { allow, authorize, canDelegate, clubScope, organizationScope, platformScope, type Actor, type Grant, type Scope } from './governance/policy'

const now = new Date('2026-12-13T00:00:00Z')
const before = new Date(now.getTime() - 1)
const after = new Date(now.getTime() + 1)
const org = organizationScope('org')
const club = clubScope('org', 'club')
const team: Scope = [...club, { kind: 'team', id: 'team' }]
const roster: Scope = [...team, { kind: 'attendance-list', id: 'list' }]
const view = { action: 'view', resource: 'attendance' } as const
const exportAttendance = { ...view, action: 'export' } as const
const actor = (grants: Grant[]): Actor => ({ id: 'viewer', grants })
const decide = (grants: Grant[], scope: Scope, permission = view) => authorize(actor(grants), permission, scope, { now })

describe('governance policy', () => {
  it('denies by default and binds the resource, action and full ancestry', () => {
    expect(decide([], club).allowed).toBe(false)
    expect(decide(allow(team, [view]), roster).allowed).toBe(true)
    expect(decide(allow(team, [view]), [...clubScope('other-org', 'club'), ...roster.slice(2)]).allowed).toBe(false)
    expect(decide(allow(team, [view]), [...club, { kind: 'team', id: 'other-team' }, roster[3]]).allowed).toBe(false)
    expect(authorize(actor(allow(club, [view])), exportAttendance, club).allowed).toBe(false)
    expect(authorize(actor(allow(club, [view])), { action: 'view', resource: 'club' }, club).allowed).toBe(false)
  })

  it('uses the narrower allow and honors any applicable deny in either assignment order', () => {
    const grants = [...allow(platformScope, [view]), ...allow(club, [view]), ...allow(team, [view])]
    expect(decide(grants, roster)).toEqual({ allowed: true, scope: team })
    const deny = { ...view, scope: club, effect: 'deny' } as const
    expect(decide([...grants, deny], roster)).toEqual({ allowed: false })
    expect(decide([deny, ...[...grants].reverse()], roster)).toEqual({ allowed: false })
    expect(decide([deny, ...grants], clubScope('org', 'another')).allowed).toBe(true)
    const listOnly = allow(roster, [view])
    expect(decide(listOnly, [...team, { kind: 'attendance-list', id: 'another-list' }]).allowed).toBe(false)
  })

  it('applies starts, expiry and revocation at the exact boundary', () => {
    const [grant] = allow(org, [view])
    expect(decide([{ ...grant, startsAt: after }], club).allowed).toBe(false)
    expect(decide([{ ...grant, startsAt: now, expiresAt: after }], club).allowed).toBe(true)
    expect(decide([{ ...grant, startsAt: before, expiresAt: now }], club).allowed).toBe(false)
    expect(decide([{ ...grant, revokedAt: now }], club).allowed).toBe(false)
    expect(decide([{ ...grant, revokedAt: after }], club).allowed).toBe(true)
  })

  it('rejects approval of an unresolved subject or of the actor', () => {
    const approve = { action: 'approve', resource: 'attendance-excuse' } as const
    const reviewer = actor(allow(club, [approve]))
    expect(authorize(reviewer, approve, club, { now }).allowed).toBe(false)
    expect(authorize(reviewer, approve, club, { now, subjectId: reviewer.id }).allowed).toBe(false)
    expect(authorize(reviewer, approve, club, { now, subjectId: 'member' }).allowed).toBe(true)
  })

  it('delegates only permissions, subtrees and validity intervals held explicitly by the actor', () => {
    const later = new Date(now.getTime() + 100)
    const authority = allow(club, [view, { action: 'delegate', resource: 'attendance' }]).map((grant) => ({ ...grant, expiresAt: later }))
    const proposed: Grant = { ...view, effect: 'allow', scope: team, expiresAt: later }
    expect(canDelegate(actor(authority), proposed, now)).toBe(true)
    expect(canDelegate(actor(authority.slice(0, 1)), proposed, now)).toBe(false)
    expect(canDelegate(actor(authority), { ...proposed, scope: org }, now)).toBe(false)
    expect(canDelegate(actor(authority), { ...proposed, expiresAt: null }, now)).toBe(false)
    expect(canDelegate(actor(authority), { ...proposed, action: 'export' }, now)).toBe(false)
    expect(canDelegate(actor([...authority, { ...view, effect: 'deny', scope: roster, startsAt: after }]), proposed, now)).toBe(false)
  })
})
