/**
 * Shared Prisma text-search helpers for list API routes.
 * Supports multi-word full-name search (firstName + lastName).
 */

export type InsensitiveContains = { contains: string; mode: 'insensitive' }

export function normalizeSearch(search: string): string {
  return search.trim().replace(/\s+/g, ' ')
}

export function contains(term: string): InsensitiveContains {
  return { contains: term, mode: 'insensitive' }
}

export function fieldContains(field: string, term: string): Record<string, InsensitiveContains> {
  return { [field]: contains(term) }
}

/** OR conditions on direct string fields (e.g. title, code). */
export function buildTextFieldsOr(search: string, fields: string[]): Record<string, unknown>[] {
  const normalized = normalizeSearch(search)
  if (!normalized) return []
  return fields.map((field) => fieldContains(field, normalized))
}

/**
 * OR conditions for Personnel-like models with firstName / lastName.
 * "علی احمدی" matches firstName=علی AND lastName=احمدی (and reverse order).
 */
export function buildPersonFieldsOr(
  search: string,
  codeFields: string[] = ['personnelCode', 'nationalCode', 'pxdCode'],
): Record<string, unknown>[] {
  const normalized = normalizeSearch(search)
  if (!normalized) return []

  const conditions: Record<string, unknown>[] = [
    fieldContains('firstName', normalized),
    fieldContains('lastName', normalized),
    ...codeFields.map((field) => fieldContains(field, normalized)),
  ]

  const terms = normalized.split(' ').filter(Boolean)
  if (terms.length >= 2) {
    const first = terms[0]!
    const last = terms.slice(1).join(' ')
    conditions.push({
      AND: [fieldContains('firstName', first), fieldContains('lastName', last)],
    })
    conditions.push({
      AND: [fieldContains('firstName', last), fieldContains('lastName', first)],
    })
  }

  return conditions
}

/** Wrap personnel name search inside a relation (default: personnel). */
export function buildPersonRelationOr(
  search: string,
  relation = 'personnel',
  codeFields?: string[],
): Record<string, unknown>[] {
  const inner = buildPersonFieldsOr(search, codeFields)
  if (!inner.length) return []
  return [{ [relation]: { OR: inner } }]
}

/** Search supplier by name through a relation. */
export function buildSupplierRelationOr(
  search: string,
  relation = 'supplier',
): Record<string, unknown>[] {
  const normalized = normalizeSearch(search)
  if (!normalized) return []
  return [{ [relation]: fieldContains('name', normalized) }]
}

/** Merge multiple OR groups into a single Prisma OR filter. */
export function mergeSearchOr(
  ...groups: Record<string, unknown>[][]
): { OR: Record<string, unknown>[] } | undefined {
  const merged = groups.flat()
  return merged.length ? { OR: merged } : undefined
}
