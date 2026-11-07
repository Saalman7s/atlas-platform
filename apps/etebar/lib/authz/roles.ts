/**
 * نقش‌های مدیریتی اعتبار — یک‌جا، به‌جای تکرار لیترال در هر route (ETB-M5، کارت امنیتی
 * API_AUTHZ_PERSONNEL). نام‌ها عمداً با نقش‌های موجود در کد هم‌ارزند تا رفتار فعلی عوض نشود:
 * - `FULL_ACCESS_ROLES` همان الگوی تکرارشده‌ی ۱۵+ فایل موجود است (credits، shares،
 *   purchase-requests، introduction-requests، settlements، personnel/bulk-import).
 * - `IDENTITY_ADMIN_ROLES`/`ROSTER_IMPORT_ROLES` در جای خودشان می‌مانند (`lib/identity/settings.ts`،
 *   `lib/personnel/roster-import/server.ts`) — این‌جا تکرار نمی‌شوند.
 */
import type { AtlasRole } from '@atlas/auth'

/** مدیریت عمومی — همان ماتریس واقعی کد (نه صرفاً نمایش منو) برای کارکنان/اعتبارات/اقساط/معرفی‌نامه/خریدهای اعتباری/تسویه */
export const FULL_ACCESS_ROLES: AtlasRole[] = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

/** قراردادها، تبلیغات، درآمدها، هزینه‌ها — طبق `config/menu.ts` فقط مدیریت مالی، بدون OPERATOR */
export const FINANCE_ADMIN_ROLES: AtlasRole[] = ['SUPER_ADMIN', 'ADMIN']

/** گزارش مالی (سود/زیان) — طبق منو شامل OPERATOR هم می‌شود */
export const FINANCIAL_REPORT_ROLES: AtlasRole[] = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR']

/** مدیریت چندتناتی (سازمان‌ها) — فقط SUPER_ADMIN */
export const SUPER_ADMIN_ONLY_ROLES: AtlasRole[] = ['SUPER_ADMIN']

/** گزارش ورودی‌ها (import-logs) — طبق منو */
export const IMPORT_LOG_ROLES: AtlasRole[] = ['SUPER_ADMIN', 'ADMIN']

/** فهرست فروشگاه‌ها — مدیریت + خودِ فروشگاه (طبق منو) */
export const SUPPLIER_LIST_ROLES: AtlasRole[] = [...FULL_ACCESS_ROLES, 'SUPPLIER']
