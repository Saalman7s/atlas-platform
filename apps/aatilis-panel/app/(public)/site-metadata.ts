import { t } from '@/lib/i18n/server-t';

// Shared by layout.tsx and landing/page.tsx. Resolved at module load through the
// context-free server helper (never React context): `metadata` is evaluated outside the
// component tree. Text lives in i18n/messages/fa.json under `landing.meta`.
export const SITE_TITLE = t('landing.meta.title');
export const SITE_DESCRIPTION = t('landing.meta.description');
export const SITE_NAME = t('landing.brand');
