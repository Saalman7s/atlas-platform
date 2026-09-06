/**
 * Feature flag gating the AI site builder (packages/aatilis/ai-site), per
 * docs/onboarding-uzify/architecture/OVERVIEW.md: "کل منطق AI در پکیج
 * packages/aatilis/ai-site می‌نشیند و پنل آن را پشت feature flag
 * AATILIS_AI_SITE_ENABLED mount می‌کند" — so a white-label build can drop
 * Uzify's site builder by turning off one env var, no code surgery.
 */
export function isAiSiteBuilderEnabled(): boolean {
  return process.env.AATILIS_AI_SITE_ENABLED === 'true';
}
