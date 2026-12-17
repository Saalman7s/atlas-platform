import { describe, expect, it } from 'vitest'
import { catalogAllows, catalogEntry, permissionCatalog } from './catalog'

describe('permission catalog', () => {
  it('contains unique resources with explicit action lists', () => {
    const resources = permissionCatalog.map(({ resource }) => resource)
    expect(new Set(resources).size).toBe(resources.length)
    expect(permissionCatalog.every(({ actions }) => actions.length > 0)).toBe(true)
  })

  it('does not infer permissions from a resource title', () => {
    expect(catalogAllows('club', 'view')).toBe(true)
    expect(catalogAllows('club', 'approve')).toBe(false)
    expect(catalogAllows('payment', 'manage')).toBe(true)
    expect(catalogEntry('organization-privilege')?.requiresLevelTwo).toBe(true)
  })
})
