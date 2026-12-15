export const activityGrowth = {
  windowDays: 28,
  emerging: { days: 2, categories: 2 },
  balanced: { days: 5, categories: 3 },
} as const

export function growthPresentation(days: number, categories: number): 'foundation' | 'emerging' | 'balanced' {
  if (days >= activityGrowth.balanced.days && categories >= activityGrowth.balanced.categories) return 'balanced'
  if (days >= activityGrowth.emerging.days && categories >= activityGrowth.emerging.categories) return 'emerging'
  return 'foundation'
}
