import { z } from 'zod'

export const identifier = z.string().trim().min(1).max(100)
const key = z.string().trim().regex(/^[a-z][a-z0-9_]{0,59}$/).refine((value) => !['constructor', 'prototype'].includes(value))
const label = z.string().trim().min(2).max(80)
const fieldBase = { key, label, required: z.boolean() }
const fields = z.array(z.discriminatedUnion('kind', [
  z.strictObject({ ...fieldBase, kind: z.literal('text'), max: z.number().int().min(1).max(1000) }),
  z.strictObject({ ...fieldBase, kind: z.literal('number'), min: z.number().finite(), max: z.number().finite() }),
  z.strictObject({ ...fieldBase, kind: z.literal('choice'), options: z.array(label).min(1).max(20) }),
  z.strictObject({ ...fieldBase, kind: z.literal('boolean') }),
])).max(12).superRefine((entries, context) => {
  const keys = new Set<string>()
  for (const [index, field] of entries.entries()) {
    if (keys.has(field.key) || field.kind === 'number' && field.max < field.min
      || field.kind === 'choice' && new Set(field.options).size !== field.options.length) {
      context.addIssue({ code: 'custom', path: [index], message: 'تعریف فیلد نامعتبر است.' })
    }
    keys.add(field.key)
  }
})

export type ActivityField = z.infer<typeof fields>[number]
export type ActivityValue = string | number | boolean
export const formFields = fields

export const activityInput = z.strictObject({
  requestId: z.uuid(),
  formId: identifier,
  occurredAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
  durationMinutes: z.number().int().min(1).max(1440).optional(),
  visibility: z.enum(['PRIVATE', 'PUBLIC']).default('PRIVATE'),
  bookId: identifier.optional(),
  endingPage: z.number().int().min(1).max(100000).optional(),
  values: z.record(key, z.union([z.string().max(1000), z.number().finite(), z.boolean()])).default({}),
}).refine(({ values }) => Object.keys(values).length <= 12)

const reauthPassword = z.unknown().optional()
export const catalogAction = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('category'), key, label, parentId: identifier.optional(), reauthPassword }),
  z.strictObject({ action: z.literal('type'), key, label, categoryId: identifier, fields, reauthPassword }),
  z.strictObject({ action: z.literal('version'), typeId: identifier, fields, reauthPassword }),
])

export function validateValues(definitions: ActivityField[], values: Record<string, ActivityValue>) {
  const fieldsByKey = new Set(definitions.map((field) => field.key))
  if (Object.keys(values).some((value) => !fieldsByKey.has(value))) return null
  const result: [string, ActivityValue][] = []
  for (const field of definitions) {
    const value = Object.hasOwn(values, field.key) ? values[field.key] : undefined
    if (value === undefined || typeof value === 'string' && !value.trim()) {
      if (field.required) return null
      continue
    }
    if (field.kind === 'text' && typeof value === 'string' && value.trim().length <= field.max) {
      result.push([field.key, value.trim()])
    } else if (field.kind === 'number' && typeof value === 'number' && value >= field.min && value <= field.max) {
      result.push([field.key, value])
    } else if (field.kind === 'choice' && typeof value === 'string' && field.options.includes(value) || field.kind === 'boolean' && typeof value === 'boolean') {
      result.push([field.key, value])
    } else {
      return null
    }
  }
  return Object.fromEntries(result)
}
