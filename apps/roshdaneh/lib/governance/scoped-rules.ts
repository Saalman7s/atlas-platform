import { z } from 'zod'

// Only permissions with an existing resource-level enforcement path are configurable.
export const scopedResources = {
  club: ['view'],
  subdivision: ['view', 'manage'],
  'subdivision-roster': ['view'],
  attendance: ['view', 'export'],
  report: ['view'],
  'attendance-notification': ['view'],
} as const

export const scopedRule = z.strictObject({
  resource: z.enum(['club', 'subdivision', 'subdivision-roster', 'attendance', 'report', 'attendance-notification']),
  action: z.enum(['view', 'manage', 'export']),
  effect: z.enum(['ALLOW', 'DENY']),
  delegable: z.boolean().default(false),
}).refine(({ resource, action, effect, delegable }) => (scopedResources[resource] as readonly string[]).includes(action)
  && (effect === 'ALLOW' || !delegable))

export type ScopedRule = z.infer<typeof scopedRule>
