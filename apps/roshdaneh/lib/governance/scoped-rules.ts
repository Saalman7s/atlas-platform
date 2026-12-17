import { z } from 'zod'
import { catalogAllows } from './catalog'

// Only permissions with an existing resource-level enforcement path are configurable.
export const scopedResources = {
  club: ['view'],
  subdivision: ['view', 'manage'],
  'subdivision-roster': ['view'],
  attendance: ['view', 'export'],
  report: ['view'],
  'attendance-notification': ['view'],
  payment: ['view', 'inspect', 'approve', 'reject', 'export', 'manage'],
  'financial-management': ['view', 'inspect', 'approve', 'reject', 'export', 'manage', 'audit'],
  'file-storage': ['view', 'create', 'delete', 'export', 'manage'],
  messaging: ['view', 'create', 'edit', 'delete', 'manage', 'audit'],
} as const

export const scopedRule = z.strictObject({
  resource: z.enum(['club', 'subdivision', 'subdivision-roster', 'attendance', 'report', 'attendance-notification', 'payment', 'financial-management', 'file-storage', 'messaging']),
  action: z.enum(['view', 'create', 'edit', 'delete', 'inspect', 'approve', 'reject', 'manage', 'assign', 'export', 'audit']),
  effect: z.enum(['ALLOW', 'DENY']),
  delegable: z.boolean().default(false),
}).refine(({ resource, action, effect, delegable }) => catalogAllows(resource, action)
  && (scopedResources[resource] as readonly string[]).includes(action)
  && (effect === 'ALLOW' || !delegable))

export type ScopedRule = z.infer<typeof scopedRule>
