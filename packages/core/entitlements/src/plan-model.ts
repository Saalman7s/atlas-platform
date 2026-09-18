import type { PlanModel, ResolveInput } from './types'

export function definePlanModel<Cap extends string>(m: PlanModel<Cap>): PlanModel<Cap> {
  return m
}

export function resolveCapabilities<Cap extends string>(
  model: PlanModel<Cap>,
  input: ResolveInput,
): Set<Cap> {
  const result = new Set<Cap>((input.customGrants ?? []) as Cap[])

  if (model.grantOnlyRoles?.includes(input.roleKey)) return result

  const planExists = model.plans.some((p) => p.key === input.planKey)
  if (!planExists) {
    console.warn(
      `[@atlas/entitlements] unknown planKey "${input.planKey}" (role "${input.roleKey}") — resolving to an empty capability set`,
    )
    return result
  }

  if (model.mode === 'matrix') {
    const caps = model.grants[`${input.roleKey}:${input.planKey}`] ?? []
    for (const cap of caps) result.add(cap)
    return result
  }

  // levels: accumulate every level in chain order, up to and including planKey
  for (const plan of model.plans) {
    for (const cap of model.grants[plan.key] ?? []) result.add(cap)
    if (plan.key === input.planKey) break
  }
  return result
}

export function hasCapability<Cap extends string>(
  model: PlanModel<Cap>,
  input: ResolveInput,
  cap: Cap,
): boolean {
  return resolveCapabilities(model, input).has(cap)
}

/** The role's own entry-level plan — used for migration and new-member signup. */
export function basePlanForRole<Cap extends string>(model: PlanModel<Cap>, roleKey: string): string | undefined {
  if (model.grantOnlyRoles?.includes(roleKey)) return undefined
  if (model.mode === 'levels') return model.plans[0]?.key
  for (const plan of model.plans) {
    if (model.grants[`${roleKey}:${plan.key}`]) return plan.key
  }
  return undefined
}
